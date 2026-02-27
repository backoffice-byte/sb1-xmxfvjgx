/*
  # Corrigir políticas RLS dos logs de Material de Apoio

  1. Problema
    - As políticas dos logs também precisam acessar corretamente o role do JWT

  2. Solução
    - Atualizar políticas para acessar corretamente o role do JWT
*/

-- Remover políticas antigas
DROP POLICY IF EXISTS "Authenticated users can insert logs" ON material_apoio_logs;
DROP POLICY IF EXISTS "Admins can view logs" ON material_apoio_logs;

-- Todos podem inserir logs (para rastrear visualizações)
CREATE POLICY "Authenticated users can insert logs"
  ON material_apoio_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Apenas admins podem ver logs
CREATE POLICY "Admins can view logs"
  ON material_apoio_logs FOR SELECT
  TO authenticated
  USING (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', auth.jwt() -> 'app_metadata' ->> 'user_role') = 'administrador'
  );
