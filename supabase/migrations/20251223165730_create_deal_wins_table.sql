/*
  # Tabela de Negócios Ganhos do Bitrix

  1. Nova Tabela
    - `deal_wins`
      - `id` (uuid, primary key)
      - `deal_id` (text) - ID do negócio no Bitrix
      - `title` (text) - Título do negócio
      - `pipeline_id` (uuid) - Referência ao pipeline
      - `category_id` (text) - ID da categoria/pipeline no Bitrix
      - `stage_id` (text) - ID do estágio no Bitrix
      - `date_won` (timestamptz) - Data que ganhou
      - `date_modify` (timestamptz) - Última modificação
      - `assigned_by_id` (text) - ID do responsável no Bitrix
      - `consultant_id` (uuid) - Referência ao consultor
      - `value` (decimal) - Valor do negócio
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Índices
    - Índice único em deal_id para evitar duplicatas
    - Índice em date_won para consultas de período
    - Índice em pipeline_id para agregações
    - Índice em consultant_id para relatórios individuais

  3. Segurança
    - RLS habilitado
    - Políticas para autenticados visualizarem dados
*/

CREATE TABLE IF NOT EXISTS deal_wins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id text UNIQUE NOT NULL,
  title text NOT NULL,
  pipeline_id uuid REFERENCES bitrix_pipelines(id) ON DELETE SET NULL,
  category_id text NOT NULL,
  stage_id text,
  date_won timestamptz NOT NULL,
  date_modify timestamptz NOT NULL,
  assigned_by_id text,
  consultant_id uuid REFERENCES consultants(id) ON DELETE SET NULL,
  value decimal(15,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_deal_wins_date_won ON deal_wins(date_won);
CREATE INDEX IF NOT EXISTS idx_deal_wins_pipeline_id ON deal_wins(pipeline_id);
CREATE INDEX IF NOT EXISTS idx_deal_wins_consultant_id ON deal_wins(consultant_id);
CREATE INDEX IF NOT EXISTS idx_deal_wins_category_id ON deal_wins(category_id);
CREATE INDEX IF NOT EXISTS idx_deal_wins_date_modify ON deal_wins(date_modify);

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_deal_wins_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER deal_wins_updated_at
  BEFORE UPDATE ON deal_wins
  FOR EACH ROW
  EXECUTE FUNCTION update_deal_wins_updated_at();

-- RLS
ALTER TABLE deal_wins ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Authenticated users can view all deal wins"
  ON deal_wins
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert deal wins"
  ON deal_wins
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update deal wins"
  ON deal_wins
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete deal wins"
  ON deal_wins
  FOR DELETE
  TO authenticated
  USING (true);
