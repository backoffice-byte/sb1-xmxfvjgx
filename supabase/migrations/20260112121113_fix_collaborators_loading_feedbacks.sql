/*
  # Corrigir Carregamento de Colaboradores no Feedbacks
  
  1. Alterações
    - Melhorar função get_visible_collaborators para lidar com casos sem autenticação
    - Adicionar tratamento de erros robusto
    - Garantir permissões corretas
  
  2. Segurança
    - Mantém RLS aplicado
    - Respeita hierarquia de permissões
*/

-- Recriar a função com melhor tratamento de erros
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
  -- Se user_id for NULL, retornar vazio
  IF user_id IS NULL THEN
    RETURN;
  END IF;

  -- Tentar obter role do JWT primeiro
  BEGIN
    user_role_val := (auth.jwt()->>'app_metadata')::jsonb->>'role';
  EXCEPTION WHEN OTHERS THEN
    user_role_val := NULL;
  END;

  -- Se não conseguir do JWT, buscar da tabela
  IF user_role_val IS NULL THEN
    SELECT p.role::text INTO user_role_val
    FROM profiles p
    WHERE p.id = user_id;
  END IF;

  -- Se ainda não conseguir, retornar vazio
  IF user_role_val IS NULL THEN
    RETURN;
  END IF;

  -- Administrador, qualidade e avaliador veem todos
  IF user_role_val IN ('administrador', 'qualidade', 'avaliador') THEN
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
    
  -- Supervisor vê sua equipe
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
    
  -- Consultor vê apenas a si mesmo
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

-- Garantir permissões
GRANT EXECUTE ON FUNCTION get_visible_collaborators TO authenticated;
GRANT SELECT ON v_collaborators TO authenticated;

-- Comentário atualizado
COMMENT ON FUNCTION get_visible_collaborators IS 
'Retorna colaboradores visíveis baseado no perfil do usuário logado.
- Administrador/Qualidade/Avaliador: vê todos
- Supervisor: vê sua equipe + ele mesmo
- Consultor: vê apenas ele mesmo
Usa auth.uid() por padrão ou aceita uuid como parâmetro para testes.';
