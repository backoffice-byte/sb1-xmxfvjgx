/*
  # Adicionar tipos de feedback e sugestões

  1. Alterações
    - Adicionar coluna `type` na tabela `quality_audits`
      - Tipos: 'feedback', 'advertencia', 'sugestao'
    - Adicionar índice para melhorar performance
    - Atualizar políticas RLS para permitir consultores criarem sugestões
  
  2. Segurança
    - Consultores podem criar apenas sugestões
    - Supervisores e administradores podem criar feedbacks e advertências
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'type'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN type text NOT NULL DEFAULT 'feedback';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS quality_audits_type_idx ON quality_audits(type);

DROP POLICY IF EXISTS "Users can insert audits" ON quality_audits;

CREATE POLICY "Supervisors and admins can insert feedbacks and warnings"
  ON quality_audits FOR INSERT
  TO authenticated
  WITH CHECK (
    type IN ('feedback', 'advertencia') AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador', 'avaliador')
    )
  );

CREATE POLICY "Consultants can insert suggestions"
  ON quality_audits FOR INSERT
  TO authenticated
  WITH CHECK (
    type = 'sugestao' AND
    EXISTS (
      SELECT 1 FROM consultants
      WHERE consultants.profile_id = auth.uid()
      AND consultants.id = consultant_id
    )
  );
