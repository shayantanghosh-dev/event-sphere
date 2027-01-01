import type { Db, Document, ClientSession } from 'mongodb'
import { randomUUID } from 'node:crypto'
import { currentActor, type Actor } from './auth'
import { database, makeDocument, tables, transaction } from './database'
import { scope, allowMutation, Forbidden, assert } from './policy'
import { afterWrite, rpc } from './workflows'
type Relation = {key:string;table:string;hint?:string;inner:boolean;fields:Field[]}
type Field = string|Relation
type Result = {data:unknown;error:{message:string;code:string}|null;count:number|null}
type Operator='read'|'insert'|'update'|'delete'|'upsert'
const scalar=(value:unknown):string|number|boolean|null=>{
  if(value===null||typeof value==='string'||typeof value==='boolean'||(typeof value==='number'&&Number.isFinite(value)))return value as string|number|boolean|null
  throw new Error('Invalid query value')
}
const fieldName=(v:string)=>{if(!/^[a-z_][a-z0-9_]*(?:\.[a-z_][a-z0-9_]*)*$/i.test(v))throw new Error('Invalid field');return v}
const escapeRegex=(v:string)=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const like=(v:string)=>new RegExp('^'+escapeRegex(v).replace(/%/g,'.*').replace(/_/g,'.')+'$','i')
const clean=(row:Document):Document=>Object.fromEntries(Object.entries(row).filter(([k])=>k!=='_id'))
export function parseSelection(input:string):Field[]{
  const str=input.replace(/\s+/g,'')
  const fields:Field[]=[];let start=0,depth=0
  for(let i=0;i<=str.length;i++){
    const c=str[i];if(c==='(')depth++;if(c===')')depth--
    if((c===','&&depth===0)||i===str.length){
      const token=str.slice(start,i);start=i+1
      if(!token)continue
      if(token==='*'||/^[a-z_][a-z0-9_]*$/i.test(token)){fields.push(token);continue}
      const rel=/^(?:([a-z_][a-z0-9_]*):)?([a-z_][a-z0-9_]*)(?:!([a-z_][a-z0-9_]*))?\((.*)\)$/i.exec(token)
      if(!rel||!tables[rel[2]])throw new Error('Unsupported relation')
      fields.push({key:rel[1]??rel[2],table:rel[2],hint:rel[3],inner:rel[3]==='inner',fields:parseSelection(rel[4])})
    }
  }
  if(depth!==0)throw new Error('Invalid selection')
  return fields
}
function related(table:string,row:Document,rel:Relation):{filter:Document;one:boolean}{
  const source=tables[table], target=tables[rel.table]
  const ref=Object.entries(source.refs).filter(([,t])=>t===rel.table)
  if(ref.length){
    const chosen=ref.find(([f])=>rel.hint?.endsWith('_'+f+'_fkey'))??ref[0]
    return {filter:{id:row[chosen[0]]??null},one:true}
  }
  const reverse=Object.entries(target.refs).find(([,t])=>t===table)
  if(!reverse)throw new Error('Unsupported relationship')
  return {filter:{[reverse[0]]:row.id},one:target.unique.some(x=>x.length===1&&x[0]===reverse[0])}
}
async function expand(db:Db,actor:Actor,table:string,row:Document,fields:Field[],session?:ClientSession):Promise<Document|null>{
  const output:Document={}
  for(const f of fields){
    if(typeof f==='string'){
      if(f==='*')Object.assign(output,clean(row))
      else if(f in tables[table].defaults)output[f]=row[f]??null
      else throw new Error('Unsupported selected field')
      continue
    }
    const {filter,one}=related(table,row,f)
    let permission=await scope(db,actor,f.table,false,session)
    // Only names and avatars may be projected for public reviews or conversation participants.
    if(f.table==='user_profiles'&&['conversations','messages','reviews','inquiries'].includes(table)&&f.fields.every(x=>typeof x==='string'&&['id','full_name','avatar_url','display_name'].includes(x)))permission={}
    const docs=await db.collection(f.table).find({$and:[filter,permission]},{session}).limit(one?1:1000).toArray()
    const nested:Document[]=[];for(const d of docs){const v=await expand(db,actor,f.table,d,f.fields,session);if(v)nested.push(v)}
    if(f.inner&&!nested.length)return null
    // PostgREST returns the workspace as object, and reverse review/conversation relationships as arrays when consumed by UI.
    output[f.key]=one&&!(table==='inquiries'&&f.table==='conversations')&&!(table==='bookings'&&f.table==='reviews')?nested[0]??null:nested
  }
  return output
}
function errorResult(e:unknown):Result{
  const code=e instanceof Forbidden?'42501':(e&&typeof e==='object'&&'code' in e&&e.code===11000)?'23505':'INTERNAL'
  if(code==='INTERNAL')console.error('[Event Sphere database]',e instanceof Error?e.name:'unknown')
  return {data:null,error:{message:code==='42501'?'Forbidden':code==='23505'?'Record already exists':'Database operation failed',code},count:null}
}
class AtlasQuery implements PromiseLike<Result>{
  private filters:Document[]=[]
  private nested: {field:string;value:unknown}[]=[]
  private sort:Record<string,1|-1>={}
  private projection:Field[]=['*']
  private offset=0
  private max=1000
  private countOnly=false
  private countWanted=false
  private singleMode:'single'|'maybe'|null=null
  private operation:Operator='read'
  private data:Document|Document[]={}
  private conflict:string[]=[]
  private returning=false
  constructor(private table:string,private actor:Actor){if(!tables[table])throw new Error('Unknown collection')}
  select(fields='*',opts?:{count?:string;head?:boolean}){this.projection=parseSelection(fields);this.countWanted=!!opts?.count;this.countOnly=!!opts?.head;this.returning=true;return this}
  eq(k:string,v:unknown){this.filters.push({[fieldName(k)]:scalar(v)});return this}
  neq(k:string,v:unknown){this.filters.push({[fieldName(k)]:{$ne:scalar(v)}});return this}
  is(k:string,v:unknown){if(k.includes('.'))this.nested.push({field:k,value:scalar(v)});else this.eq(k,v);return this}
  in(k:string,v:unknown[]){this.filters.push({[fieldName(k)]:{$in:v.map(scalar)}});return this}
  not(k:string,op:string,v:string){if(op!=='in')throw new Error('Unsupported filter');this.filters.push({[fieldName(k)]:{$nin:v.replace(/^\(|\)$/g,'').split(',')}});return this}
  gte(k:string,v:unknown){this.filters.push({[fieldName(k)]:{$gte:scalar(v)}});return this}
  lte(k:string,v:unknown){this.filters.push({[fieldName(k)]:{$lte:scalar(v)}});return this}
  lt(k:string,v:unknown){this.filters.push({[fieldName(k)]:{$lt:scalar(v)}});return this}
  ilike(k:string,v:string){this.filters.push({[fieldName(k)]:like(v.slice(0,200))});return this}
  or(v:string){
    // Only the legacy marketplace city expression is supported. No arbitrary client-supplied filters.
    const m=/^city\.ilike\.%(.*?)%,service_areas\.cs\.\{(.*?)\}$/.exec(v)
    if(!m||m[1]!==m[2])throw new Error('Unsupported OR expression')
    this.filters.push({$or:[{city:like('%'+m[1].slice(0,100)+'%')},{service_areas:m[1].slice(0,100)}]});return this
  }
  textSearch(_field:string,v:string){const regex=new RegExp(escapeRegex(v.slice(0,200)),'i');this.filters.push({$or:['business_name','tagline','description','city'].map(k=>({[k]:regex}))});return this}
  order(k:string,opts?:{ascending?:boolean}){this.sort[fieldName(k)]=opts?.ascending===false?-1:1;return this}
  limit(n:number){this.max=Math.max(1,Math.min(1000,Number.isFinite(n)?Math.floor(n):20));return this}
  range(a:number,b:number){this.offset=Math.max(0,Math.min(100000,Number.isFinite(a)?Math.floor(a):0));return this.limit(b-a+1)}
  single(){this.singleMode='single';return this}
  maybeSingle(){this.singleMode='maybe';return this}
  insert(data:Document|Document[]){this.operation='insert';this.data=data;return this}
  update(data:Document){this.operation='update';this.data=data;return this}
  upsert(data:Document|Document[],opts:{onConflict:string}){this.operation='upsert';this.data=data;this.conflict=opts.onConflict.split(',');return this}
  delete(){this.operation='delete';return this}
  then<T1=Result,T2=never>(ok?:((v:Result)=>T1|PromiseLike<T1>)|null,fail?:((e:unknown)=>T2|PromiseLike<T2>)|null):PromiseLike<T1|T2>{return this.execute().then(ok,fail)}
  private async visible(db:Db,rows:Document[],session?:ClientSession){
    const out:Document[]=[]
    for(const row of rows){
      // Some legacy joins filter a field that isn't selected. Resolve the parent directly.
      let match=true
      for(const n of this.nested){const [parent,key]=n.field.split('.');const rel:Relation={table:parent,key:parent,inner:true,fields:[key]};const r=related(this.table,row,rel);const target=await db.collection(parent).findOne({$and:[r.filter,{[key]:n.value},await scope(db,this.actor,parent,false,session)]},{session});if(!target)match=false}
      if(!match)continue
      const projected=await expand(db,this.actor,this.table,row,this.projection,session)
      if(projected)out.push(projected)
    }
    return out
  }
  private async execute():Promise<Result>{
    try{
      const db=await database()
      if(this.operation==='read'){
        const filter={$and:[await scope(db,this.actor,this.table),...this.filters]}
        const count=this.countWanted?await db.collection(this.table).countDocuments(filter):null
        if(this.countOnly)return {data:null,error:null,count}
        const rows=await db.collection(this.table).find(filter).sort(this.sort).skip(this.offset).limit(this.singleMode?2:this.max).toArray()
        return this.finish(await this.visible(db,rows),count)
      }
      const rows=await transaction(async(db,s)=>{
        const collection=db.collection(this.table)
        const result:Document[]=[]
        if(this.operation==='insert'||this.operation==='upsert'){
          const list=Array.isArray(this.data)?this.data:[this.data]
          assert(list.length<=1000)
          for(const item of list){
            const patch=Object.fromEntries(Object.entries(item).filter(([k,v])=>k in tables[this.table].defaults&&v!==undefined))
            const old=this.operation==='upsert'?await collection.findOne(Object.fromEntries(this.conflict.map(k=>[fieldName(k),scalar(item[k])])),{session:s}):null
            const row:Document=old?{...old,...patch,updated_at:new Date().toISOString()}:makeDocument(this.table,patch)
            if(this.table==='quotations'&&!old)row.quote_number='QT-'+randomUUID()
            await allowMutation(db,this.actor,this.table,old?'update':'insert',old,row,patch,s)
            if(old)await collection.replaceOne({id:old.id},row,{session:s})
            else await collection.insertOne(row,{session:s})
            await afterWrite(db,s,this.table,old?'update':'insert',row,old)
            result.push(row)
          }
        }else{
          assert(this.filters.length>0)
          const filter={$and:[await scope(db,this.actor,this.table,true,s),...this.filters]}
          const existing=await collection.find(filter,{session:s}).limit(1000).toArray()
          for(const old of existing){
            const patch=Object.fromEntries(Object.entries(this.data).filter(([k,v])=>k in tables[this.table].defaults&&v!==undefined))
            const row=this.operation==='update'?{...old,...patch,updated_at:new Date().toISOString()}:old
            await allowMutation(db,this.actor,this.table,this.operation==='update'?'update':'delete',old,row,patch,s)
            if(this.operation==='update')await collection.replaceOne({id:old.id},row,{session:s})
            else await collection.deleteOne({id:old.id},{session:s})
            await afterWrite(db,s,this.table,this.operation,row,old)
            result.push(row)
          }
        }
        return this.returning?this.visible(db,result,s):[]
      })
      return this.finish(rows,null)
    }catch(e){return errorResult(e)}
  }
  private finish(rows:Document[],count:number|null):Result{
    if(this.singleMode==='single'&&rows.length!==1||this.singleMode==='maybe'&&rows.length>1)return {data:null,error:{message:'Record not found or not unique',code:'PGRST116'},count}
    return {data:this.returning||this.operation==='read'?(this.singleMode?rows[0]??null:rows):null,error:null,count}
  }
}
export async function atlasClient(){
  const actor=await currentActor()
  return {
    auth:{getUser:async()=>({data:{user:actor?.user??null},error:null}),getSession:async()=>({data:{session:actor?{user:actor.user}:null},error:null})},
    from:(name:string)=>new AtlasQuery(name,actor),
    rpc:async(name:string,args:Document)=>{try{return {data:await rpc(actor,name,args),error:null}}catch(e){return errorResult(e)}},
  }
}
