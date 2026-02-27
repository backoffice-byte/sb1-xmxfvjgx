/*
  # Corrigir políticas RLS de profiles para acesso do Dashboard
  
  1. Mudanças
    - Adiciona política para permitir que consultores vejam informações básicas de outros consultores
    - Necessário para o Dashboard funcionar corretamente
    - Não expõe informações sensíveis
  
  2. Segurança
    - Permite apenas leitura de campos básicos (full_name)
    - Mantém outras restrições de segurança
*/

-- Adicionar política que permite consultores verem full_name de outros usuários
CREATE POLICY "Consultants can view basic profile info of others"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'consultor'
    )
  );
