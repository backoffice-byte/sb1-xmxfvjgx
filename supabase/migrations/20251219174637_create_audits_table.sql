/*
  # Criar tabela de auditorias

  1. Nova Tabela
    - `audits`
      - `id` (uuid, primary key)
      - `consultant_name` (text) - Nome do consultor
      - `sale_date` (date) - Data da venda
      - `sale_value` (decimal) - Valor da venda
      - `status` (text) - Status: ok, inconsistencia, erro_qualidade, erro_sistema
      - `inconsistency_type` (text) - Tipo de inconsistência
      - `quality_score` (integer) - Nota de qualidade (0-100)
      - `conversation_error` (boolean) - Erro de conversa
      - `system_error` (boolean) - Erro de sistema
      - `observations` (text) - Observações
      - `audited_by` (uuid) - Quem auditou
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Segurança
    - Enable RLS
    - Políticas para autenticados
*/

CREATE TABLE IF NOT EXISTS audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_name text NOT NULL,
  sale_date date NOT NULL,
  sale_value decimal(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ok',
  inconsistency_type text,
  quality_score integer CHECK (quality_score >= 0 AND quality_score <= 100),
  conversation_error boolean DEFAULT false,
  system_error boolean DEFAULT false,
  observations text,
  audited_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view all audits"
  ON audits FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create audits"
  ON audits FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = audited_by);

CREATE POLICY "Users can update their own audits"
  ON audits FOR UPDATE
  TO authenticated
  USING (auth.uid() = audited_by)
  WITH CHECK (auth.uid() = audited_by);

CREATE POLICY "Users can delete their own audits"
  ON audits FOR DELETE
  TO authenticated
  USING (auth.uid() = audited_by);

CREATE INDEX IF NOT EXISTS audits_sale_date_idx ON audits(sale_date);
CREATE INDEX IF NOT EXISTS audits_status_idx ON audits(status);
CREATE INDEX IF NOT EXISTS audits_audited_by_idx ON audits(audited_by);
