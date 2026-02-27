/*
  # Corrigir Todas as Políticas RLS para Usar JWT

  1. Problema
    - Muitas políticas ainda fazem queries na tabela profiles
    - Isso causa recursão quando profiles é acessada
    
  2. Solução
    - Atualizar todas as políticas para usar public.get_user_role()
    - Esta função usa JWT e não causa recursão
    
  3. Tabelas Afetadas
    - audits
    - justifications
    - monitoring_evaluations
    - occurrences
    - personals
    - mentoring_sessions
*/

-- ============================================================================
-- AUDITS - Atualizar todas as políticas para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "audits_delete" ON public.audits;
DROP POLICY IF EXISTS "audits_delete_admin_only" ON public.audits;
DROP POLICY IF EXISTS "Auditores, supervisores e admins podem criar auditorias" ON public.audits;
DROP POLICY IF EXISTS "audits_insert_anonymous" ON public.audits;
DROP POLICY IF EXISTS "audits_insert_authenticated" ON public.audits;
DROP POLICY IF EXISTS "audits_select_qualidade_admin_supervisor" ON public.audits;
DROP POLICY IF EXISTS "audits_select_consultor_own" ON public.audits;
DROP POLICY IF EXISTS "audits_update_qualidade_admin_supervisor" ON public.audits;

-- Permitir INSERT apenas para qualidade, admin e supervisor
CREATE POLICY "audits_insert" ON public.audits
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('qualidade', 'administrador', 'supervisor')
  );

-- Permitir SELECT para qualidade, admin e supervisor (ver todas)
-- Consultores veem apenas suas próprias
CREATE POLICY "audits_select" ON public.audits
  FOR SELECT TO authenticated
  USING (
    public.get_user_role() IN ('qualidade', 'administrador', 'supervisor') OR
    consultor IN (
      SELECT full_name FROM profiles WHERE id = auth.uid()
    )
  );

-- Permitir UPDATE para qualidade, admin e supervisor
CREATE POLICY "audits_update" ON public.audits
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('qualidade', 'administrador', 'supervisor')
  )
  WITH CHECK (
    public.get_user_role() IN ('qualidade', 'administrador', 'supervisor')
  );

-- Permitir DELETE apenas para admins
CREATE POLICY "audits_delete" ON public.audits
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- JUSTIFICATIONS - Atualizar para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "Only admins can delete justifications" ON public.justifications;
DROP POLICY IF EXISTS "Admins and quality can insert justifications" ON public.justifications;
DROP POLICY IF EXISTS "Authenticated users can view justifications" ON public.justifications;
DROP POLICY IF EXISTS "Admins and quality can update justifications" ON public.justifications;

CREATE POLICY "justifications_select" ON public.justifications
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "justifications_insert" ON public.justifications
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

CREATE POLICY "justifications_update" ON public.justifications
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

CREATE POLICY "justifications_delete" ON public.justifications
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- MONITORING_EVALUATIONS - Atualizar para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "monitoring_evaluations_delete" ON public.monitoring_evaluations;
DROP POLICY IF EXISTS "monitoring_evaluations_insert" ON public.monitoring_evaluations;
DROP POLICY IF EXISTS "monitoring_evaluations_select" ON public.monitoring_evaluations;
DROP POLICY IF EXISTS "monitoring_evaluations_update" ON public.monitoring_evaluations;

CREATE POLICY "monitoring_evaluations_select" ON public.monitoring_evaluations
  FOR SELECT TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'supervisor', 'qualidade')
  );

CREATE POLICY "monitoring_evaluations_insert" ON public.monitoring_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'supervisor', 'qualidade')
  );

CREATE POLICY "monitoring_evaluations_update" ON public.monitoring_evaluations
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'supervisor', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'supervisor', 'qualidade')
  );

CREATE POLICY "monitoring_evaluations_delete" ON public.monitoring_evaluations
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'supervisor', 'qualidade')
  );

-- ============================================================================
-- OCCURRENCES - Atualizar para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "occurrences_delete" ON public.occurrences;
DROP POLICY IF EXISTS "Supervisors and admins can insert occurrences" ON public.occurrences;
DROP POLICY IF EXISTS "Users can view occurrences" ON public.occurrences;
DROP POLICY IF EXISTS "Supervisors and admins can update occurrences" ON public.occurrences;

CREATE POLICY "occurrences_select" ON public.occurrences
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "occurrences_insert" ON public.occurrences
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  );

CREATE POLICY "occurrences_update" ON public.occurrences
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  );

CREATE POLICY "occurrences_delete" ON public.occurrences
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- PERSONALS - Atualizar para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "personals_delete" ON public.personals;
DROP POLICY IF EXISTS "Supervisors and admins can insert personals" ON public.personals;
DROP POLICY IF EXISTS "Users can view personals" ON public.personals;
DROP POLICY IF EXISTS "Supervisors and admins can update personals" ON public.personals;

CREATE POLICY "personals_select" ON public.personals
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "personals_insert" ON public.personals
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  );

CREATE POLICY "personals_update" ON public.personals
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  );

CREATE POLICY "personals_delete" ON public.personals
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- MENTORING_SESSIONS - Atualizar para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "mentoring_sessions_delete" ON public.mentoring_sessions;
DROP POLICY IF EXISTS "Users can view own mentoring sessions" ON public.mentoring_sessions;

CREATE POLICY "mentoring_sessions_select" ON public.mentoring_sessions
  FOR SELECT TO authenticated
  USING (
    mentor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = mentoring_sessions.consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    public.get_user_role() IN ('supervisor', 'administrador')
  );

CREATE POLICY "mentoring_sessions_insert" ON public.mentoring_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  );

CREATE POLICY "mentoring_sessions_update" ON public.mentoring_sessions
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('supervisor', 'administrador', 'qualidade')
  );

CREATE POLICY "mentoring_sessions_delete" ON public.mentoring_sessions
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'supervisor')
  );
