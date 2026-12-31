import { createClient } from '@/lib/supabase/server'
import { VendorCard } from '@/components/marketplace/vendor-card'
export default async function Page(){const db=await createClient();const {data,error}=await db.from('vendor_favorites').select('vendor_profiles(*)').order('created_at',{ascending:false});const vendors=(data??[]).flatMap(row=>row.vendor_profiles?[row.vendor_profiles]:[])
return <section className="space-y-5"><h1 className="text-2xl font-bold">Saved vendors</h1>{error?<p role="alert">Unable to load saved vendors.</p>:vendors.length?<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{vendors.map(v=><VendorCard key={v.id} vendor={v} initialFavorite/>)}</div>:<p className="text-muted-foreground">Save vendors from the marketplace to compare them here.</p>}</section>}
