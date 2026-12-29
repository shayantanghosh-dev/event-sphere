-- Prevent self-assigned administrator roles and self-modification of privileged account fields.
-- Apply to a dedicated EventNest database after migrations 00001 and 00002.
BEGIN;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, role, full_name)
  VALUES (
    NEW.id,
    CASE WHEN NEW.raw_user_meta_data->>'role' = 'vendor' THEN 'vendor' ELSE 'customer' END,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(COALESCE(NEW.email, ''), '@', 1), 'User')
  ) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active IS TRUE
      AND is_suspended IS NOT TRUE
      AND deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.guard_profile_privileges()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Trusted service/maintenance roles may administer accounts. Authenticated
  -- users may edit their profile, but only active administrators may change
  -- security, ownership or moderation fields.
  IF current_user IN ('anon', 'authenticated') AND NOT public.is_admin() THEN
    IF OLD.role IS DISTINCT FROM NEW.role
      OR OLD.id IS DISTINCT FROM NEW.id
      OR OLD.is_active IS DISTINCT FROM NEW.is_active
      OR OLD.is_verified IS DISTINCT FROM NEW.is_verified
      OR OLD.is_suspended IS DISTINCT FROM NEW.is_suspended
      OR OLD.suspension_reason IS DISTINCT FROM NEW.suspension_reason
      OR OLD.deleted_at IS DISTINCT FROM NEW.deleted_at
      OR OLD.metadata IS DISTINCT FROM NEW.metadata
    THEN
      RAISE EXCEPTION 'Privileged profile fields are not editable' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profile_privileges ON public.user_profiles;
CREATE TRIGGER guard_profile_privileges
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileges();

DROP POLICY IF EXISTS "users_update_own_profile" ON public.user_profiles;
CREATE POLICY "users_update_own_profile" ON public.user_profiles FOR UPDATE
  USING (id = auth.uid() AND is_active IS TRUE AND is_suspended IS NOT TRUE AND deleted_at IS NULL)
  WITH CHECK (id = auth.uid() AND is_active IS TRUE AND is_suspended IS NOT TRUE AND deleted_at IS NULL);

-- Trigger functions are not a public RPC API.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_profile_privileges() FROM PUBLIC, anon, authenticated;

-- Vendors may manage their business information, but cannot award themselves
-- verification/featured status or reactivate a listing moderated by an admin.
CREATE OR REPLACE FUNCTION public.guard_vendor_privileges()
RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.is_verified IS DISTINCT FROM false
        OR NEW.verification_badge IS DISTINCT FROM 'none'
        OR NEW.is_featured IS DISTINCT FROM false
        OR NEW.featured_until IS NOT NULL
        OR NEW.deleted_at IS NOT NULL
        OR NEW.is_active IS DISTINCT FROM true
      THEN
        RAISE EXCEPTION 'Privileged vendor fields are not editable' USING ERRCODE = '42501';
      END IF;
    ELSIF OLD.is_verified IS DISTINCT FROM NEW.is_verified
      OR OLD.verification_badge IS DISTINCT FROM NEW.verification_badge
      OR OLD.is_featured IS DISTINCT FROM NEW.is_featured
      OR OLD.featured_until IS DISTINCT FROM NEW.featured_until
      OR OLD.is_active IS DISTINCT FROM NEW.is_active
      OR OLD.deleted_at IS DISTINCT FROM NEW.deleted_at
      OR OLD.id IS DISTINCT FROM NEW.id
      OR OLD.user_id IS DISTINCT FROM NEW.user_id
    THEN
      RAISE EXCEPTION 'Privileged vendor fields are not editable' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_vendor_privileges ON public.vendor_profiles;
CREATE TRIGGER guard_vendor_privileges
  BEFORE INSERT OR UPDATE ON public.vendor_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_vendor_privileges();
REVOKE EXECUTE ON FUNCTION public.guard_vendor_privileges() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "vendors_manage_own_profile" ON public.vendor_profiles;
CREATE POLICY "vendors_manage_own_profile" ON public.vendor_profiles FOR ALL
  USING (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_profiles p WHERE p.id = auth.uid() AND p.role = 'vendor'
      AND p.is_active IS TRUE AND p.is_suspended IS NOT TRUE AND p.deleted_at IS NULL
  ))
  WITH CHECK (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_profiles p WHERE p.id = auth.uid() AND p.role = 'vendor'
      AND p.is_active IS TRUE AND p.is_suspended IS NOT TRUE AND p.deleted_at IS NULL
  ));

CREATE OR REPLACE FUNCTION public.my_vendor_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT v.id FROM public.vendor_profiles v
  JOIN public.user_profiles p ON p.id = v.user_id
  WHERE p.id = auth.uid() AND p.role = 'vendor' AND p.is_active IS TRUE
    AND p.is_suspended IS NOT TRUE AND p.deleted_at IS NULL
    AND v.deleted_at IS NULL
  LIMIT 1;
$$;

COMMIT;
