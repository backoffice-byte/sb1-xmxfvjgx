/*
  # Fix Insecure RLS Policies (Always True)

  This migration fixes RLS policies that always return true, which effectively
  bypass row-level security and allow unrestricted access.

  ## Critical Security Fixes
  
  These policies were allowing any authenticated user unrestricted access:
  
  1. consultants - Allow consultant management
  2. deal_wins - Authenticated users can delete/insert/update deal wins
  3. email_logs - System can create email logs  
  4. email_notification_logs - Sistema pode inserir logs
  5. meta_pipeline - Authenticated users can delete/insert/update metas
  6. profiles - Allow profile deletion, Users can insert/update profiles
  7. sales_quality_audit_history - Authenticated users can insert audit history
  8. sales_quality_audits - Authenticated users can delete/insert/update quality audits

  ## Changes Made
  
  All policies now properly restrict access based on user roles and ownership.
*/

-- ============================================================================
-- CONSULTANTS - Fix "Allow consultant management" policy
-- ============================================================================
DROP POLICY IF EXISTS "Allow consultant management" ON public.consultants;
DROP POLICY IF EXISTS "Authenticated users can read consultants" ON public.consultants;

-- Consultants can view all consultants
CREATE POLICY "consultants_select" ON public.consultants
  FOR SELECT TO authenticated
  USING (true);

-- Only admins and supervisors can manage consultants
CREATE POLICY "consultants_insert" ON public.consultants
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

CREATE POLICY "consultants_update" ON public.consultants
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- ============================================================================
-- DEAL WINS - Restrict to admins and qualidade only
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated users can delete deal wins" ON public.deal_wins;
DROP POLICY IF EXISTS "Authenticated users can insert deal wins" ON public.deal_wins;
DROP POLICY IF EXISTS "Authenticated users can update deal wins" ON public.deal_wins;
DROP POLICY IF EXISTS "Authenticated users can view all deal wins" ON public.deal_wins;

CREATE POLICY "deal_wins_select" ON public.deal_wins
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "deal_wins_insert" ON public.deal_wins
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

CREATE POLICY "deal_wins_update" ON public.deal_wins
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- ============================================================================
-- EMAIL LOGS - Restrict to system/service role
-- ============================================================================
DROP POLICY IF EXISTS "System can create email logs" ON public.email_logs;

CREATE POLICY "email_logs_insert" ON public.email_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- ============================================================================
-- EMAIL NOTIFICATION LOGS - Restrict to system/admins
-- ============================================================================
DROP POLICY IF EXISTS "Sistema pode inserir logs" ON public.email_notification_logs;

CREATE POLICY "email_notification_logs_insert" ON public.email_notification_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- ============================================================================
-- META PIPELINE - Restrict management to admins and supervisors
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated users can delete metas" ON public.meta_pipeline;
DROP POLICY IF EXISTS "Authenticated users can insert metas" ON public.meta_pipeline;
DROP POLICY IF EXISTS "Authenticated users can update metas" ON public.meta_pipeline;
DROP POLICY IF EXISTS "Authenticated users can view all metas" ON public.meta_pipeline;

CREATE POLICY "meta_pipeline_select" ON public.meta_pipeline
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "meta_pipeline_insert" ON public.meta_pipeline
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

CREATE POLICY "meta_pipeline_update" ON public.meta_pipeline
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- ============================================================================
-- PROFILES - Restrict modifications properly
-- ============================================================================
DROP POLICY IF EXISTS "Allow profile deletion" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (true);

-- Users can insert their own profile
CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
  );

-- Users can update their own profile, admins can update any
CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    id = (SELECT auth.uid()) OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  )
  WITH CHECK (
    id = (SELECT auth.uid()) OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Only admins can delete profiles
CREATE POLICY "profiles_delete" ON public.profiles
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- ============================================================================
-- SALES QUALITY AUDIT HISTORY - Restrict to system/admins
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated users can insert audit history" ON public.sales_quality_audit_history;
DROP POLICY IF EXISTS "Authenticated users can view audit history" ON public.sales_quality_audit_history;

CREATE POLICY "sales_quality_audit_history_select" ON public.sales_quality_audit_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

CREATE POLICY "sales_quality_audit_history_insert" ON public.sales_quality_audit_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- ============================================================================
-- SALES QUALITY AUDITS - Restrict to admins and qualidade
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated users can delete quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can insert quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can update quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can view all quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can view sales quality audits" ON public.sales_quality_audits;

CREATE POLICY "sales_quality_audits_select" ON public.sales_quality_audits
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "sales_quality_audits_insert" ON public.sales_quality_audits
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

CREATE POLICY "sales_quality_audits_update" ON public.sales_quality_audits
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

CREATE POLICY "sales_quality_audits_delete" ON public.sales_quality_audits
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );