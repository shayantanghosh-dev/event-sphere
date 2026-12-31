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
for (const f of ['00001_initial_schema.sql','00002_fts_column_and_fixes.sql','00003_protect_account_roles.sql','00004_workspace_integrity.sql','00005_workflow_integrity.sql','00006_supabase_storage.sql']) {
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
// New workspace constraints and task creation require only the user's own event and workspace.
await db.exec("RESET ROLE")
const other='dddddddd-dddd-4ddd-8ddd-dddddddddddd'
await db.query("INSERT INTO auth.users VALUES($1,'second@example.test','{}'::jsonb)",[other])
await db.query("UPDATE public.user_profiles SET is_suspended=false WHERE id=$1",[a])
await db.exec("GRANT SELECT, INSERT, UPDATE, DELETE ON public.events, public.event_workspaces, public.event_tasks, public.budget_items, public.event_notes, public.inquiries TO authenticated")
await db.exec("SET ROLE authenticated")
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[a])
const event1=(await db.query("INSERT INTO public.events(customer_id,name,type,city) VALUES($1,'Test event','wedding','City') RETURNING id",[a])).rows[0].id
const workspace1=(await db.query("SELECT id FROM public.event_workspaces WHERE event_id=$1",[event1])).rows[0].id
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[other])
const event2=(await db.query("INSERT INTO public.events(customer_id,name,type,city) VALUES($1,'Other event','wedding','City') RETURNING id",[other])).rows[0].id
const workspace2=(await db.query("SELECT id FROM public.event_workspaces WHERE event_id=$1",[event2])).rows[0].id
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[a])
const task=(await db.query("INSERT INTO public.event_tasks(workspace_id,event_id,title) VALUES($1,$2,'Book venue') RETURNING id",[workspace1,event1])).rows[0].id
assert.equal((await db.query("SELECT tasks_total FROM public.event_workspaces WHERE id=$1",[workspace1])).rows[0].tasks_total,1)
await db.query("UPDATE public.event_tasks SET status='done',completed_at=now() WHERE id=$1",[task])
assert.equal(Number((await db.query("SELECT tasks_completion_pct FROM public.event_workspaces WHERE id=$1",[workspace1])).rows[0].tasks_completion_pct),100)
assert.equal((await db.query("SELECT id FROM public.events WHERE id=$1",[event2])).rows.length,0)
await assert.rejects(db.query("INSERT INTO public.event_tasks(workspace_id,event_id,title) VALUES($1,$2,'wrong workspace')",[workspace2,event1]),e=>e.code==='23503')
await assert.rejects(db.query("SELECT public.recalculate_workspace_stats($1)",[workspace2]),e=>e.code==='42501')
console.log('PASS: workspace creation, task statistics, cross-customer event isolation, workspace integrity and definer function restriction')

// Complete lifecycle, with independent actors and a third-party denial.
await db.query("UPDATE public.events SET event_date=CURRENT_DATE+30 WHERE id=$1",[event1])
const inquiry=(await db.query("INSERT INTO public.inquiries(event_id,customer_id,vendor_id,subject,message,event_date) VALUES($1,$2,$3,'Venue request','Please send a quote',CURRENT_DATE+30) RETURNING id",[event1,a,vendor])).rows[0].id
const conv=(await db.query("SELECT id FROM public.conversations WHERE inquiry_id=$1",[inquiry])).rows[0].id
assert.equal((await db.query("SELECT content FROM public.messages WHERE conversation_id=$1",[conv])).rows[0].content,'Please send a quote')
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[v])
await db.query("UPDATE public.inquiries SET status='accepted' WHERE id=$1",[inquiry])
const quote=(await db.query("INSERT INTO public.quotations(inquiry_id,conversation_id,vendor_id,customer_id,event_id,subtotal,total_amount,valid_until) VALUES($1,$2,$3,$4,$5,1500,1500,CURRENT_DATE+7) RETURNING id",[inquiry,conv,vendor,a,event1])).rows[0].id
await assert.rejects(db.query("UPDATE public.quotations SET status='accepted' WHERE id=$1",[quote]),e=>e.code==='42501')
await db.query("UPDATE public.quotations SET status='sent' WHERE id=$1",[quote])
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[other])
await assert.rejects(db.query("SELECT public.respond_to_quotation($1,'accept')",[quote]),e=>e.code==='P0002')
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[a])
assert.equal((await db.query("SELECT (public.respond_to_quotation($1,'accept')).status AS status",[quote])).rows[0].status,'accepted')
const booking=(await db.query("SELECT id,status,total_amount FROM public.bookings WHERE quotation_id=$1",[quote])).rows[0]
assert.equal(booking.status,'confirmed');assert.equal(Number(booking.total_amount),1500)
assert.equal((await db.query('SELECT status FROM public.vendor_availability WHERE booking_id=$1',[booking.id])).rows[0].status,'booked')
await assert.rejects(db.query("SELECT public.respond_to_quotation($1,'accept')",[quote]),e=>e.code==='23514')
await assert.rejects(db.query("INSERT INTO public.reviews(booking_id,customer_id,vendor_id,event_id,rating,content) VALUES($1,$2,$3,$4,5,'Good service')",[booking.id,a,vendor,event1]),e=>e.code==='23514')
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[v])
await assert.rejects(db.query("UPDATE public.vendor_availability SET status='available' WHERE booking_id=$1",[booking.id]),e=>e.code==='42501')
await db.query("SELECT public.transition_booking($1,'in_progress')",[booking.id])
await db.query("SELECT public.transition_booking($1,'completed')",[booking.id])
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[a])
const review=(await db.query("INSERT INTO public.reviews(booking_id,customer_id,vendor_id,event_id,rating,content) VALUES($1,$2,$3,$4,5,'Good service and planning') RETURNING id",[booking.id,a,vendor,event1])).rows[0].id
await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[v])
await assert.rejects(db.query("UPDATE public.reviews SET rating=1 WHERE id=$1",[review]),e=>e.code==='42501')
await db.query("UPDATE public.reviews SET vendor_response='Thank you',vendor_responded_at=now() WHERE id=$1",[review])
assert.equal((await db.query("SELECT vendor_response FROM public.reviews WHERE id=$1",[review])).rows[0].vendor_response,'Thank you')
console.log('PASS: atomic inquiry/message creation, quotation authorization, atomic booking, duplicate acceptance rejection, booking lifecycle and verified reviews')
await db.close()

