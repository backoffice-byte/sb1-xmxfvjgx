/*
  # Sistema de Auditoria de Qualidade de Vendas
  
  1. Nova Tabela: sales_quality_audits
    - `id` (uuid, primary key) - ID único da auditoria
    - `deal_win_id` (uuid) - Referência ao negócio vencido
    - `deal_id` (text) - ID do negócio no Bitrix (denormalizado para performance)
    - `consultant_id` (uuid) - Consultor responsável pela venda
    - `quality_status` (text) - Status da qualidade: 'needs_attention', 'approved', 'rejected', 'needs_adjustments'
    - `audit_result` (text) - Resultado da auditoria: 'Aprovado', 'Reprovado', 'Necessita Ajustes'
    - `observations` (text) - Observações da auditoria (obrigatório)
    - `problem_classification` (text) - Classificação do problema (opcional)
    - `auditor_id` (uuid) - ID do auditor
    - `auditor_name` (text) - Nome do auditor
    - `bitrix_deal_link` (text) - Link do negócio no Bitrix24
    - `omnichat_link` (text) - Link da conversa no Omnichat
    - `audit_date` (timestamptz) - Data da auditoria
    - `created_at` (timestamptz) - Data de criação
    - `updated_at` (timestamptz) - Data de atualização
  
  2. Novos Campos em deal_wins:
    - `quality_status` (text) - Status da qualidade
    - `needs_quality_audit` (boolean) - Se precisa auditoria
    - `omnichat_link` (text) - Link do Omnichat
    - `last_audit_date` (timestamptz) - Data da última auditoria
  
  3. Tabela de Histórico: sales_quality_audit_history
    - Registra todas as mudanças de status
  
  4. Segurança
    - RLS habilitado em todas as tabelas
    - Políticas para usuários autenticados
*/

-- Adicionar novos campos à tabela deal_wins
ALTER TABLE deal_wins 
  ADD COLUMN IF NOT EXISTS quality_status text DEFAULT 'needs_attention',
  ADD COLUMN IF NOT EXISTS needs_quality_audit boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS omnichat_link text,
  ADD COLUMN IF NOT EXISTS last_audit_date timestamptz;

-- Criar tabela de auditorias de qualidade
CREATE TABLE IF NOT EXISTS sales_quality_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_win_id uuid REFERENCES deal_wins(id) ON DELETE CASCADE,
  deal_id text NOT NULL,
  consultant_id uuid REFERENCES consultants(id) ON DELETE SET NULL,
  quality_status text NOT NULL DEFAULT 'needs_attention',
  audit_result text,
  observations text,
  problem_classification text,
  auditor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  auditor_name text,
  bitrix_deal_link text,
  omnichat_link text,
  audit_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_quality_status CHECK (quality_status IN ('needs_attention', 'approved', 'rejected', 'needs_adjustments')),
  CONSTRAINT valid_audit_result CHECK (audit_result IN ('Aprovado', 'Reprovado', 'Necessita Ajustes'))
);

-- Criar tabela de histórico
CREATE TABLE IF NOT EXISTS sales_quality_audit_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id uuid REFERENCES sales_quality_audits(id) ON DELETE CASCADE,
  deal_win_id uuid REFERENCES deal_wins(id) ON DELETE CASCADE,
  previous_status text,
  new_status text,
  changed_by_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  changed_by_name text,
  change_date timestamptz DEFAULT now(),
  observations text
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_sales_quality_audits_deal_win_id ON sales_quality_audits(deal_win_id);
CREATE INDEX IF NOT EXISTS idx_sales_quality_audits_consultant_id ON sales_quality_audits(consultant_id);
CREATE INDEX IF NOT EXISTS idx_sales_quality_audits_quality_status ON sales_quality_audits(quality_status);
CREATE INDEX IF NOT EXISTS idx_sales_quality_audits_audit_date ON sales_quality_audits(audit_date);
CREATE INDEX IF NOT EXISTS idx_sales_quality_audit_history_audit_id ON sales_quality_audit_history(audit_id);
CREATE INDEX IF NOT EXISTS idx_deal_wins_quality_status ON deal_wins(quality_status);
CREATE INDEX IF NOT EXISTS idx_deal_wins_needs_quality_audit ON deal_wins(needs_quality_audit);

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_sales_quality_audits_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sales_quality_audits_updated_at
  BEFORE UPDATE ON sales_quality_audits
  FOR EACH ROW
  EXECUTE FUNCTION update_sales_quality_audits_updated_at();

-- Trigger para atualizar deal_wins quando auditoria é salva
CREATE OR REPLACE FUNCTION update_deal_wins_quality_status()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE deal_wins
  SET 
    quality_status = NEW.quality_status,
    needs_quality_audit = CASE 
      WHEN NEW.quality_status = 'approved' THEN false
      ELSE true
    END,
    last_audit_date = NEW.audit_date
  WHERE id = NEW.deal_win_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_deal_wins_after_audit
  AFTER INSERT OR UPDATE ON sales_quality_audits
  FOR EACH ROW
  EXECUTE FUNCTION update_deal_wins_quality_status();

-- Trigger para registrar histórico
CREATE OR REPLACE FUNCTION record_audit_history()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.quality_status != NEW.quality_status THEN
    INSERT INTO sales_quality_audit_history (
      audit_id,
      deal_win_id,
      previous_status,
      new_status,
      changed_by_id,
      changed_by_name,
      observations
    ) VALUES (
      NEW.id,
      NEW.deal_win_id,
      OLD.quality_status,
      NEW.quality_status,
      NEW.auditor_id,
      NEW.auditor_name,
      NEW.observations
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER record_audit_history_trigger
  AFTER UPDATE ON sales_quality_audits
  FOR EACH ROW
  EXECUTE FUNCTION record_audit_history();

-- RLS
ALTER TABLE sales_quality_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_quality_audit_history ENABLE ROW LEVEL SECURITY;

-- Políticas para sales_quality_audits
CREATE POLICY "Authenticated users can view all quality audits"
  ON sales_quality_audits
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert quality audits"
  ON sales_quality_audits
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update quality audits"
  ON sales_quality_audits
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete quality audits"
  ON sales_quality_audits
  FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para sales_quality_audit_history
CREATE POLICY "Authenticated users can view audit history"
  ON sales_quality_audit_history
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert audit history"
  ON sales_quality_audit_history
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
