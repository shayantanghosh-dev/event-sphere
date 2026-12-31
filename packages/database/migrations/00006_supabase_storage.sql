-- Hosted Supabase storage configuration. Local PGlite lacks the storage service.
DO $$
BEGIN
 IF to_regclass('storage.buckets') IS NOT NULL AND to_regclass('storage.objects') IS NOT NULL THEN
  INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    VALUES('portfolio','portfolio',true,10485760,ARRAY['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'])
    ON CONFLICT(id) DO NOTHING;
  EXECUTE $policy$CREATE POLICY "event_sphere_portfolio_upload" ON storage.objects FOR INSERT TO authenticated
    WITH CHECK(bucket_id='portfolio' AND split_part(name,'/',1)=public.my_vendor_id()::text)$policy$;
  EXECUTE $policy$CREATE POLICY "event_sphere_portfolio_manage" ON storage.objects FOR DELETE TO authenticated
    USING(bucket_id='portfolio' AND split_part(name,'/',1)=public.my_vendor_id()::text)$policy$;
 END IF;
END $$;
