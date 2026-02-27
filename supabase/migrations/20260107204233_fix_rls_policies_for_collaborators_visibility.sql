/*
  # Ajustar políticas RLS para garantir visibilidade correta de colaboradores

  ## Objetivo
  Garantir que todos os usuários consigam visualizar colaboradores
  de acordo com suas permissões, sem problemas de cache ou escopo.

  ## Mudanças
  1. Ajustar políticas de SELECT em profiles e consultants
  2. Garantir que supervisores vejam toda sua equipe
  3. Garantir que qualidade e admin vejam todos
  4. Garantir que consultores vejam a si mesmos

  ## Segurança
  - Mantém RLS habilitado
  - Respeita hierarquia de permissões
  - Usa JWT para performance
*/

-- Atualizar política de SELECT em profiles para usar JWT
DROP POLICY IF EXISTS "Users can view profiles based on role" ON profiles;
CREATE POLICY "Users can view profiles based on role"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (SELECT (auth.jwt()->>'app_metadata')::jsonb->>'role') IN ('admin', 'administrador', 'qualidade', 'avaliador')
    OR id = auth.uid()
    OR id IN (
      SELECT c.profile_id 
      FROM consultants c 
      WHERE c.supervisor_id = auth.uid()
    )
  );

-- Atualizar política de SELECT em consultants para usar JWT
DROP POLICY IF EXISTS "Users can view consultants based on role" ON consultants;
CREATE POLICY "Users can view consultants based on role"
  ON consultants FOR SELECT
  TO authenticated
  USING (
    (SELECT (auth.jwt()->>'app_metadata')::jsonb->>'role') IN ('admin', 'administrador', 'qualidade', 'avaliador')
    OR profile_id = auth.uid()
    OR supervisor_id = auth.uid()
  );

-- Garantir que a função get_visible_collaborators seja executável
GRANT EXECUTE ON FUNCTION get_visible_collaborators TO authenticated;

-- Criar função auxiliar para verificar se usuário pode ver colaborador
CREATE OR REPLACE FUNCTION can_view_collaborator(
  target_user_id uuid,
  current_user_id uuid DEFAULT auth.uid()
)
RETURNS boolean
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
    WHERE p.id = current_user_id;
  END IF;

  IF user_role_val IN ('admin', 'administrador', 'qualidade', 'avaliador') THEN
    RETURN true;
  END IF;

  IF current_user_id = target_user_id THEN
    RETURN true;
  END IF;

  IF EXISTS (
    SELECT 1 FROM consultants c
    WHERE c.profile_id = target_user_id
    AND c.supervisor_id = current_user_id
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

GRANT EXECUTE ON FUNCTION can_view_collaborator TO authenticated;

COMMENT ON FUNCTION can_view_collaborator IS 'Verifica se o usuário atual pode visualizar um colaborador específico baseado nas regras de permissão.';
