import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { cookies, headers } from 'next/headers'
import { database, makeDocument, transaction } from './database'
import type { Document } from 'mongodb'

const scrypt = promisify(scryptCallback)
export const SESSION_COOKIE = 'event_sphere_session'
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const lifetime = 60 * 60 * 24 * 7
export type Identity = { id: string; email: string }
export type Actor = { user: Identity; profile: Document } | null
const validToken = (token: string | undefined) => !!token && /^[a-f0-9]{64}$/.test(token)

export async function actorFromToken(token?: string): Promise<Actor> {
  if (!validToken(token)) return null
  const db = await database()
  const session = await db.collection('_sessions').findOne({tokenHash:digest(token!),expiresAt:{$gt:new Date()}})
  if (!session) return null
  const account = await db.collection('_accounts').findOne({ id: session.userId })
  const profile = await db.collection('user_profiles').findOne({id:session.userId})
  if (!account || !profile) return null
  return { user:{id:account.id,email:account.email},profile }
}
export function isActive(actor: Actor) {
  return !!actor && actor.profile.is_active === true && actor.profile.is_suspended !== true && !actor.profile.deleted_at
}
export async function currentActor() {
  return actorFromToken((await cookies()).get(SESSION_COOKIE)?.value)
}
async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = (await scrypt(password, salt, 64) as Buffer).toString('hex')
  return salt + ':' + hash
}
async function verifyPassword(password: string, encoded?: string) {
  const [salt, hash] = (encoded ?? '00000000000000000000000000000000:'+ '0'.repeat(128)).split(':')
  const candidate = await scrypt(password, salt, 64) as Buffer
  return !!encoded && /^[0-9a-f]{128}$/.test(hash) && timingSafeEqual(Buffer.from(hash,'hex'), candidate)
}
async function rateLimit(email: string, action: string, max: number) {
  const db = await database()
  const window = Math.floor(Date.now() / 600000)
  const key = digest(action+':'+email+':'+window)
  const row = await db.collection('_rate_limits').findOneAndUpdate({key},{$inc:{count:1},$setOnInsert:{expiresAt:new Date((window+2)*600000)}},{upsert:true,returnDocument:'after'})
  const ip=(await headers()).get('x-vercel-forwarded-for')?.split(',')[0]??(await headers()).get('x-forwarded-for')?.split(',')[0]??'local'
  const globalKey=digest(action+':ip:'+ip+':'+window)
  const ipRow=await db.collection('_rate_limits').findOneAndUpdate({key:globalKey},{$inc:{count:1},$setOnInsert:{expiresAt:new Date((window+2)*600000)}},{upsert:true,returnDocument:'after'})
  return (row?.count ?? max+1) <= max && (ipRow?.count??100)<=30
}
async function issueSession(id: string) {
  const db = await database()
  const token = randomBytes(32).toString('hex')
  const jar = await cookies()
  const old = jar.get(SESSION_COOKIE)?.value
  if (validToken(old)) await db.collection('_sessions').deleteOne({tokenHash:digest(old!)})
  await db.collection('_sessions').insertOne({tokenHash:digest(token),userId:id,expiresAt:new Date(Date.now()+lifetime*1000)})
  jar.set(SESSION_COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:lifetime})
}
export async function registerAccount(email: string, password: string, fullName: string, role: 'customer'|'vendor') {
  email = email.trim().toLowerCase()
  if (!await rateLimit(email,'register',5)) return {error:'Please try again later.'}
  if (password.length > 128) return {error:'Password must be at most 128 characters.'}
  if(await (await database()).collection('_accounts').estimatedDocumentCount()>=500)return {error:'Demo account capacity reached.'}
  const hash = await hashPassword(password)
  const id = randomUUID()
  const recoveryCode=randomBytes(24).toString('hex')
  try {
    await transaction(async (db,session) => {
      await db.collection('_accounts').insertOne({id,email,passwordHash:hash,recoveryHash:digest(recoveryCode),createdAt:new Date()},{session})
      await db.collection('user_profiles').insertOne(makeDocument('user_profiles',{id,full_name:fullName,role,is_verified:false}),{session})
    })
  } catch (e) {
    if (e && typeof e==='object' && 'code' in e && e.code===11000) return {error:'An account already exists. Please sign in.'}
    throw e
  }
  return {success:true,recoveryCode}
}
export async function loginAccount(email: string,password: string) {
  email=email.trim().toLowerCase()
  if (password.length>128 || !await rateLimit(email,'login',8)) return {error:'Invalid credentials or too many attempts.'}
  const db=await database()
  const account=await db.collection('_accounts').findOne({email})
  if (!await verifyPassword(password,account?.passwordHash) || !account) return {error:'Invalid credentials.'}
  const profile=await db.collection('user_profiles').findOne({id:account.id})
  if (!isActive(profile?{user:{id:account.id,email},profile}:null)) return {error:'Account unavailable.'}
  await issueSession(account.id)
  return {success:true,profile:profile!}
}
export async function logoutAccount() {
  const jar=await cookies()
  const token=jar.get(SESSION_COOKIE)?.value
  if (validToken(token)) await (await database()).collection('_sessions').deleteOne({tokenHash:digest(token!)})
  jar.delete(SESSION_COOKIE)
}

export async function recoverAccount(email:string,code:string,password:string){
 email=email.trim().toLowerCase()
 if(!/^[a-f0-9]{48}$/i.test(code)||password.length>128||!await rateLimit(email,'recover',5))return {error:'Invalid recovery details or too many attempts.'}
 const hash=await hashPassword(password)
 const replacement=randomBytes(24).toString('hex')
 const recovered=await transaction(async(db,session)=>{
   const a=await db.collection('_accounts').findOneAndUpdate({email,recoveryHash:digest(code.toLowerCase())},{$set:{passwordHash:hash,recoveryHash:digest(replacement)}},{session,returnDocument:'after'})
   if(!a)return false
   await db.collection('_sessions').deleteMany({userId:a.id},{session})
   return true
 })
 return recovered?{success:true,recoveryCode:replacement}:{error:'Invalid recovery details.'}
}
