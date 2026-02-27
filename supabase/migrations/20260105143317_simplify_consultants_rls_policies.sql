/*
  # Simplificar políticas RLS de consultores
  
  1. Mudanças
    - Remove políticas existentes de SELECT
    - Cria uma política simples que permite leitura para todos usuários autenticados
    - Evita recursão e melhora performance
  
  2. Segurança
    - Todos usuários autenticados podem ler consultores
    - Operações de escrita permanecem restritas
*/

-- Remover políticas antigas de SELECT
DROP POLICY IF EXISTS "Consultants can view own data" ON consultants;
DROP POLICY IF EXISTS "Supervisors can view team consultants" ON consultants;

-- Criar política simples que permite leitura para todos autenticados
CREATE POLICY "Authenticated users can read consultants"
  ON consultants
  FOR SELECT
  TO authenticated
  USING (true);
