-- The original independent foreign keys allowed a customer to associate an item
-- with the ID of another event's workspace. Keep both links consistent at the DB.
ALTER TABLE public.event_workspaces
  ADD CONSTRAINT event_workspaces_id_event_unique UNIQUE (id, event_id);
ALTER TABLE public.event_tasks
  ADD CONSTRAINT event_tasks_workspace_event_fkey
  FOREIGN KEY (workspace_id, event_id) REFERENCES public.event_workspaces(id, event_id) ON DELETE CASCADE;
ALTER TABLE public.event_notes
  ADD CONSTRAINT event_notes_workspace_event_fkey
  FOREIGN KEY (workspace_id, event_id) REFERENCES public.event_workspaces(id, event_id) ON DELETE CASCADE;
ALTER TABLE public.budget_items
  ADD CONSTRAINT budget_items_workspace_event_fkey
  FOREIGN KEY (workspace_id, event_id) REFERENCES public.event_workspaces(id, event_id) ON DELETE CASCADE;

-- The composite foreign keys replace, rather than duplicate, the original single-column
-- workspace links so PostgREST relationship embedding stays unambiguous.
ALTER TABLE public.event_tasks DROP CONSTRAINT event_tasks_workspace_id_fkey;
ALTER TABLE public.event_notes DROP CONSTRAINT event_notes_workspace_id_fkey;
ALTER TABLE public.budget_items DROP CONSTRAINT budget_items_workspace_id_fkey;

-- Only the existing database-owned triggers need to invoke this definer helper.
REVOKE EXECUTE ON FUNCTION public.recalculate_workspace_stats(uuid) FROM PUBLIC, anon, authenticated;
ALTER FUNCTION public.recalculate_workspace_stats(uuid) SET search_path = pg_catalog, public;

-- Compare the inquiry's event with the outer event, not its own inquiry ID.
DROP POLICY "vendors_see_inquiry_events" ON public.events;
CREATE POLICY "vendors_see_inquiry_events" ON public.events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.inquiries i
      WHERE i.event_id = events.id AND i.vendor_id = public.my_vendor_id()
    )
  );
