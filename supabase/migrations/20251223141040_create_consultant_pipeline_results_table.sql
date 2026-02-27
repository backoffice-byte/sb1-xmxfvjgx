/*
  # Tabela de Resultados por Consultor e Pipeline
  
  ## Visão Geral
  Armazena os totais de negócios ganhos por consultor em cada pipeline do Bitrix24,
  agregados por período de tempo (357 dias).
  
  ## 1. Nova Tabela
  - `consultant_pipeline_results` - Resultados agregados por consultor e pipeline
    - `id` (uuid, primary key)
    - `consultant_id` (uuid, FK para consultants)
    - `pipeline_id` (uuid, FK para bitrix_pipelines)
    - `pipeline_name` (text)
    - `period_start` (date) - Data inicial do período
    - `period_end` (date) - Data final do período
    - `deals_won` (integer) - Total de negócios ganhos
    - `synced_at` (timestamptz) - Última sincronização
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)
  
  ## 2. Segurança (RLS)
  - Consultores podem ver apenas seus próprios dados
  - Supervisores podem ver dados de sua equipe
  - Administradores e Qualidade têm acesso total
  
  ## 3. Índices
  - Índice composto em (consultant_id, pipeline_id, period_start, period_end) para buscas rápidas
*/

-- Criar tabela de resultados por consultor e pipeline
CREATE TABLE IF NOT EXISTS consultant_pipeline_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  pipeline_id uuid REFERENCES bitrix_pipelines(id) ON DELETE SET NULL,
  pipeline_name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  deals_won integer NOT NULL DEFAULT 0 CHECK (deals_won >= 0),
  synced_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(consultant_id, pipeline_id, period_start, period_end)
);

-- Criar índice para buscas rápidas
CREATE INDEX IF NOT EXISTS idx_consultant_pipeline_results_consultant 
  ON consultant_pipeline_results(consultant_id);

CREATE INDEX IF NOT EXISTS idx_consultant_pipeline_results_pipeline 
  ON consultant_pipeline_results(pipeline_id);

CREATE INDEX IF NOT EXISTS idx_consultant_pipeline_results_period 
  ON consultant_pipeline_results(period_start, period_end);

-- Habilitar RLS
ALTER TABLE consultant_pipeline_results ENABLE ROW LEVEL SECURITY;

-- Política para consultores (ver apenas seus próprios dados)
CREATE POLICY "Consultores podem ver seus próprios resultados"
  ON consultant_pipeline_results
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      JOIN profiles p ON p.id = c.profile_id
      WHERE c.id = consultant_pipeline_results.consultant_id
      AND p.id = auth.uid()
      AND p.role = 'consultor'
    )
  );

-- Política para supervisores (ver dados de sua equipe)
CREATE POLICY "Supervisores podem ver resultados de sua equipe"
  ON consultant_pipeline_results
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      JOIN profiles supervisor ON supervisor.id = c.supervisor_id
      WHERE c.id = consultant_pipeline_results.consultant_id
      AND supervisor.id = auth.uid()
      AND supervisor.role = 'supervisor'
    )
  );

-- Política para administradores e qualidade (acesso total)
CREATE POLICY "Administradores e Qualidade têm acesso total aos resultados"
  ON consultant_pipeline_results
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'qualidade')
    )
  );

-- Política para inserção (apenas sistema via service role)
CREATE POLICY "Sistema pode inserir resultados"
  ON consultant_pipeline_results
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Política para atualização (apenas sistema via service role)
CREATE POLICY "Sistema pode atualizar resultados"
  ON consultant_pipeline_results
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Comentários
COMMENT ON TABLE consultant_pipeline_results IS 
'Armazena resultados agregados de negócios ganhos por consultor em cada pipeline do Bitrix24';

COMMENT ON COLUMN consultant_pipeline_results.deals_won IS 
'Total de negócios ganhos pelo consultor neste pipeline durante o período';

COMMENT ON COLUMN consultant_pipeline_results.period_start IS 
'Data inicial do período de agregação (ex: 2024-05-01 para 357 dias)';

COMMENT ON COLUMN consultant_pipeline_results.period_end IS 
'Data final do período de agregação (ex: data atual)';
