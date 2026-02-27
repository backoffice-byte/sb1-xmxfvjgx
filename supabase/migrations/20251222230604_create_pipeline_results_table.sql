/*
  # Tabela de Resultados Históricos dos Pipelines

  ## Descrição
  Esta migration cria a tabela `pipeline_results` para armazenar os resultados históricos
  de ganhos (negócios ganhos) por pipeline do Bitrix em períodos específicos.

  ## Novas Tabelas
  - `pipeline_results`
    - `id` (uuid, primary key) - Identificador único do registro
    - `pipeline_id` (uuid, foreign key) - Referência ao pipeline na tabela `bitrix_pipelines`
    - `pipeline_name` (text) - Nome do pipeline (desnormalizado para performance)
    - `period_start` (date) - Data de início do período
    - `period_end` (date) - Data de fim do período
    - `deals_won` (integer) - Quantidade de negócios ganhos no período
    - `synced_at` (timestamptz) - Data e hora da última sincronização
    - `created_at` (timestamptz) - Data de criação do registro
    - `updated_at` (timestamptz) - Data de atualização do registro

  ## Segurança
  - Habilita RLS na tabela
  - Política de SELECT para usuários autenticados
  - Política de INSERT para administradores e supervisores
  - Política de UPDATE para administradores e supervisores
  - Política de DELETE para administradores

  ## Índices
  - Índice único em (pipeline_id, period_start, period_end) para evitar duplicatas
  - Índice em period_start e period_end para queries de range de datas
*/

-- Criar tabela pipeline_results
CREATE TABLE IF NOT EXISTS pipeline_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id uuid REFERENCES bitrix_pipelines(id) ON DELETE CASCADE,
  pipeline_name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  deals_won integer NOT NULL DEFAULT 0 CHECK (deals_won >= 0),
  synced_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índice único para evitar duplicatas
CREATE UNIQUE INDEX IF NOT EXISTS pipeline_results_unique_period 
  ON pipeline_results(pipeline_id, period_start, period_end);

-- Criar índices para melhorar performance de queries
CREATE INDEX IF NOT EXISTS pipeline_results_period_start_idx 
  ON pipeline_results(period_start);
  
CREATE INDEX IF NOT EXISTS pipeline_results_period_end_idx 
  ON pipeline_results(period_end);

-- Habilitar RLS
ALTER TABLE pipeline_results ENABLE ROW LEVEL SECURITY;

-- Política de SELECT: usuários autenticados podem ver
CREATE POLICY "Authenticated users can view pipeline results"
  ON pipeline_results
  FOR SELECT
  TO authenticated
  USING (true);

-- Política de INSERT: administradores e supervisores podem inserir
CREATE POLICY "Admins and supervisors can insert pipeline results"
  ON pipeline_results
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

-- Política de UPDATE: administradores e supervisores podem atualizar
CREATE POLICY "Admins and supervisors can update pipeline results"
  ON pipeline_results
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

-- Política de DELETE: apenas administradores podem deletar
CREATE POLICY "Admins can delete pipeline results"
  ON pipeline_results
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );