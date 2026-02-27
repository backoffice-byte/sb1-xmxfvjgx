/*
  # Restaurar Gerenciamento de Permissões com RLS Baseado em JWT

  1. Problema
    - As políticas RLS foram simplificadas demais para evitar recursão
    - Perdemos o controle de permissões baseado em roles

  2. Solução
    - Criar trigger que sincroniza role do profiles para auth.users metadata
    - Usar auth.jwt() para ler role do JWT (não causa recursão)
    - Restaurar políticas RLS baseadas em role usando JWT

  3. Segurança
    - RLS baseado em roles é restaurado
    - Sem recursão porque usa JWT ao invés de queries
    - Sincronização automática de roles
*/

-- Função para sincronizar role para auth.users metadata
CREATE OR REPLACE FUNCTION public.sync_user_role_to_metadata()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update the user's metadata with their role
  UPDATE auth.users
  SET raw_user_meta_data = jsonb_set(
    COALESCE(raw_user_meta_data, '{}'::jsonb),
    '{role}',
    to_jsonb(NEW.role)
  )
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$;

-- Trigger para sincronizar role automaticamente
DROP TRIGGER IF EXISTS sync_role_to_metadata ON public.profiles;
CREATE TRIGGER sync_role_to_metadata
  AFTER INSERT OR UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_role_to_metadata();

-- Sincronizar todos os roles existentes para metadata
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{role}',
  to_jsonb(p.role)
)
FROM public.profiles p
WHERE auth.users.id = p.id;

-- Função helper para obter role do JWT (não causa recursão)
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    'consultor'
  )::text;
$$;

-- ============================================================================
-- CONSULTANTS - Apenas admins e supervisores podem gerenciar
-- ============================================================================
DROP POLICY IF EXISTS "consultants_insert" ON public.consultants;
DROP POLICY IF EXISTS "consultants_update" ON public.consultants;

CREATE POLICY "consultants_insert" ON public.consultants
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'supervisor')
  );

CREATE POLICY "consultants_update" ON public.consultants
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'supervisor')
  )
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'supervisor')
  );

-- ============================================================================
-- DEAL WINS - Apenas admins e qualidade podem gerenciar
-- ============================================================================
DROP POLICY IF EXISTS "deal_wins_insert" ON public.deal_wins;
DROP POLICY IF EXISTS "deal_wins_update" ON public.deal_wins;

CREATE POLICY "deal_wins_insert" ON public.deal_wins
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

CREATE POLICY "deal_wins_update" ON public.deal_wins
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

-- ============================================================================
-- META PIPELINE - Apenas admins e supervisores podem gerenciar
-- ============================================================================
DROP POLICY IF EXISTS "meta_pipeline_insert" ON public.meta_pipeline;
DROP POLICY IF EXISTS "meta_pipeline_update" ON public.meta_pipeline;

CREATE POLICY "meta_pipeline_insert" ON public.meta_pipeline
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'supervisor')
  );

CREATE POLICY "meta_pipeline_update" ON public.meta_pipeline
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'supervisor')
  )
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'supervisor')
  );

-- ============================================================================
-- EMAIL LOGS - Apenas admins podem inserir
-- ============================================================================
DROP POLICY IF EXISTS "email_logs_insert" ON public.email_logs;

CREATE POLICY "email_logs_insert" ON public.email_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- EMAIL NOTIFICATION LOGS - Apenas admins podem inserir
-- ============================================================================
DROP POLICY IF EXISTS "email_notification_logs_insert" ON public.email_notification_logs;

CREATE POLICY "email_notification_logs_insert" ON public.email_notification_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- SALES QUALITY AUDIT HISTORY - Apenas admins e qualidade
-- ============================================================================
DROP POLICY IF EXISTS "sales_quality_audit_history_select" ON public.sales_quality_audit_history;
DROP POLICY IF EXISTS "sales_quality_audit_history_insert" ON public.sales_quality_audit_history;

CREATE POLICY "sales_quality_audit_history_select" ON public.sales_quality_audit_history
  FOR SELECT TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

CREATE POLICY "sales_quality_audit_history_insert" ON public.sales_quality_audit_history
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

-- ============================================================================
-- SALES QUALITY AUDITS - Apenas admins e qualidade
-- ============================================================================
DROP POLICY IF EXISTS "sales_quality_audits_insert" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "sales_quality_audits_update" ON public.sales_quality_audits;
DROP POLICY IF EXISTS "sales_quality_audits_delete" ON public.sales_quality_audits;

CREATE POLICY "sales_quality_audits_insert" ON public.sales_quality_audits
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

CREATE POLICY "sales_quality_audits_update" ON public.sales_quality_audits
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() IN ('administrador', 'qualidade')
  )
  WITH CHECK (
    public.get_user_role() IN ('administrador', 'qualidade')
  );

CREATE POLICY "sales_quality_audits_delete" ON public.sales_quality_audits
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- PROFILES - Permitir update para admins também (usando JWT)
-- ============================================================================
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    id = auth.uid() OR
    public.get_user_role() = 'administrador'
  )
  WITH CHECK (
    id = auth.uid() OR
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- PROFILES DELETE - Apenas admins
-- ============================================================================
DROP POLICY IF EXISTS "profiles_delete" ON public.profiles;

CREATE POLICY "profiles_delete" ON public.profiles
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );
