/*
  # Remove Duplicate RLS Policies

  This migration removes duplicate RLS policies that were creating multiple permissive
  policies for the same role and action. This improves security clarity and performance.

  ## Tables Updated
  - admin_action_requests
  - audits
  - award_periods
  - award_winners
  - commercial_metrics
  - consultant_pipeline_results
  - consultants
  - daily_production
  - deal_wins
  - documents
  - events
  - feedback_actions
  - goal_progress
  - goals
  - mentoring_sessions
  - meta_pipeline
  - occurrences
  - onboarding_checklist_items
  - onboarding_processes
  - performance_metrics
  - performance_scores
  - period_goals
  - personals
  - pipeline_results
  - quality_audits
  - recognitions
  - role_permissions
  - sales_quality_audits
  - supervisor_requests
  - system_modules
  - training_participations
  - trainings
*/

-- Admin Action Requests - Keep only one DELETE policy
DROP POLICY IF EXISTS "Administrators can delete any action" ON public.admin_action_requests;

-- Audits - Remove old duplicate policies, keep consolidated ones
DROP POLICY IF EXISTS "Admins podem deletar auditorias" ON public.audits;
DROP POLICY IF EXISTS "Users can delete their own audits" ON public.audits;
DROP POLICY IF EXISTS "Auditores e admins podem criar auditorias" ON public.audits;
DROP POLICY IF EXISTS "Authenticated users can create audits" ON public.audits;
DROP POLICY IF EXISTS "Auditores e admins podem ler auditorias" ON public.audits;
DROP POLICY IF EXISTS "Authenticated users can view all audits" ON public.audits;
DROP POLICY IF EXISTS "Consultores podem ver próprias auditorias" ON public.audits;
DROP POLICY IF EXISTS "Auditores e admins podem atualizar auditorias" ON public.audits;
DROP POLICY IF EXISTS "Users can update their own audits" ON public.audits;

-- Award Periods - Keep only one SELECT policy
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar períodos" ON public.award_periods;

-- Award Winners - Keep only one SELECT policy
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar vencedores" ON public.award_winners;

-- Commercial Metrics - Keep only one SELECT policy
DROP POLICY IF EXISTS "Consultants can view own commercial metrics" ON public.commercial_metrics;

-- Consultant Pipeline Results - Keep consolidated SELECT policy
DROP POLICY IF EXISTS "Administradores e Qualidade têm acesso total aos resultados" ON public.consultant_pipeline_results;
DROP POLICY IF EXISTS "Consultores podem ver seus próprios resultados" ON public.consultant_pipeline_results;
DROP POLICY IF EXISTS "Supervisores podem ver resultados de sua equipe" ON public.consultant_pipeline_results;

-- Consultants - Keep only one SELECT and DELETE policy
DROP POLICY IF EXISTS "Allow consultant management" ON public.consultants;

-- Daily Production - Remove duplicate policies
DROP POLICY IF EXISTS "Admins can manage all production" ON public.daily_production CASCADE;
DROP POLICY IF EXISTS "Supervisors can manage production for their product" ON public.daily_production CASCADE;
DROP POLICY IF EXISTS "Consultants can view own production" ON public.daily_production;
DROP POLICY IF EXISTS "Qualidade can view all production" ON public.daily_production;

-- Recreate consolidated daily production policies
CREATE POLICY "daily_production_select" ON public.daily_production
  FOR SELECT TO authenticated
  USING (
    consultant_id IN (
      SELECT c.id FROM public.consultants c
      INNER JOIN public.profiles p ON p.id = c.profile_id
      WHERE p.id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      INNER JOIN public.consultants c ON c.profile_id = p.id
      WHERE p.id = (SELECT auth.uid())
      AND (
        p.role = 'administrador'
        OR p.role = 'qualidade'
        OR (p.role = 'supervisor' AND c.product = (SELECT product FROM public.consultants WHERE id = daily_production.consultant_id))
      )
    )
  );

CREATE POLICY "daily_production_insert" ON public.daily_production
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

CREATE POLICY "daily_production_update" ON public.daily_production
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

CREATE POLICY "daily_production_delete" ON public.daily_production
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role IN ('administrador', 'supervisor')
    )
  );

-- Deal Wins - Keep consolidated policy
DROP POLICY IF EXISTS "Authenticated users can delete deal wins" ON public.deal_wins;

-- Documents - Keep consolidated policy  
DROP POLICY IF EXISTS "Admins and supervisors can delete any document" ON public.documents;
DROP POLICY IF EXISTS "Users can delete own documents" ON public.documents;

-- Events - Keep consolidated policy
DROP POLICY IF EXISTS "Users can delete their own events" ON public.events;

-- Feedback Actions - Keep consolidated policy
DROP POLICY IF EXISTS "Supervisors can manage feedback actions" ON public.feedback_actions;

-- Goal Progress - Keep consolidated policy
DROP POLICY IF EXISTS "Supervisors can manage goal progress" ON public.goal_progress;

-- Goals - Keep consolidated policy
DROP POLICY IF EXISTS "Consultants can view own goals" ON public.goals;

-- Mentoring Sessions - Keep consolidated policy
DROP POLICY IF EXISTS "Supervisors can manage mentoring sessions" ON public.mentoring_sessions;

-- Meta Pipeline - Keep consolidated policy
DROP POLICY IF EXISTS "Authenticated users can delete metas" ON public.meta_pipeline;

-- Occurrences - Keep consolidated policy
DROP POLICY IF EXISTS "Admins can delete occurrences" ON public.occurrences;

-- Onboarding Checklist Items - Remove duplicates
DROP POLICY IF EXISTS "Supervisores e admins podem deletar itens do checklist" ON public.onboarding_checklist_items;
DROP POLICY IF EXISTS "Supervisores e admins podem gerenciar checklist" ON public.onboarding_checklist_items CASCADE;
DROP POLICY IF EXISTS "Usuários autenticados podem ver itens de checklist" ON public.onboarding_checklist_items;

-- Recreate consolidated onboarding checklist policies
CREATE POLICY "onboarding_checklist_select" ON public.onboarding_checklist_items
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "onboarding_checklist_manage" ON public.onboarding_checklist_items
  FOR ALL TO authenticated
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

-- Onboarding Processes - Remove duplicates
DROP POLICY IF EXISTS "Consultores podem ver seu próprio processo" ON public.onboarding_processes;
DROP POLICY IF EXISTS "Supervisores e admins podem ver todos os processos" ON public.onboarding_processes;

-- Performance Metrics - Keep consolidated policy
DROP POLICY IF EXISTS "Consultants can view own metrics" ON public.performance_metrics;

-- Performance Scores - Keep consolidated policy  
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar scores" ON public.performance_scores;

-- Period Goals - Remove duplicates
DROP POLICY IF EXISTS "Admins can manage goals" ON public.period_goals CASCADE;
DROP POLICY IF EXISTS "Consultants can view goals for their product" ON public.period_goals;
DROP POLICY IF EXISTS "Supervisors can view goals for their product" ON public.period_goals;

-- Recreate consolidated period goals policies
CREATE POLICY "period_goals_select" ON public.period_goals
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      INNER JOIN public.consultants c ON c.profile_id = p.id
      WHERE p.id = (SELECT auth.uid())
      AND (
        p.role IN ('administrador', 'qualidade')
        OR c.product = period_goals.product
      )
    )
  );

CREATE POLICY "period_goals_manage" ON public.period_goals
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid())
      AND role = 'administrador'
    )
  );

-- Personals - Keep consolidated policy
DROP POLICY IF EXISTS "Admins can delete personals" ON public.personals;

-- Pipeline Results - Keep consolidated policy
DROP POLICY IF EXISTS "Admins can delete pipeline results" ON public.pipeline_results;

-- Quality Audits - Remove duplicates
DROP POLICY IF EXISTS "Auditors can create audits" ON public.quality_audits;
DROP POLICY IF EXISTS "Consultants can insert suggestions" ON public.quality_audits;
DROP POLICY IF EXISTS "Supervisors and admins can insert feedbacks and warnings" ON public.quality_audits;
DROP POLICY IF EXISTS "Auditors can view all audits" ON public.quality_audits;
DROP POLICY IF EXISTS "Consultants can view own audits" ON public.quality_audits;

-- Recognitions - Keep consolidated policy
DROP POLICY IF EXISTS "All users can view public recognitions" ON public.recognitions;

-- Role Permissions - Keep consolidated policy
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar permissões" ON public.role_permissions CASCADE;

-- Sales Quality Audits - Remove duplicates
DROP POLICY IF EXISTS "Admin users can delete sales audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can delete quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can insert quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Quality and admin users can create sales audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can view all quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can view sales quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Authenticated users can update quality audits" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "Quality and admin users can update sales audits" ON public.sales_quality_audits;

-- Supervisor Requests - Remove duplicates
DROP POLICY IF EXISTS "Administrators can delete any request" ON public.supervisor_requests;
DROP POLICY IF EXISTS "Supervisores podem deletar suas próprias solicitações penden" ON public.supervisor_requests;

-- System Modules - Keep consolidated policy
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar módulos" ON public.system_modules CASCADE;

-- Training Participations - Keep consolidated policy
DROP POLICY IF EXISTS "Supervisors can manage participations" ON public.training_participations;

-- Trainings - Remove duplicates
DROP POLICY IF EXISTS "Supervisors and admins can manage trainings" ON public.trainings CASCADE;
DROP POLICY IF EXISTS "All authenticated users can view trainings" ON public.trainings;