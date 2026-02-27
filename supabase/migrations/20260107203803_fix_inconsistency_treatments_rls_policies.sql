/*
  # Corrigir políticas RLS da tabela inconsistency_treatments

  1. Mudanças
    - Remove a restrição de role para criação de tratativas
    - Permite que qualquer usuário autenticado crie tratativas
    - Mantém auditoria através dos campos treated_by_id e treated_by_name

  2. Segurança
    - Usuários autenticados podem criar tratativas
    - Usuários podem visualizar todas as tratativas
    - Usuários podem atualizar apenas suas próprias tratativas ou admins
*/

-- Remover política antiga de INSERT
DROP POLICY IF EXISTS "Authenticated users can create inconsistency treatments" ON inconsistency_treatments;

-- Criar nova política de INSERT mais permissiva
CREATE POLICY "Authenticated users can create inconsistency treatments"
  ON inconsistency_treatments FOR INSERT
  TO authenticated
  WITH CHECK (true);
