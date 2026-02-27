/*
  # Optimize RLS Policies - Auth Function Calls (Fixed v3)

  This migration optimizes RLS policies that re-evaluate auth functions for each row.
  By wrapping auth.uid() in SELECT statements, the function is evaluated once per query
  instead of once per row, significantly improving query performance at scale.
*/

-- Meta Pipeline
DROP POLICY IF EXISTS "meta_pipeline_delete" ON public.meta_pipeline;
CREATE POLICY "meta_pipeline_delete" ON public.meta_pipeline
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- Consultants
DROP POLICY IF EXISTS "consultants_delete" ON public.consultants;
CREATE POLICY "consultants_delete" ON public.consultants
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- Monitoring Evaluations
DROP POLICY IF EXISTS "monitoring_evaluations_delete" ON public.monitoring_evaluations;
DROP POLICY IF EXISTS "monitoring_evaluations_insert" ON public.monitoring_evaluations;
DROP POLICY IF EXISTS "monitoring_evaluations_select" ON public.monitoring_evaluations;
DROP POLICY IF EXISTS "monitoring_evaluations_update" ON public.monitoring_evaluations;

CREATE POLICY "monitoring_evaluations_select" ON public.monitoring_evaluations
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

CREATE POLICY "monitoring_evaluations_insert" ON public.monitoring_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

CREATE POLICY "monitoring_evaluations_update" ON public.monitoring_evaluations
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

CREATE POLICY "monitoring_evaluations_delete" ON public.monitoring_evaluations
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

-- Monitoring Forms
DROP POLICY IF EXISTS "monitoring_forms_delete" ON public.monitoring_forms;
DROP POLICY IF EXISTS "monitoring_forms_insert" ON public.monitoring_forms;
DROP POLICY IF EXISTS "monitoring_forms_update" ON public.monitoring_forms;

CREATE POLICY "monitoring_forms_insert" ON public.monitoring_forms
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

CREATE POLICY "monitoring_forms_update" ON public.monitoring_forms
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

CREATE POLICY "monitoring_forms_delete" ON public.monitoring_forms
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- Trainings
DROP POLICY IF EXISTS "trainings_delete" ON public.trainings;
CREATE POLICY "trainings_delete" ON public.trainings
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- Monitoring Categories
DROP POLICY IF EXISTS "monitoring_categories_delete" ON public.monitoring_categories;
CREATE POLICY "monitoring_categories_delete" ON public.monitoring_categories
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- Monitoring Items
DROP POLICY IF EXISTS "monitoring_items_delete" ON public.monitoring_items;
CREATE POLICY "monitoring_items_delete" ON public.monitoring_items
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- Monitoring Scores
DROP POLICY IF EXISTS "monitoring_scores_delete" ON public.monitoring_scores;
DROP POLICY IF EXISTS "monitoring_scores_insert" ON public.monitoring_scores;
DROP POLICY IF EXISTS "monitoring_scores_select" ON public.monitoring_scores;

CREATE POLICY "monitoring_scores_select" ON public.monitoring_scores
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

CREATE POLICY "monitoring_scores_insert" ON public.monitoring_scores
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

CREATE POLICY "monitoring_scores_delete" ON public.monitoring_scores
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

-- Personals
DROP POLICY IF EXISTS "personals_delete" ON public.personals;
CREATE POLICY "personals_delete" ON public.personals
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Occurrences
DROP POLICY IF EXISTS "occurrences_delete" ON public.occurrences;
CREATE POLICY "occurrences_delete" ON public.occurrences
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Mentoring Sessions
DROP POLICY IF EXISTS "mentoring_sessions_delete" ON public.mentoring_sessions;
CREATE POLICY "mentoring_sessions_delete" ON public.mentoring_sessions
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- Deal Wins
DROP POLICY IF EXISTS "deal_wins_delete" ON public.deal_wins;
CREATE POLICY "deal_wins_delete" ON public.deal_wins
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- Pipeline Results
DROP POLICY IF EXISTS "pipeline_results_delete" ON public.pipeline_results;
CREATE POLICY "pipeline_results_delete" ON public.pipeline_results
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Consultant Pipeline Results
DROP POLICY IF EXISTS "consultant_pipeline_results_delete" ON public.consultant_pipeline_results;
CREATE POLICY "consultant_pipeline_results_delete" ON public.consultant_pipeline_results
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'qualidade')
    )
  );

-- Documents
DROP POLICY IF EXISTS "documents_delete" ON public.documents;
CREATE POLICY "documents_delete" ON public.documents
  FOR DELETE TO authenticated
  USING (
    uploaded_by = (SELECT auth.uid()) OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- Events
DROP POLICY IF EXISTS "events_delete" ON public.events;
CREATE POLICY "events_delete" ON public.events
  FOR DELETE TO authenticated
  USING (
    created_by = (SELECT auth.uid()) OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Audits - uses audited_by instead of created_by
DROP POLICY IF EXISTS "audits_delete" ON public.audits;
CREATE POLICY "audits_delete" ON public.audits
  FOR DELETE TO authenticated
  USING (
    audited_by = (SELECT auth.uid()) OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Supervisor Requests
DROP POLICY IF EXISTS "supervisor_requests_delete" ON public.supervisor_requests;
CREATE POLICY "supervisor_requests_delete" ON public.supervisor_requests
  FOR DELETE TO authenticated
  USING (
    supervisor_id = (SELECT auth.uid()) OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );