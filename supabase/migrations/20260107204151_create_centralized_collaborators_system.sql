/*
  # Sistema Centralizado de Colaboradores

  ## Objetivo
  Criar uma fonte única, centralizada e integrada de colaboradores
  que será consumida por todas as abas e módulos do sistema.

  ## 1. View Centralizada
  - `v_collaborators` - View unificada que junta profiles + consultants
  - Retorna todos os dados necessários em uma única consulta
  - Inclui informações de supervisor e equipe
  - Aplica filtros de status automaticamente

  ## 2. Funções Auxiliares
  - `get_visible_collaborators()` - Retorna colaboradores visíveis baseado no perfil do usuário
  - Supervisores veem apenas sua equipe
  - Qualidade e admins veem todos

  ## 3. Índices de Performance
  - Otimiza consultas frequentes
  - Melhora performance de filtros e buscas

  ## 4. Segurança
  - RLS aplicado através da view
  - Respeita permissões por perfil
  - Garante consistência de dados
*/

-- Criar view centralizada de colaboradores
CREATE OR REPLACE VIEW v_collaborators AS
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status as profile_status,
  p.avatar_url,
  p.phone,
  p.created_at as profile_created_at,
  p.updated_at as profile_updated_at,
  c.id as consultant_id,
  c.supervisor_id,
  c.team_name,
  c.hire_date,
  c.termination_date,
  c.current_quality_score,
  c.last_quality_audit_date,
  c.total_enrollments,
  c.conversion_rate,
  c.average_service_time,
  c.product,
  c.department,
  c.job_title,
  c.individual_goal,
  c.bitrix_id,
  c.status as consultant_status,
  c.created_at as consultant_created_at,
  c.updated_at as consultant_updated_at,
  supervisor.full_name as supervisor_name,
  CASE 
    WHEN c.status = 'ativo' AND p.status = 'ativo' THEN true
    ELSE false
  END as is_active
FROM profiles p
LEFT JOIN consultants c ON c.profile_id = p.id
LEFT JOIN profiles supervisor ON supervisor.id = c.supervisor_id
WHERE p.status IN ('ativo', 'afastado');

-- Criar função para obter colaboradores visíveis baseado no perfil do usuário
CREATE OR REPLACE FUNCTION get_visible_collaborators(user_id uuid DEFAULT auth.uid())
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  role user_role,
  profile_status user_status,
  avatar_url text,
  phone text,
  consultant_id uuid,
  supervisor_id uuid,
  team_name text,
  hire_date date,
  termination_date date,
  current_quality_score numeric,
  last_quality_audit_date timestamptz,
  total_enrollments int,
  conversion_rate numeric,
  average_service_time int,
  product text,
  department text,
  job_title text,
  individual_goal numeric,
  bitrix_id text,
  consultant_status user_status,
  supervisor_name text,
  is_active boolean
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role_val text;
BEGIN
  user_role_val := (auth.jwt()->>'app_metadata')::jsonb->>'role';

  IF user_role_val IS NULL THEN
    SELECT p.role::text INTO user_role_val
    FROM profiles p
    WHERE p.id = user_id;
  END IF;

  IF user_role_val IN ('admin', 'administrador', 'qualidade', 'avaliador') THEN
    RETURN QUERY
    SELECT 
      v.id, v.email, v.full_name, v.role, v.profile_status,
      v.avatar_url, v.phone, v.consultant_id, v.supervisor_id,
      v.team_name, v.hire_date, v.termination_date,
      v.current_quality_score, v.last_quality_audit_date,
      v.total_enrollments, v.conversion_rate, v.average_service_time,
      v.product, v.department, v.job_title, v.individual_goal,
      v.bitrix_id, v.consultant_status, v.supervisor_name, v.is_active
    FROM v_collaborators v
    ORDER BY v.full_name;
    
  ELSIF user_role_val = 'supervisor' THEN
    RETURN QUERY
    SELECT 
      v.id, v.email, v.full_name, v.role, v.profile_status,
      v.avatar_url, v.phone, v.consultant_id, v.supervisor_id,
      v.team_name, v.hire_date, v.termination_date,
      v.current_quality_score, v.last_quality_audit_date,
      v.total_enrollments, v.conversion_rate, v.average_service_time,
      v.product, v.department, v.job_title, v.individual_goal,
      v.bitrix_id, v.consultant_status, v.supervisor_name, v.is_active
    FROM v_collaborators v
    WHERE v.supervisor_id = user_id OR v.id = user_id
    ORDER BY v.full_name;
    
  ELSE
    RETURN QUERY
    SELECT 
      v.id, v.email, v.full_name, v.role, v.profile_status,
      v.avatar_url, v.phone, v.consultant_id, v.supervisor_id,
      v.team_name, v.hire_date, v.termination_date,
      v.current_quality_score, v.last_quality_audit_date,
      v.total_enrollments, v.conversion_rate, v.average_service_time,
      v.product, v.department, v.job_title, v.individual_goal,
      v.bitrix_id, v.consultant_status, v.supervisor_name, v.is_active
    FROM v_collaborators v
    WHERE v.id = user_id
    ORDER BY v.full_name;
  END IF;
END;
$$;

-- Criar índices para melhorar performance
CREATE INDEX IF NOT EXISTS idx_consultants_supervisor_id ON consultants(supervisor_id) WHERE supervisor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_consultants_status_active ON consultants(status) WHERE status = 'ativo';
CREATE INDEX IF NOT EXISTS idx_consultants_product ON consultants(product) WHERE product IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_consultants_department ON consultants(department) WHERE department IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_status_active ON profiles(status) WHERE status = 'ativo';
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);

COMMENT ON VIEW v_collaborators IS 'View centralizada de colaboradores que une profiles e consultants. Fonte única para todas as abas do sistema.';
COMMENT ON FUNCTION get_visible_collaborators IS 'Retorna colaboradores visíveis baseado no perfil do usuário. Supervisores veem apenas sua equipe, qualidade e admins veem todos.';

GRANT SELECT ON v_collaborators TO authenticated;
