-- A quotation is created as a vendor-owned draft. Only a transaction may send, withdraw, or accept it.
ALTER TABLE public.quotations ADD CONSTRAINT quotations_inquiry_version_unique UNIQUE (inquiry_id, version);
ALTER POLICY "vendors_create_quotations" ON public.quotations WITH CHECK (
  vendor_id = public.my_vendor_id() AND status = 'draft'
  AND total_amount >= 0 AND version > 0 AND tax_rate BETWEEN 0 AND 100
  AND total_amount = subtotal + tax_amount - discount_amount
  AND EXISTS (
    SELECT 1 FROM public.inquiries i JOIN public.conversations c ON c.inquiry_id=i.id
    WHERE i.id=quotations.inquiry_id AND i.vendor_id=quotations.vendor_id AND i.customer_id=quotations.customer_id
      AND i.event_id=quotations.event_id AND c.id=quotations.conversation_id
      AND c.customer_id=i.customer_id AND c.vendor_id=auth.uid()
  )
);
DROP POLICY "customers_update_quotation_status" ON public.quotations;
DROP POLICY "vendors_update_own_quotations" ON public.quotations;

CREATE FUNCTION public.transition_vendor_quotation(p_id uuid, p_action text)
RETURNS public.quotations LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $fn$
DECLARE q public.quotations%ROWTYPE; vendor uuid;
BEGIN
  vendor := public.my_vendor_id();
  IF vendor IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  SELECT * INTO q FROM public.quotations WHERE id=p_id AND vendor_id=vendor FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  IF p_action='send' THEN
    IF q.status<>'draft' OR q.valid_until IS NULL OR q.valid_until<CURRENT_DATE THEN
      RAISE EXCEPTION 'Draft is not valid for sending' USING ERRCODE='22023';
    END IF;
    UPDATE public.quotations SET status='sent' WHERE id=q.id RETURNING * INTO q;
    UPDATE public.inquiries SET status='responded', responded_at=now() WHERE id=q.inquiry_id AND status IN ('sent','viewed','negotiating');
    UPDATE public.event_vendor_shortlists SET status='quoted' WHERE event_id=q.event_id AND vendor_id=q.vendor_id AND status IN ('shortlisted','inquired');
    INSERT INTO public.notifications(user_id,type,title,body,resource_type,resource_id,action_url)
      VALUES(q.customer_id,'quotation_sent','Quotation sent','The vendor has sent a quotation','quotation',q.id,'/events');
  ELSIF p_action='withdraw' THEN
    IF q.status NOT IN ('draft','sent','viewed','negotiating') THEN RAISE EXCEPTION 'Quotation cannot be withdrawn' USING ERRCODE='22023'; END IF;
    UPDATE public.quotations SET status='cancelled' WHERE id=q.id RETURNING * INTO q;
  ELSE RAISE EXCEPTION 'Invalid action' USING ERRCODE='22023';
  END IF;
  RETURN q;
END; $fn$;

CREATE FUNCTION public.respond_to_quotation(p_id uuid,p_action text)
RETURNS public.quotations LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $fn$
DECLARE q public.quotations%ROWTYPE; inquiry public.inquiries%ROWTYPE; event_date_value date; vendor_user uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.user_profiles WHERE id=auth.uid() AND is_active AND NOT is_suspended) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  SELECT * INTO q FROM public.quotations WHERE id=p_id AND customer_id=auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
  IF q.status NOT IN ('sent','viewed') OR q.valid_until IS NULL OR q.valid_until<CURRENT_DATE THEN
    RAISE EXCEPTION 'Quotation not open' USING ERRCODE='22023'; END IF;
  IF p_action NOT IN ('accept','reject') THEN RAISE EXCEPTION 'Invalid response' USING ERRCODE='22023'; END IF;
  SELECT * INTO inquiry FROM public.inquiries i WHERE i.id=q.inquiry_id AND i.customer_id=q.customer_id AND i.vendor_id=q.vendor_id AND i.event_id=q.event_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quotation party mismatch' USING ERRCODE='22023'; END IF;
  SELECT user_id INTO vendor_user FROM public.vendor_profiles WHERE id=q.vendor_id;
  IF p_action='accept' THEN
    SELECT COALESCE(q.event_date,inquiry.event_date,e.event_date) INTO event_date_value FROM public.events e WHERE e.id=q.event_id AND e.customer_id=q.customer_id AND e.deleted_at IS NULL;
    IF event_date_value IS NULL THEN RAISE EXCEPTION 'Event date required to book' USING ERRCODE='22023'; END IF;
    INSERT INTO public.bookings(quotation_id,inquiry_id,event_id,customer_id,vendor_id,total_amount,currency,event_date,status)
      VALUES(q.id,q.inquiry_id,q.event_id,q.customer_id,q.vendor_id,q.total_amount,COALESCE(q.currency,'INR'),event_date_value,'confirmed');
    UPDATE public.inquiries SET status='accepted',responded_at=now() WHERE id=q.inquiry_id;
    UPDATE public.event_vendor_shortlists SET status='booked' WHERE event_id=q.event_id AND vendor_id=q.vendor_id;
    UPDATE public.quotations SET status='accepted',responded_at=now() WHERE id=q.id RETURNING * INTO q;
  ELSE
    UPDATE public.quotations SET status='rejected',responded_at=now() WHERE id=q.id RETURNING * INTO q;
  END IF;
  INSERT INTO public.notifications(user_id,type,title,body,resource_type,resource_id,action_url)
    VALUES(vendor_user,CASE WHEN p_action='accept' THEN 'quotation_accepted' ELSE 'quotation_rejected' END,
      CASE WHEN p_action='accept' THEN 'Quotation accepted' ELSE 'Quotation rejected' END,
      CASE WHEN p_action='accept' THEN 'The customer accepted your quotation' ELSE 'The customer rejected your quotation' END,
      'quotation',q.id,'/vendor/quotations/' || q.id::text);
  RETURN q;
END; $fn$;
REVOKE EXECUTE ON FUNCTION public.transition_vendor_quotation(uuid,text),public.respond_to_quotation(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.transition_vendor_quotation(uuid,text),public.respond_to_quotation(uuid,text) TO authenticated;
