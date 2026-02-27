/*
  # Corrigir recursão infinita nas políticas de profiles
  
  1. Mudanças
    - Remove política que causa recursão infinita
    - Simplifica políticas de profiles para permitir acesso necessário
  
  2. Segurança
    - Mantém segurança adequada
    - Remove dependências circulares
*/

-- Remover política problemática que causa recursão
DROP POLICY IF EXISTS "Consultants can view basic profile info of others" ON profiles;

-- Permitir que todos usuários autenticados vejam profiles básicos (necessário para dashboard)
CREATE POLICY "All authenticated users can view profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (true);
