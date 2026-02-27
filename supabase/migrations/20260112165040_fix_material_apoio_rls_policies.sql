/*
  # Corrigir políticas RLS do Material de Apoio

  1. Problema
    - As políticas estavam acessando `auth.jwt() ->> 'role'` incorretamente
    - O role está armazenado em `user_metadata` ou `app_metadata`

  2. Solução
    - Atualizar políticas para acessar corretamente o role do JWT
    - Usar `auth.jwt() -> 'user_metadata' ->> 'role'`
*/

-- Remover políticas antigas
DROP POLICY IF EXISTS "Users can view materials based on visibility" ON material_apoio;
DROP POLICY IF EXISTS "Admins can insert materials" ON material_apoio;
DROP POLICY IF EXISTS "Admins can update materials" ON material_apoio;
DROP POLICY IF EXISTS "Admins can delete materials" ON material_apoio;

-- Política de visualização corrigida
CREATE POLICY "Users can view materials based on visibility"
  ON material_apoio FOR SELECT
  TO authenticated
  USING (
    ativo = true AND (
      visibilidade = 'todos' OR
      (visibilidade = 'administradores' AND (
        COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') = 'administrador'
      )) OR
      (visibilidade = 'supervisores' AND (
        COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') IN ('administrador', 'supervisor')
      )) OR
      (visibilidade = 'consultores' AND (
        COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') IN ('administrador', 'supervisor', 'consultor', 'avaliador', 'qualidade')
      ))
    )
  );

-- Política de inserção corrigida
CREATE POLICY "Admins can insert materials"
  ON material_apoio FOR INSERT
  TO authenticated
  WITH CHECK (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') = 'administrador'
  );

-- Política de atualização corrigida
CREATE POLICY "Admins can update materials"
  ON material_apoio FOR UPDATE
  TO authenticated
  USING (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') = 'administrador'
  )
  WITH CHECK (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') = 'administrador'
  );

-- Política de exclusão corrigida
CREATE POLICY "Admins can delete materials"
  ON material_apoio FOR DELETE
  TO authenticated
  USING (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') = 'administrador'
  );
