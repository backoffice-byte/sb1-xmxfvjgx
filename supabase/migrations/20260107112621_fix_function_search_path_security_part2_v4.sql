/*
  # Fix Function Search Path Security - Part 2 (Fixed v4)

  Continues fixing functions with mutable search_path.
  Uses correct column names for triggers.
*/

-- Get Overdue Feedbacks
DROP FUNCTION IF EXISTS public.get_overdue_feedbacks();
CREATE FUNCTION public.get_overdue_feedbacks()
RETURNS TABLE (
  audit_id uuid,
  consultant_name text,
  days_overdue integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    qa.id,
    c.name,
    EXTRACT(DAY FROM now() - qa.audit_date)::integer AS days_overdue
  FROM public.quality_audits qa
  INNER JOIN public.consultants c ON c.id = qa.consultant_id
  WHERE qa.type = 'formal'
    AND qa.feedback IS NULL
    AND qa.audit_date < now() - INTERVAL '48 hours'
  ORDER BY qa.audit_date ASC;
END;
$$;

-- Calculate Quadrant
DROP FUNCTION IF EXISTS public.calculate_quadrant(numeric, numeric);
CREATE FUNCTION public.calculate_quadrant(
  quality_score numeric,
  production_score numeric
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF quality_score >= 50 AND production_score >= 50 THEN
    RETURN 'high_performance';
  ELSIF quality_score >= 50 AND production_score < 50 THEN
    RETURN 'high_quality';
  ELSIF quality_score < 50 AND production_score >= 50 THEN
    RETURN 'high_production';
  ELSE
    RETURN 'needs_improvement';
  END IF;
END;
$$;

-- Get Consultant Performance
DROP FUNCTION IF EXISTS public.get_consultant_performance(uuid);
CREATE FUNCTION public.get_consultant_performance(consultant_id_param uuid)
RETURNS TABLE (
  consultant_id uuid,
  consultant_name text,
  avg_quality_score numeric,
  total_audits bigint,
  avg_production numeric,
  quadrant text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  quality_avg numeric;
  production_avg numeric;
BEGIN
  SELECT 
    AVG(score),
    COUNT(*)
  INTO quality_avg, total_audits
  FROM public.quality_audits
  WHERE consultant_id = consultant_id_param;

  SELECT AVG(enrollments)
  INTO production_avg
  FROM public.daily_enrollments
  WHERE consultant_id = consultant_id_param;

  RETURN QUERY
  SELECT
    consultant_id_param,
    c.name,
    COALESCE(quality_avg, 0),
    COALESCE(total_audits, 0),
    COALESCE(production_avg, 0),
    public.calculate_quadrant(
      COALESCE(quality_avg, 0),
      COALESCE(production_avg, 0)
    )
  FROM public.consultants c
  WHERE c.id = consultant_id_param;
END;
$$;

-- Mark Overdue Actions
DROP FUNCTION IF EXISTS public.mark_overdue_actions();
CREATE FUNCTION public.mark_overdue_actions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  UPDATE public.admin_action_requests
  SET status = 'overdue'
  WHERE status = 'pending'
    AND due_date < CURRENT_DATE
    AND due_date IS NOT NULL;
END;
$$;

-- Notify Supervisors and Admins (with CASCADE)
DROP FUNCTION IF EXISTS public.notify_supervisors_and_admins() CASCADE;
CREATE FUNCTION public.notify_supervisors_and_admins()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  -- Trigger function - implementation depends on notification system
  RAISE NOTICE 'Notification triggered for table %', TG_TABLE_NAME;
  RETURN NEW;
END;
$$;

-- Recreate triggers for notify_supervisors_and_admins
DROP TRIGGER IF EXISTS trigger_notify_supervisor_request ON public.supervisor_requests;
CREATE TRIGGER trigger_notify_supervisor_request
  AFTER INSERT ON public.supervisor_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_supervisors_and_admins();

DROP TRIGGER IF EXISTS trigger_notify_feedback ON public.quality_audits;
CREATE TRIGGER trigger_notify_feedback
  AFTER UPDATE ON public.quality_audits
  FOR EACH ROW
  WHEN (NEW.feedback IS NOT NULL AND OLD.feedback IS NULL)
  EXECUTE FUNCTION public.notify_supervisors_and_admins();

DROP TRIGGER IF EXISTS trigger_notify_occurrence ON public.occurrences;
CREATE TRIGGER trigger_notify_occurrence
  AFTER INSERT ON public.occurrences
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_supervisors_and_admins();

DROP TRIGGER IF EXISTS trigger_notify_mentoring ON public.mentoring_sessions;
CREATE TRIGGER trigger_notify_mentoring
  AFTER INSERT ON public.mentoring_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_supervisors_and_admins();

DROP TRIGGER IF EXISTS trigger_notify_personal ON public.personals;
CREATE TRIGGER trigger_notify_personal
  AFTER INSERT ON public.personals
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_supervisors_and_admins();