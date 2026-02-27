/*
  # Corrigir Todas as Políticas RLS Restantes para Usar JWT (v2)

  1. Problema
    - Muitas tabelas ainda têm políticas que consultam profiles
    - Causa recursão e erros de permissão
    
  2. Solução
    - Substituir todas as queries em profiles por public.get_user_role()
    - Usar função helper para remover e recriar políticas
    
  3. Segurança
    - Mantém controle baseado em roles
    - Usa JWT para evitar recursão
*/

-- Função para recriar políticas de uma tabela
CREATE OR REPLACE FUNCTION recreate_table_policies(
  p_table_name text,
  p_admin_roles text[] DEFAULT ARRAY['administrador'],
  p_write_roles text[] DEFAULT ARRAY['administrador', 'supervisor'],
  p_delete_roles text[] DEFAULT ARRAY['administrador']
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  policy_rec RECORD;
BEGIN
  -- Remove todas as políticas existentes
  FOR policy_rec IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = p_table_name
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', policy_rec.policyname, p_table_name);
  END LOOP;
  
  -- Cria novas políticas usando JWT
  EXECUTE format('
    CREATE POLICY %I ON public.%I
    FOR SELECT TO authenticated
    USING (true)', 
    p_table_name || '_select', p_table_name);
  
  EXECUTE format('
    CREATE POLICY %I ON public.%I
    FOR INSERT TO authenticated
    WITH CHECK (public.get_user_role() = ANY($1))', 
    p_table_name || '_insert', p_table_name)
  USING p_write_roles;
  
  EXECUTE format('
    CREATE POLICY %I ON public.%I
    FOR UPDATE TO authenticated
    USING (public.get_user_role() = ANY($1))
    WITH CHECK (public.get_user_role() = ANY($1))', 
    p_table_name || '_update', p_table_name)
  USING p_write_roles;
  
  EXECUTE format('
    CREATE POLICY %I ON public.%I
    FOR DELETE TO authenticated
    USING (public.get_user_role() = ANY($1))', 
    p_table_name || '_delete', p_table_name)
  USING p_delete_roles;
  
EXCEPTION
  WHEN undefined_table THEN
    RAISE NOTICE 'Table % does not exist, skipping', p_table_name;
  WHEN OTHERS THEN
    RAISE NOTICE 'Error updating policies for %: %', p_table_name, SQLERRM;
END;
$$;

-- Atualizar tabelas principais
SELECT recreate_table_policies('bitrix_pipelines', ARRAY['administrador'], ARRAY['administrador'], ARRAY['administrador']);
SELECT recreate_table_policies('documents', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('events', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('trainings', ARRAY['administrador'], ARRAY['administrador', 'qualidade', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('goals', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('onboarding_processes', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('supervisor_requests', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('quality_feedbacks', ARRAY['administrador'], ARRAY['administrador', 'qualidade', 'supervisor'], ARRAY['administrador']);

-- Tabelas de métricas e produção
SELECT recreate_table_policies('action_follow_ups', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('action_notifications', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('admin_action_requests', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('audit_justifications', ARRAY['administrador'], ARRAY['administrador', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('audit_monthly_summary', ARRAY['administrador'], ARRAY['administrador', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('commercial_metrics', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('consultant_pipeline_results', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('corrective_actions', ARRAY['administrador'], ARRAY['administrador', 'supervisor', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('daily_enrollments', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('daily_production', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('feedback_actions', ARRAY['administrador'], ARRAY['administrador', 'qualidade', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('goal_progress', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('monitoring_categories', ARRAY['administrador'], ARRAY['administrador', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('monitoring_forms', ARRAY['administrador'], ARRAY['administrador', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('monitoring_items', ARRAY['administrador'], ARRAY['administrador', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('monitoring_scores', ARRAY['administrador'], ARRAY['administrador', 'qualidade', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('onboarding_checklist_items', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('onboarding_supervisor_feedbacks', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('onboarding_team_forms', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('performance_metrics', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('performance_scores', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('period_goals', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('pipeline_results', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('quality_audits', ARRAY['administrador'], ARRAY['administrador', 'qualidade'], ARRAY['administrador']);
SELECT recreate_table_policies('recognition_wall', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('recognitions', ARRAY['administrador'], ARRAY['administrador', 'supervisor'], ARRAY['administrador']);
SELECT recreate_table_policies('training_participations', ARRAY['administrador'], ARRAY['administrador', 'qualidade', 'supervisor'], ARRAY['administrador']);

-- Limpar função helper
DROP FUNCTION IF EXISTS recreate_table_policies(text, text[], text[], text[]);
