-- ============================================================
-- Migration 00002: FTS Generated Column + Schema Fixes
-- ============================================================

-- 1. Add persisted fts generated column to vendor_profiles
--    (replaces the expression-based GIN index from migration 00001)

ALTER TABLE public.vendor_profiles
  ADD COLUMN IF NOT EXISTS fts tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english',
      COALESCE(business_name, '') || ' ' ||
      COALESCE(tagline, '') || ' ' ||
      COALESCE(description, '') || ' ' ||
      COALESCE(city, '') || ' ' ||
      COALESCE(state, '')
    )
  ) STORED;

-- Drop the old expression-based GIN index if it exists
DROP INDEX IF EXISTS idx_vendor_profiles_fts;

-- Create the GIN index on the generated column
CREATE INDEX idx_vendor_profiles_fts ON public.vendor_profiles USING gin(fts);

-- 2. Fix is_archived column in conversations
--    The messages route references is_archived but the schema may have
--    separate per-party columns. Normalise to a single is_archived flag
--    for the conversation as a whole (admin-level archive).
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Add missing columns that API routes expect
--    conversations.last_message_at (used for ordering)
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMPTZ;

-- 4. Ensure event_vendor_shortlists has a category_id column
ALTER TABLE public.event_vendor_shortlists
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL;

-- 5. Add message metadata column (used in POST /conversations/:id/messages)
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT NULL;

-- 6. Refresh any stats columns on event_workspaces that
--    the workspace page expects (add missing derived stats columns)
ALTER TABLE public.event_workspaces
  ADD COLUMN IF NOT EXISTS vendors_confirmed_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS budget_utilization_pct NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tasks_completion_pct NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS overall_health_score NUMERIC(5,2) DEFAULT 0;

-- 7. Create a function to recalculate workspace stats
CREATE OR REPLACE FUNCTION public.recalculate_workspace_stats(p_workspace_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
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

  SELECT COALESCE(SUM(actual_amount), COALESCE(SUM(estimated_amount), 0)) INTO v_budget_spent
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

-- 8. Trigger: recalculate workspace stats on task changes
CREATE OR REPLACE FUNCTION public.on_task_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  PERFORM public.recalculate_workspace_stats(
    COALESCE(NEW.workspace_id, OLD.workspace_id)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_task_workspace_stats ON public.event_tasks;
CREATE TRIGGER trg_task_workspace_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.on_task_change();

-- 9. Trigger: recalculate workspace stats on budget_item changes
CREATE OR REPLACE FUNCTION public.on_budget_item_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  PERFORM public.recalculate_workspace_stats(
    COALESCE(NEW.workspace_id, OLD.workspace_id)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_budget_workspace_stats ON public.budget_items;
CREATE TRIGGER trg_budget_workspace_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.budget_items
  FOR EACH ROW EXECUTE FUNCTION public.on_budget_item_change();

-- 10. Trigger: recalculate workspace stats on shortlist changes
CREATE OR REPLACE FUNCTION public.on_shortlist_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_workspace_id UUID;
BEGIN
  SELECT ew.id INTO v_workspace_id
  FROM public.event_workspaces ew
  WHERE ew.event_id = COALESCE(NEW.event_id, OLD.event_id);

  IF v_workspace_id IS NOT NULL THEN
    PERFORM public.recalculate_workspace_stats(v_workspace_id);
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_shortlist_workspace_stats ON public.event_vendor_shortlists;
CREATE TRIGGER trg_shortlist_workspace_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.event_vendor_shortlists
  FOR EACH ROW EXECUTE FUNCTION public.on_shortlist_change();
