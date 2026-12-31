BEGIN;
-- Preserve fields used by the full-stack editor, not a separate demo schema.
ALTER TABLE public.event_notes ADD COLUMN color text NOT NULL DEFAULT 'default'
  CHECK (color IN ('default','yellow','blue','green','pink'));
ALTER TABLE public.budget_items ADD COLUMN category text CHECK (length(category) <= 100),
  ADD COLUMN vendor_name text CHECK (length(vendor_name) <= 200);
ALTER TABLE public.inquiries ADD COLUMN decline_reason text CHECK (length(decline_reason) <= 500);
ALTER TABLE public.event_workspaces ALTER COLUMN budget_utilization_pct TYPE numeric(16,2);

-- Client grants are explicit; row policies still apply. No anonymous writes.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.vendor_categories, public.vendor_profiles, public.vendor_category_mappings,
  public.vendor_services, public.vendor_packages, public.vendor_portfolio_items, public.vendor_availability,
  public.reviews, public.subscription_plans, public.budget_categories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_profiles, public.vendor_profiles, public.vendor_categories,
  public.vendor_category_mappings, public.vendor_services, public.vendor_packages, public.vendor_portfolio_items,
  public.vendor_availability, public.vendor_verifications, public.events, public.event_workspaces, public.budget_items,
  public.budget_categories, public.event_tasks, public.event_notes, public.event_vendor_shortlists, public.vendor_favorites,
  public.inquiries, public.conversations, public.messages, public.quotations, public.bookings, public.reviews,
  public.review_helpful_votes, public.notifications, public.subscription_plans, public.vendor_subscriptions, public.audit_logs TO authenticated;
GRANT USAGE ON SEQUENCE public.quote_number_seq, public.booking_number_seq TO authenticated;

-- A quotation must describe the exact inquiry, customer, event, and conversation.
CREATE FUNCTION public.guard_quotation() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.inquiries i JOIN public.conversations c ON c.inquiry_id=i.id
    WHERE i.id=NEW.inquiry_id AND i.customer_id=NEW.customer_id
    AND i.vendor_id=NEW.vendor_id AND i.event_id=NEW.event_id AND c.id=NEW.conversation_id
  ) THEN RAISE EXCEPTION 'Invalid quotation relationship' USING ERRCODE='23514'; END IF;
  IF NEW.total_amount < 0 OR NEW.subtotal < 0 THEN
    RAISE EXCEPTION 'Negative quotation total' USING ERRCODE='23514';
  END IF;
  IF NEW.package_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.vendor_packages p WHERE p.id=NEW.package_id AND p.vendor_id=NEW.vendor_id
  ) THEN RAISE EXCEPTION 'Invalid package' USING ERRCODE='23514'; END IF;
  IF current_user IN ('anon','authenticated') AND NOT public.is_admin() THEN
    IF TG_OP='INSERT' THEN
      IF NEW.vendor_id IS DISTINCT FROM public.my_vendor_id() OR NEW.status <> 'draft' THEN
        RAISE EXCEPTION 'Only vendors may create draft quotations' USING ERRCODE='42501';
      END IF;
    ELSE
      IF OLD.vendor_id IS DISTINCT FROM public.my_vendor_id() OR
        (to_jsonb(NEW) - ARRAY['status','updated_at']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['status','updated_at']) OR
        NOT ((OLD.status='draft' AND NEW.status IN ('draft','sent','cancelled')) OR
          (OLD.status IN ('sent','viewed','negotiating') AND NEW.status='cancelled') OR OLD.status=NEW.status)
      THEN RAISE EXCEPTION 'Quotation fields or transition are protected' USING ERRCODE='42501'; END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER guard_quotation BEFORE INSERT OR UPDATE ON public.quotations
FOR EACH ROW EXECUTE FUNCTION public.guard_quotation();
DROP POLICY "customers_update_quotation_status" ON public.quotations;
DROP POLICY "quotation_participants" ON public.quotations;
CREATE POLICY "quotation_participants" ON public.quotations FOR SELECT
  USING ((customer_id=auth.uid() AND status<>'draft') OR vendor_id=public.my_vendor_id() OR public.is_admin());

-- Prevent direct untrusted booking changes. Acceptance is atomic and locks the inquiry.
DROP POLICY "booking_status_updates" ON public.bookings;
CREATE FUNCTION public.respond_to_quotation(p_quotation_id uuid, p_action text)
RETURNS public.quotations LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE q public.quotations%ROWTYPE; i public.inquiries%ROWTYPE; vendor_user uuid; booking_date date;
BEGIN
  IF p_action NOT IN ('accept','reject') OR auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Invalid response' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_profiles WHERE id=auth.uid() AND role='customer'
    AND is_active IS TRUE AND is_suspended IS NOT TRUE AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  SELECT * INTO q FROM public.quotations WHERE id=p_quotation_id AND customer_id=auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Quotation not found' USING ERRCODE='P0002'; END IF;
  SELECT * INTO i FROM public.inquiries WHERE id=q.inquiry_id FOR UPDATE;
  SELECT * INTO q FROM public.quotations WHERE id=p_quotation_id AND customer_id=auth.uid() FOR UPDATE;
  IF q.status NOT IN ('sent','viewed','negotiating') OR q.valid_until < CURRENT_DATE
    OR i.status IN ('cancelled','rejected','expired') OR EXISTS (SELECT 1 FROM public.bookings WHERE inquiry_id=i.id)
  THEN RAISE EXCEPTION 'Quotation no longer actionable' USING ERRCODE='23514'; END IF;
  IF p_action='accept' THEN
    SELECT COALESCE(q.event_date,i.event_date,e.event_date) INTO booking_date FROM public.events e WHERE e.id=q.event_id;
    IF booking_date IS NULL THEN RAISE EXCEPTION 'A booking date is required' USING ERRCODE='23514'; END IF;
    INSERT INTO public.bookings(quotation_id,inquiry_id,event_id,customer_id,vendor_id,total_amount,event_date)
      VALUES(q.id,q.inquiry_id,q.event_id,q.customer_id,q.vendor_id,q.total_amount,booking_date);
    UPDATE public.inquiries SET status='accepted', responded_at=now() WHERE id=i.id;
    UPDATE public.event_vendor_shortlists SET status='booked' WHERE event_id=q.event_id AND vendor_id=q.vendor_id;
    UPDATE public.quotations SET status='cancelled' WHERE inquiry_id=i.id AND id<>q.id AND status IN ('draft','sent','viewed','negotiating');
  END IF;
  UPDATE public.quotations SET status=CASE p_action WHEN 'accept' THEN 'accepted' ELSE 'rejected' END,
    responded_at=now() WHERE id=q.id RETURNING * INTO q;
  SELECT user_id INTO vendor_user FROM public.vendor_profiles WHERE id=q.vendor_id;
  INSERT INTO public.notifications(user_id,type,title,body,resource_type,resource_id,action_url)
    VALUES(vendor_user,'quotation_'||q.status,'Quotation '||q.status,'The customer responded to your quotation.',
      'quotation',q.id,'/vendor/quotations/'||q.id);
  RETURN q;
END; $$;
REVOKE EXECUTE ON FUNCTION public.respond_to_quotation(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.respond_to_quotation(uuid,text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_quotation() FROM PUBLIC,anon,authenticated;

-- Review identity and moderation are derived from a completed booking.
CREATE FUNCTION public.guard_review() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
   IF NOT EXISTS (SELECT 1 FROM public.bookings b WHERE b.id=NEW.booking_id
     AND b.customer_id=NEW.customer_id AND b.vendor_id=NEW.vendor_id AND b.event_id=NEW.event_id AND b.status='completed') THEN
     RAISE EXCEPTION 'Review requires completed matching booking' USING ERRCODE='23514';
   END IF;
   IF current_user IN ('anon','authenticated') AND NOT public.is_admin() AND
     (NEW.customer_id IS DISTINCT FROM auth.uid() OR NEW.is_flagged IS DISTINCT FROM false OR
      NEW.moderated_by IS NOT NULL OR NEW.moderated_at IS NOT NULL OR NEW.vendor_response IS NOT NULL OR
      NEW.vendor_responded_at IS NOT NULL OR NEW.helpful_count IS DISTINCT FROM 0) THEN
     RAISE EXCEPTION 'Protected review fields' USING ERRCODE='42501';
   END IF;
 ELSIF current_user IN ('anon','authenticated') AND NOT public.is_admin() THEN
   IF OLD.vendor_id=public.my_vendor_id() THEN
     IF OLD.vendor_response IS NOT NULL OR NEW.vendor_response IS NULL OR
       (to_jsonb(NEW)-ARRAY['vendor_response','vendor_responded_at','updated_at']) IS DISTINCT FROM
       (to_jsonb(OLD)-ARRAY['vendor_response','vendor_responded_at','updated_at']) THEN
       RAISE EXCEPTION 'Only a first vendor response is allowed' USING ERRCODE='42501';
     END IF;
   ELSIF OLD.customer_id=auth.uid() THEN
     IF (to_jsonb(NEW)-ARRAY['rating','title','content','rating_quality','rating_value','rating_communication','rating_punctuality','updated_at']) IS DISTINCT FROM
       (to_jsonb(OLD)-ARRAY['rating','title','content','rating_quality','rating_value','rating_communication','rating_punctuality','updated_at']) THEN
       RAISE EXCEPTION 'Protected review fields' USING ERRCODE='42501';
     END IF;
   ELSE RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
   END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_review BEFORE INSERT OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.guard_review();
REVOKE EXECUTE ON FUNCTION public.guard_review() FROM PUBLIC,anon,authenticated;

-- Review aggregate updates must work even when the reviewer cannot edit another user's vendor profile.
ALTER FUNCTION public.update_vendor_rating() SECURITY DEFINER SET search_path='public';
REVOKE EXECUTE ON FUNCTION public.update_vendor_rating() FROM PUBLIC,anon,authenticated;
-- Inquiry creation establishes its conversation and initial message in one transaction.
CREATE FUNCTION public.open_inquiry_conversation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE conversation_id uuid; vendor_user uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.events e WHERE e.id=NEW.event_id AND e.customer_id=NEW.customer_id AND e.deleted_at IS NULL) THEN
    RAISE EXCEPTION 'Inquiry event ownership mismatch' USING ERRCODE='23514';
  END IF;
  SELECT user_id INTO vendor_user FROM public.vendor_profiles WHERE id=NEW.vendor_id AND is_active AND is_accepting_inquiries AND deleted_at IS NULL;
  IF vendor_user IS NULL THEN RAISE EXCEPTION 'Vendor not accepting inquiries' USING ERRCODE='23514'; END IF;
  INSERT INTO public.conversations(inquiry_id,customer_id,vendor_id) VALUES(NEW.id,NEW.customer_id,vendor_user) RETURNING id INTO conversation_id;
  INSERT INTO public.messages(conversation_id,sender_id,type,content) VALUES(conversation_id,NEW.customer_id,'text',NEW.message);
  UPDATE public.event_vendor_shortlists SET status='inquired' WHERE event_id=NEW.event_id AND vendor_id=NEW.vendor_id AND status='shortlisted';
  INSERT INTO public.notifications(user_id,type,title,body,resource_type,resource_id,action_url)
    VALUES(vendor_user,'new_inquiry','New inquiry received',NEW.subject,'inquiry',NEW.id,'/vendor/inquiries/'||NEW.id);
  RETURN NEW;
END; $$;
CREATE TRIGGER open_inquiry_conversation AFTER INSERT ON public.inquiries FOR EACH ROW EXECUTE FUNCTION public.open_inquiry_conversation();
REVOKE EXECUTE ON FUNCTION public.open_inquiry_conversation() FROM PUBLIC,anon,authenticated;

DROP POLICY "customers_manage_own_inquiries" ON public.inquiries;
CREATE POLICY "customers_read_own_inquiries" ON public.inquiries FOR SELECT USING(customer_id=auth.uid());
CREATE POLICY "customers_create_inquiries" ON public.inquiries FOR INSERT WITH CHECK(customer_id=auth.uid() AND status='sent' AND EXISTS
 (SELECT 1 FROM public.events e WHERE e.id=event_id AND e.customer_id=auth.uid() AND e.deleted_at IS NULL));
CREATE POLICY "customers_update_own_inquiries" ON public.inquiries FOR UPDATE USING(customer_id=auth.uid()) WITH CHECK(customer_id=auth.uid());
CREATE FUNCTION public.guard_inquiry_update() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND NOT public.is_admin() THEN
  IF (to_jsonb(NEW)-ARRAY['status','decline_reason','responded_at','viewed_at','updated_at']) IS DISTINCT FROM
    (to_jsonb(OLD)-ARRAY['status','decline_reason','responded_at','viewed_at','updated_at']) OR
    NOT ((OLD.customer_id=auth.uid() AND OLD.status IN ('sent','viewed','responded','negotiating') AND NEW.status='cancelled') OR
      (OLD.vendor_id=public.my_vendor_id() AND OLD.status IN ('sent','viewed','responded','negotiating','accepted') AND NEW.status IN ('viewed','responded','accepted','rejected','negotiating')) OR OLD.status=NEW.status) THEN
    RAISE EXCEPTION 'Inquiry fields or transition are protected' USING ERRCODE='42501';
  END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_inquiry_update BEFORE UPDATE ON public.inquiries FOR EACH ROW EXECUTE FUNCTION public.guard_inquiry_update();
REVOKE EXECUTE ON FUNCTION public.guard_inquiry_update() FROM PUBLIC,anon,authenticated;

-- Conversations are immutable to clients; messages update their metadata via trusted triggers.
DROP POLICY "conversation_participants" ON public.conversations;
CREATE POLICY "conversation_participants_read" ON public.conversations FOR SELECT
 USING(customer_id=auth.uid() OR vendor_id=auth.uid() OR public.is_admin());
ALTER FUNCTION public.update_conversation_on_message() SECURITY DEFINER SET search_path='public';
REVOKE EXECUTE ON FUNCTION public.update_conversation_on_message() FROM PUBLIC,anon,authenticated;
CREATE POLICY "mark_received_messages_read" ON public.messages FOR UPDATE USING(sender_id<>auth.uid() AND EXISTS
 (SELECT 1 FROM public.conversations c WHERE c.id=conversation_id AND auth.uid() IN (c.customer_id,c.vendor_id)))
 WITH CHECK(sender_id<>auth.uid() AND EXISTS
 (SELECT 1 FROM public.conversations c WHERE c.id=conversation_id AND auth.uid() IN (c.customer_id,c.vendor_id)));
REVOKE UPDATE ON public.messages FROM authenticated;
GRANT UPDATE (read_at,is_read) ON public.messages TO authenticated;

-- Booking lifecycle: vendor starts/completes, either party can cancel before completion.
CREATE FUNCTION public.transition_booking(p_booking_id uuid,p_status text)
RETURNS public.bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE b public.bookings%ROWTYPE; vendor_user uuid;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF NOT FOUND OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Booking not found' USING ERRCODE='P0002'; END IF;
 SELECT user_id INTO vendor_user FROM public.vendor_profiles WHERE id=b.vendor_id;
 IF NOT EXISTS(SELECT 1 FROM public.user_profiles WHERE id=auth.uid() AND is_active AND NOT is_suspended AND deleted_at IS NULL) THEN
  RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
 END IF;
 IF NOT ((auth.uid()=vendor_user AND ((b.status='confirmed' AND p_status='in_progress') OR (b.status='in_progress' AND p_status='completed') OR (b.status IN ('confirmed','in_progress') AND p_status='cancelled_by_vendor')))
 OR (auth.uid()=b.customer_id AND b.status IN ('confirmed','in_progress') AND p_status='cancelled_by_customer')) THEN
  RAISE EXCEPTION 'Invalid booking transition' USING ERRCODE='42501';
 END IF;
 UPDATE public.bookings SET status=p_status,completed_at=CASE WHEN p_status='completed' THEN now() ELSE completed_at END,
  cancelled_at=CASE WHEN p_status LIKE 'cancelled_%' THEN now() ELSE cancelled_at END WHERE id=b.id RETURNING * INTO b;
 RETURN b;
END; $$;
REVOKE EXECUTE ON FUNCTION public.transition_booking(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.transition_booking(uuid,text) TO authenticated;
CREATE FUNCTION public.notify_sent_quotation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF OLD.status='draft' AND NEW.status='sent' THEN
  UPDATE public.inquiries SET status='responded' WHERE id=NEW.inquiry_id AND status IN ('sent','viewed','accepted','negotiating');
  INSERT INTO public.notifications(user_id,type,title,body,resource_type,resource_id,action_url)
    VALUES(NEW.customer_id,'quotation_sent','Quotation received','A vendor sent a quotation for your event.',
      'quotation',NEW.id,'/events/'||NEW.event_id||'/workspace');
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER notify_sent_quotation AFTER UPDATE ON public.quotations FOR EACH ROW EXECUTE FUNCTION public.notify_sent_quotation();
REVOKE EXECUTE ON FUNCTION public.notify_sent_quotation() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.recalculate_workspace_stats(p_workspace_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  v_event_id UUID;
  v_budget_total NUMERIC;
  v_budget_spent NUMERIC;
  v_tasks_total INT;
  v_tasks_done INT;
  v_vendors_confirmed INT;
  v_health NUMERIC;
BEGIN
  SELECT event_id INTO v_event_id FROM public.event_workspaces WHERE id = p_workspace_id;

  SELECT COALESCE(budget_total, 0) INTO v_budget_total FROM public.events WHERE id = v_event_id;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status IN ('done', 'skipped'))
  INTO v_tasks_total, v_tasks_done
  FROM public.event_tasks WHERE workspace_id = p_workspace_id;

  SELECT COALESCE(SUM(COALESCE(actual_amount, estimated_amount)) FILTER (WHERE status <> 'cancelled'), 0) INTO v_budget_spent
  FROM public.budget_items WHERE workspace_id = p_workspace_id;

  SELECT COUNT(DISTINCT vendor_id) INTO v_vendors_confirmed
  FROM public.event_vendor_shortlists WHERE event_id = v_event_id AND status = 'booked';

  -- Simple health score: average of task completion, budget set, vendors confirmed
  v_health := 0;
  IF v_tasks_total > 0 THEN v_health := v_health + (v_tasks_done::numeric / v_tasks_total) * 40; END IF;
  IF v_budget_total > 0 THEN v_health := v_health + 30; END IF;
  IF v_vendors_confirmed > 0 THEN v_health := v_health + LEAST(v_vendors_confirmed, 3) * 10; END IF;

  UPDATE public.event_workspaces SET
    tasks_total = v_tasks_total,
    tasks_completed = v_tasks_done,
    tasks_completion_pct = CASE WHEN v_tasks_total > 0 THEN ROUND((v_tasks_done::numeric / v_tasks_total) * 100, 1) ELSE 0 END,
    budget_utilization_pct = CASE WHEN v_budget_total > 0 THEN ROUND((v_budget_spent / v_budget_total) * 100, 1) ELSE 0 END,
    vendors_confirmed_count = v_vendors_confirmed,
    overall_health_score = LEAST(ROUND(v_health, 1), 100),
    updated_at = NOW()
  WHERE id = p_workspace_id;
END;
$$;


CREATE OR REPLACE FUNCTION public.generate_quote_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quote_number IS NULL OR NEW.quote_number = '' THEN
    NEW.quote_number := 'QT-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
                        LPAD(nextval('public.quote_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path='';


CREATE OR REPLACE FUNCTION public.generate_booking_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.booking_number IS NULL OR NEW.booking_number = '' THEN
    NEW.booking_number := 'BK-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
                          LPAD(nextval('public.booking_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path='';


-- Row-level access remains blocked for suspended/disabled accounts even through direct Data API calls.
CREATE FUNCTION public.active_account() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.user_profiles WHERE id=auth.uid() AND is_active IS TRUE AND is_suspended IS NOT TRUE AND deleted_at IS NULL)
$$;
REVOKE EXECUTE ON FUNCTION public.active_account() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.active_account() TO authenticated;
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['events','event_workspaces','budget_items','event_tasks','event_notes',
   'event_vendor_shortlists','vendor_favorites','inquiries','conversations','messages','quotations',
   'bookings','reviews','review_helpful_votes','notifications','vendor_verifications','vendor_subscriptions']
 LOOP
  EXECUTE format('CREATE POLICY active_account_only ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.active_account()) WITH CHECK (public.active_account())',t);
 END LOOP;
END $$;

-- A booked calendar slot cannot be overwritten or double booked by an untrusted client.
CREATE FUNCTION public.guard_available_slot() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND NOT public.is_admin() THEN
  IF TG_OP='DELETE' THEN
   IF OLD.status='booked' THEN RAISE EXCEPTION 'Booked slot cannot be removed' USING ERRCODE='42501'; END IF;
  ELSIF NEW.status='booked' OR NEW.booking_id IS NOT NULL OR (TG_OP='UPDATE' AND OLD.status='booked') THEN
   RAISE EXCEPTION 'Booked slot cannot be modified' USING ERRCODE='42501';
  END IF;
 END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END; $$;
CREATE TRIGGER guard_available_slot BEFORE INSERT OR UPDATE OR DELETE ON public.vendor_availability FOR EACH ROW EXECUTE FUNCTION public.guard_available_slot();
REVOKE EXECUTE ON FUNCTION public.guard_available_slot() FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.record_booking_slot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  INSERT INTO public.vendor_availability(vendor_id,date,status,booking_id) VALUES(NEW.vendor_id,NEW.event_date,'booked',NEW.id)
   ON CONFLICT(vendor_id,date) DO UPDATE SET status='booked',booking_id=NEW.id
     WHERE public.vendor_availability.status IN ('available','tentative');
  IF NOT FOUND THEN RAISE EXCEPTION 'Vendor is unavailable on that date' USING ERRCODE='23514'; END IF;
 ELSIF NEW.status IN ('cancelled_by_vendor','cancelled_by_customer') AND OLD.status<>NEW.status THEN
  DELETE FROM public.vendor_availability WHERE booking_id=NEW.id;
 END IF;
 UPDATE public.vendor_profiles SET total_bookings=(SELECT count(*) FROM public.bookings
  WHERE vendor_id=NEW.vendor_id AND status NOT IN ('cancelled_by_customer','cancelled_by_vendor')) WHERE id=NEW.vendor_id;
 RETURN NEW;
END; $$;
CREATE TRIGGER record_booking_slot AFTER INSERT OR UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.record_booking_slot();
REVOKE EXECUTE ON FUNCTION public.record_booking_slot() FROM PUBLIC,anon,authenticated;
COMMIT;
