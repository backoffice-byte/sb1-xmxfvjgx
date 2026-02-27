/*
  # Fix Function Search Path Security

  This migration fixes functions with mutable search_path, which can be vulnerable
  to object substitution attacks. By setting an explicit search_path, we ensure
  functions always reference the correct schemas.

  ## Functions Updated
  
  All trigger functions and utility functions now have explicit search_path set
  to 'public, pg_catalog' to prevent security vulnerabilities.
*/

-- Update Daily Enrollments Trigger
CREATE OR REPLACE FUNCTION public.update_daily_enrollments_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Documents Trigger
CREATE OR REPLACE FUNCTION public.update_documents_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Email Notification Configs Trigger
CREATE OR REPLACE FUNCTION public.update_email_notification_configs_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Sales Quality Audits Trigger
CREATE OR REPLACE FUNCTION public.update_sales_quality_audits_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Deal Wins Quality Status
CREATE OR REPLACE FUNCTION public.update_deal_wins_quality_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF NEW.quality_status IS DISTINCT FROM OLD.quality_status THEN
    UPDATE public.deal_wins
    SET quality_status = NEW.quality_status,
        needs_quality_audit = CASE 
          WHEN NEW.quality_status IN ('approved', 'approved_with_feedback') THEN false
          ELSE true
        END
    WHERE id = NEW.deal_win_id;
  END IF;
  RETURN NEW;
END;
$$;

-- Record Audit History
CREATE OR REPLACE FUNCTION public.record_audit_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  INSERT INTO public.sales_quality_audit_history (
    deal_win_id,
    quality_status,
    audit_result,
    observation,
    changed_by_id,
    changed_at
  )
  VALUES (
    NEW.deal_win_id,
    NEW.quality_status,
    NEW.audit_result,
    NEW.observation,
    NEW.auditor_id,
    now()
  );
  RETURN NEW;
END;
$$;

-- Update Audit Justifications Trigger
CREATE OR REPLACE FUNCTION public.update_audit_justifications_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Justifications Trigger
CREATE OR REPLACE FUNCTION public.update_justifications_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Deal Wins Trigger
CREATE OR REPLACE FUNCTION public.update_deal_wins_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Meta Pipeline Trigger
CREATE OR REPLACE FUNCTION public.update_meta_pipeline_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update Bitrix Pipelines Trigger
CREATE OR REPLACE FUNCTION public.update_bitrix_pipelines_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Generic Updated At Trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Sync User Role to Metadata
CREATE OR REPLACE FUNCTION public.sync_user_role_to_metadata()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog, auth
AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_metadata = 
    COALESCE(raw_app_metadata, '{}'::jsonb) || 
    jsonb_build_object('role', NEW.role::text)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;