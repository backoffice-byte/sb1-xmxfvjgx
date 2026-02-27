/*
  # Tabela de Tratativas de Inconsistências

  ## Objetivo
  Armazenar as tratativas (justificativas ou reprovações) de auditorias
  marcadas como inconsistência, permitindo rastreabilidade completa.

  ## Estrutura
  1. Nova Tabela
    - `inconsistency_treatments` - Registra todas as tratativas de inconsistências
      - `id` (uuid, PK)
      - `audit_id` (uuid, FK para audits)
      - `bitrix_deal_id` (text)
      - `bitrix_deal_link` (text)
      - `omnichat_link` (text)
      - `student_name` (text)
      - `consultant_name` (text)
      - `course` (text)
      - `audit_date` (timestamptz)
      - `inconsistency_reason` (text)
      - `decision_type` (text) - 'justify' ou 'not_approve'
      - `justification_text` (text)
      - `treated_by_id` (uuid, FK para profiles)
      - `treated_by_name` (text)
      - `treated_at` (timestamptz)
      - `bitrix_moved_successfully` (boolean)
      - `bitrix_error_message` (text)

  ## Segurança
  - RLS habilitado
  - Políticas para admin e qualidade verem todos
  - Supervisores veem apenas de sua equipe
  - Todos podem inserir
*/

CREATE TABLE IF NOT EXISTS inconsistency_treatments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id uuid REFERENCES audits(id) ON DELETE CASCADE NOT NULL,
  bitrix_deal_id text,
  bitrix_deal_link text,
  omnichat_link text,
  student_name text NOT NULL,
  consultant_name text NOT NULL,
  course text,
  audit_date timestamptz,
  inconsistency_reason text NOT NULL,
  decision_type text NOT NULL CHECK (decision_type IN ('justify', 'not_approve')),
  justification_text text,
  treated_by_id uuid REFERENCES profiles(id) NOT NULL,
  treated_by_name text NOT NULL,
  treated_at timestamptz DEFAULT now() NOT NULL,
  bitrix_moved_successfully boolean DEFAULT false,
  bitrix_error_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT justification_required_when_justify CHECK (
    decision_type != 'justify' OR justification_text IS NOT NULL
  )
);

CREATE INDEX IF NOT EXISTS idx_treatments_audit_id ON inconsistency_treatments(audit_id);
CREATE INDEX IF NOT EXISTS idx_treatments_bitrix_deal_id ON inconsistency_treatments(bitrix_deal_id) WHERE bitrix_deal_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_treatments_treated_by ON inconsistency_treatments(treated_by_id);
CREATE INDEX IF NOT EXISTS idx_treatments_decision_type ON inconsistency_treatments(decision_type);
CREATE INDEX IF NOT EXISTS idx_treatments_treated_at ON inconsistency_treatments(treated_at DESC);

ALTER TABLE inconsistency_treatments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin e qualidade podem ver todas as tratativas"
  ON inconsistency_treatments FOR SELECT
  TO authenticated
  USING (
    (SELECT (auth.jwt()->>'app_metadata')::jsonb->>'role') IN ('admin', 'administrador', 'qualidade', 'avaliador')
  );

CREATE POLICY "Supervisores podem ver tratativas de sua equipe"
  ON inconsistency_treatments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.profile_id IN (
        SELECT id FROM profiles WHERE full_name = inconsistency_treatments.consultant_name
      )
      AND c.supervisor_id = auth.uid()
    )
  );

CREATE POLICY "Usuários autenticados podem criar tratativas"
  ON inconsistency_treatments FOR INSERT
  TO authenticated
  WITH CHECK (treated_by_id = auth.uid());

CREATE POLICY "Admin pode atualizar tratativas"
  ON inconsistency_treatments FOR UPDATE
  TO authenticated
  USING (
    (SELECT (auth.jwt()->>'app_metadata')::jsonb->>'role') IN ('admin', 'administrador')
  )
  WITH CHECK (
    (SELECT (auth.jwt()->>'app_metadata')::jsonb->>'role') IN ('admin', 'administrador')
  );

CREATE OR REPLACE FUNCTION update_inconsistency_treatment_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_inconsistency_treatment_timestamp
  BEFORE UPDATE ON inconsistency_treatments
  FOR EACH ROW
  EXECUTE FUNCTION update_inconsistency_treatment_timestamp();

COMMENT ON TABLE inconsistency_treatments IS 'Armazena todas as tratativas (justificativas ou reprovações) de auditorias marcadas como inconsistência';
COMMENT ON COLUMN inconsistency_treatments.decision_type IS 'Tipo de decisão: justify (justificar e aprovar) ou not_approve (não aprovar)';
COMMENT ON COLUMN inconsistency_treatments.bitrix_moved_successfully IS 'Indica se o negócio foi movido com sucesso no Bitrix após justificativa';
