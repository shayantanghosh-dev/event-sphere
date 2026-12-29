import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { unaccent } from '@electric-sql/pglite/contrib/unaccent'
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const db = await PGlite.create({extensions:{pg_trgm,unaccent,uuid_ossp}})
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon,authenticated;`)
for (const f of ['00001_initial_schema.sql','00002_fts_column_and_fixes.sql','00003_protect_account_roles.sql']) {
 try { await db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8')); console.log('Migration applied:',f) }
 catch(e){console.error('Migration failed:',f,e.message,e.code,e.position);throw e}
}
await db.exec("GRANT SELECT, UPDATE ON public.user_profiles TO authenticated; GRANT SELECT, INSERT, UPDATE ON public.vendor_profiles TO authenticated;")
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', v='cccccccc-cccc-4ccc-8ccc-cccccccccccc'
await db.query("INSERT INTO auth.users VALUES ($1,'customer@example.test','{\"role\":\"admin\"}'::jsonb),($2,'owner@example.test','{}'::jsonb),($3,'vendor@example.test','{\"role\":\"vendor\"}'::jsonb)",[a,b,v])
assert.equal((await db.query('SELECT role FROM public.user_profiles WHERE id=$1',[a])).rows[0].role,'customer')
assert.equal((await db.query('SELECT role FROM public.user_profiles WHERE id=$1',[v])).rows[0].role,'vendor')
await db.query("UPDATE public.user_profiles SET role='admin' WHERE id=$1",[b])
await db.exec("SET ROLE authenticated")
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[a])
for (let sql of ["UPDATE public.user_profiles SET role='admin' WHERE id=$1","UPDATE public.user_profiles SET is_verified=true WHERE id=$1","UPDATE public.user_profiles SET is_suspended=true WHERE id=$1"]) {
 await assert.rejects(db.query(sql,[a]),e=>e.code==='42501')
}
assert.equal((await db.query("UPDATE public.user_profiles SET full_name='Changed' WHERE id=$1 RETURNING full_name",[a])).rows[0].full_name,'Changed')
assert.equal((await db.query('SELECT public.is_admin() AS yes')).rows[0].yes,false)
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[b])
assert.equal((await db.query('SELECT public.is_admin() AS yes')).rows[0].yes,true)
assert.equal((await db.query("UPDATE public.user_profiles SET is_suspended=true WHERE id=$1 RETURNING is_suspended",[a])).rows[0].is_suspended,true)
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[a])
assert.equal((await db.query("UPDATE public.user_profiles SET full_name='Nope' WHERE id=$1 RETURNING full_name",[a])).rows.length,0)
assert.equal((await db.query('SELECT public.my_vendor_id() AS id')).rows[0].id,null)
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[v])
await assert.rejects(db.query("INSERT INTO public.vendor_profiles(user_id,business_name,slug,city,state,is_verified) VALUES($1,'Test','test','City','State',true)",[v]),e=>e.code==='42501')
const vendor=(await db.query("INSERT INTO public.vendor_profiles(user_id,business_name,slug,city,state) VALUES($1,'Test','test','City','State') RETURNING id",[v])).rows[0].id
assert.equal((await db.query("SELECT public.my_vendor_id() AS id")).rows[0].id,vendor)
await assert.rejects(db.query("UPDATE public.vendor_profiles SET is_verified=true WHERE id=$1",[vendor]),e=>e.code==='42501')
await assert.rejects(db.query("UPDATE public.vendor_profiles SET is_featured=true WHERE id=$1",[vendor]),e=>e.code==='42501')
assert.equal((await db.query("UPDATE public.vendor_profiles SET business_name='Updated' WHERE id=$1 RETURNING business_name",[vendor])).rows[0].business_name,'Updated')
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[b])
assert.equal((await db.query("UPDATE public.vendor_profiles SET is_verified=true WHERE id=$1 RETURNING is_verified",[vendor])).rows[0].is_verified,true)
console.log('PASS: signup role allowlist, protected profile fields, normal update, administrator moderation, suspended user restriction and vendor verification controls')
await db.close()
