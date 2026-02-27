/*
  # Corrigir política de inserção de auditorias para incluir supervisores

  1. Mudanças
    - Remove política de inserção antiga
    - Adiciona nova política permitindo que supervisores também importem do Bitrix

  2. Segurança
    - Supervisores, qualidade e administradores podem criar auditorias
*/

-- Remover política antiga
DROP POLICY IF EXISTS "Auditores e admins podem criar auditorias" ON audits;
DROP POLICY IF EXISTS "Authenticated users can create audits" ON audits;

-- Criar nova política incluindo supervisores
CREATE POLICY "Auditores, supervisores e admins podem criar auditorias"
  ON audits
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador', 'supervisor')
    )
  );
