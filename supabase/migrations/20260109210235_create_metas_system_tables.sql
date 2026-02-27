/*
  # Sistema Completo de Metas

  1. Novas Tabelas
    - `holidays`: Feriados que não contam como dias úteis
    - `plantoes`: Sábados com plantão que contam como dias úteis
    - `meta_mensal_historico`: Histórico de fechamentos mensais

  2. Alterações
    - Adicionar campo `active` às tabelas de feriados e plantões
    - Adicionar campos para cálculo automático de ritmo esperado

  3. Segurança
    - RLS habilitado em todas as tabelas
    - Apenas usuários autenticados podem acessar
    - Apenas administradores e qualidade podem inserir/atualizar/deletar
*/

-- Tabela de Feriados
CREATE TABLE IF NOT EXISTS holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  name text NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id)
);

-- Tabela de Plantões (Sábados que contam como dias úteis)
CREATE TABLE IF NOT EXISTS plantoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL,
  description text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id)
);

-- Tabela de Histórico Mensal (Snapshot de fechamentos)
CREATE TABLE IF NOT EXISTS meta_mensal_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mes_ano text NOT NULL, -- formato: 'YYYY-MM'
  pipeline_id text NOT NULL,
  pipeline_nome text NOT NULL,
  meta_mensal integer NOT NULL,
  total_dias_uteis integer NOT NULL,
  quantidade_feriados integer DEFAULT 0,
  quantidade_plantoes integer DEFAULT 0,
  total_dias_trabalhados integer NOT NULL,
  ritmo_esperado_final integer NOT NULL,
  resultado_realizado_final integer NOT NULL,
  data_fechamento timestamptz DEFAULT now(),
  fechado_por text,
  snapshot_consultores jsonb,
  status text DEFAULT 'fechado',
  created_at timestamptz DEFAULT now()
);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);
CREATE INDEX IF NOT EXISTS idx_plantoes_date ON plantoes(date);
CREATE INDEX IF NOT EXISTS idx_historico_mes_ano ON meta_mensal_historico(mes_ano);
CREATE INDEX IF NOT EXISTS idx_historico_pipeline ON meta_mensal_historico(pipeline_id);

-- RLS Policies para holidays
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver feriados"
  ON holidays FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Administradores e qualidade podem inserir feriados"
  ON holidays FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );

CREATE POLICY "Administradores e qualidade podem atualizar feriados"
  ON holidays FOR UPDATE
  TO authenticated
  USING (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );

CREATE POLICY "Administradores e qualidade podem deletar feriados"
  ON holidays FOR DELETE
  TO authenticated
  USING (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );

-- RLS Policies para plantoes
ALTER TABLE plantoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver plantões"
  ON plantoes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Administradores e qualidade podem inserir plantões"
  ON plantoes FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );

CREATE POLICY "Administradores e qualidade podem atualizar plantões"
  ON plantoes FOR UPDATE
  TO authenticated
  USING (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );

CREATE POLICY "Administradores e qualidade podem deletar plantões"
  ON plantoes FOR DELETE
  TO authenticated
  USING (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );

-- RLS Policies para meta_mensal_historico
ALTER TABLE meta_mensal_historico ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários autenticados podem ver histórico"
  ON meta_mensal_historico FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Administradores e qualidade podem inserir histórico"
  ON meta_mensal_historico FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT ((auth.jwt()->>'app_metadata')::jsonb->>'role')::text) IN ('administrador', 'qualidade')
  );