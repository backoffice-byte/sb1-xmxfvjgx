/*
  # Sistema de Acompanhamento de Performance

  ## Resumo
  Implementa um sistema completo de rastreamento e análise de performance de colaboradores
  com cálculo automático de métricas, classificação por quadrantes e consolidação por períodos.

  ## 1. Novas Tabelas

  ### `performance_periods`
  Períodos configuráveis para acompanhamento (ex: Dezembro, Processo 2026.1)
  - `id` (uuid, primary key)
  - `name` (text) - Nome do período (ex: "Dezembro 2024")
  - `start_date` (date) - Data de início do período
  - `end_date` (date) - Data de fim do período
  - `working_days` (integer) - Total de dias úteis no período
  - `is_active` (boolean) - Se o período está ativo
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `period_goals`
  Metas por período e produto
  - `id` (uuid, primary key)
  - `period_id` (uuid, foreign key -> performance_periods)
  - `product` (text) - Produto/instituição
  - `goal_total` (integer) - Meta total do período
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `daily_production`
  Registros diários de produção por colaborador
  - `id` (uuid, primary key)
  - `consultant_id` (uuid, foreign key -> consultants)
  - `period_id` (uuid, foreign key -> performance_periods)
  - `production_date` (date) - Data do registro
  - `enrollments` (integer) - Matrículas realizadas no dia
  - `notes` (text) - Observações opcionais
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## 2. Funções de Cálculo

  ### `calculate_quadrant(avg_daily numeric)`
  Calcula o quadrante baseado na média diária
  - 1º Quadrante: média >= 4
  - 2º Quadrante: média 3,0 - 3,99
  - 3º Quadrante: média 2,0 - 2,99
  - 4º Quadrante: média < 2

  ### `get_consultant_performance(consultant_uuid, period_uuid)`
  Retorna métricas completas de um colaborador em um período

  ## 3. Views

  ### `consultant_performance_view`
  View consolidada com todas as métricas por colaborador e período

  ## 4. Segurança (RLS)
  - Políticas restritivas por padrão
  - Administradores: acesso total
  - Supervisores: visualização e inserção de dados do seu produto
  - Consultores: visualização apenas dos próprios dados
*/

-- Criar tabela de períodos
CREATE TABLE IF NOT EXISTS performance_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  working_days integer NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT perf_periods_valid_date_range CHECK (end_date >= start_date),
  CONSTRAINT perf_periods_valid_working_days CHECK (working_days >= 0)
);

-- Criar tabela de metas por período e produto
CREATE TABLE IF NOT EXISTS period_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES performance_periods(id) ON DELETE CASCADE,
  product text NOT NULL,
  goal_total integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT period_goals_valid_goal CHECK (goal_total >= 0),
  CONSTRAINT period_goals_unique_period_product UNIQUE (period_id, product)
);

-- Criar tabela de produção diária
CREATE TABLE IF NOT EXISTS daily_production (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
  period_id uuid NOT NULL REFERENCES performance_periods(id) ON DELETE CASCADE,
  production_date date NOT NULL,
  enrollments integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT daily_prod_valid_enrollments CHECK (enrollments >= 0),
  CONSTRAINT daily_prod_unique_consultant_date UNIQUE (consultant_id, production_date)
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_daily_production_consultant ON daily_production(consultant_id);
CREATE INDEX IF NOT EXISTS idx_daily_production_period ON daily_production(period_id);
CREATE INDEX IF NOT EXISTS idx_daily_production_date ON daily_production(production_date);
CREATE INDEX IF NOT EXISTS idx_period_goals_period ON period_goals(period_id);
CREATE INDEX IF NOT EXISTS idx_period_goals_product ON period_goals(product);

-- Função para calcular quadrante baseado na média diária
CREATE OR REPLACE FUNCTION calculate_quadrant(avg_daily numeric)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF avg_daily >= 4 THEN
    RETURN '1º Quadrante';
  ELSIF avg_daily >= 3 THEN
    RETURN '2º Quadrante';
  ELSIF avg_daily >= 2 THEN
    RETURN '3º Quadrante';
  ELSE
    RETURN '4º Quadrante';
  END IF;
END;
$$;

-- Função para obter performance de um consultor em um período
CREATE OR REPLACE FUNCTION get_consultant_performance(
  consultant_uuid uuid,
  period_uuid uuid
)
RETURNS TABLE (
  consultant_id uuid,
  consultant_name text,
  product text,
  period_name text,
  result_to_date integer,
  days_worked integer,
  daily_average numeric,
  period_projection numeric,
  quadrant text
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id AS consultant_id,
    p.full_name AS consultant_name,
    c.product,
    pp.name AS period_name,
    COALESCE(SUM(dp.enrollments), 0)::integer AS result_to_date,
    COUNT(DISTINCT dp.production_date)::integer AS days_worked,
    CASE 
      WHEN COUNT(DISTINCT dp.production_date) > 0 
      THEN ROUND(COALESCE(SUM(dp.enrollments), 0)::numeric / COUNT(DISTINCT dp.production_date), 2)
      ELSE 0
    END AS daily_average,
    CASE 
      WHEN COUNT(DISTINCT dp.production_date) > 0 
      THEN ROUND((COALESCE(SUM(dp.enrollments), 0)::numeric / COUNT(DISTINCT dp.production_date)) * pp.working_days, 2)
      ELSE 0
    END AS period_projection,
    calculate_quadrant(
      CASE 
        WHEN COUNT(DISTINCT dp.production_date) > 0 
        THEN ROUND(COALESCE(SUM(dp.enrollments), 0)::numeric / COUNT(DISTINCT dp.production_date), 2)
        ELSE 0
      END
    ) AS quadrant
  FROM consultants c
  INNER JOIN profiles p ON p.id = c.profile_id
  CROSS JOIN performance_periods pp
  LEFT JOIN daily_production dp ON dp.consultant_id = c.id 
    AND dp.period_id = pp.id
    AND dp.production_date BETWEEN pp.start_date AND LEAST(pp.end_date, CURRENT_DATE)
  WHERE c.id = consultant_uuid
    AND pp.id = period_uuid
    AND c.status = 'ativo'
  GROUP BY c.id, p.full_name, c.product, pp.id, pp.name, pp.working_days;
END;
$$;

-- Criar view consolidada de performance
CREATE OR REPLACE VIEW consultant_performance_view AS
SELECT
  c.id AS consultant_id,
  p.full_name AS consultant_name,
  c.product,
  pp.id AS period_id,
  pp.name AS period_name,
  pp.start_date,
  pp.end_date,
  pp.working_days,
  COALESCE(SUM(dp.enrollments), 0)::integer AS result_to_date,
  COUNT(DISTINCT dp.production_date)::integer AS days_worked,
  CASE 
    WHEN COUNT(DISTINCT dp.production_date) > 0 
    THEN ROUND(COALESCE(SUM(dp.enrollments), 0)::numeric / COUNT(DISTINCT dp.production_date), 2)
    ELSE 0
  END AS daily_average,
  CASE 
    WHEN COUNT(DISTINCT dp.production_date) > 0 
    THEN ROUND((COALESCE(SUM(dp.enrollments), 0)::numeric / COUNT(DISTINCT dp.production_date)) * pp.working_days, 2)
    ELSE 0
  END AS period_projection,
  calculate_quadrant(
    CASE 
      WHEN COUNT(DISTINCT dp.production_date) > 0 
      THEN ROUND(COALESCE(SUM(dp.enrollments), 0)::numeric / COUNT(DISTINCT dp.production_date), 2)
      ELSE 0
    END
  ) AS quadrant,
  pg.goal_total
FROM consultants c
INNER JOIN profiles p ON p.id = c.profile_id
CROSS JOIN performance_periods pp
LEFT JOIN daily_production dp ON dp.consultant_id = c.id 
  AND dp.period_id = pp.id
  AND dp.production_date BETWEEN pp.start_date AND LEAST(pp.end_date, CURRENT_DATE)
LEFT JOIN period_goals pg ON pg.period_id = pp.id AND pg.product = c.product
WHERE c.status = 'ativo'
  AND pp.is_active = true
GROUP BY c.id, p.full_name, c.product, pp.id, pp.name, pp.start_date, pp.end_date, pp.working_days, pg.goal_total;

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_performance_periods_updated_at'
  ) THEN
    CREATE TRIGGER update_performance_periods_updated_at
      BEFORE UPDATE ON performance_periods
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_period_goals_updated_at'
  ) THEN
    CREATE TRIGGER update_period_goals_updated_at
      BEFORE UPDATE ON period_goals
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_daily_production_updated_at'
  ) THEN
    CREATE TRIGGER update_daily_production_updated_at
      BEFORE UPDATE ON daily_production
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Habilitar RLS
ALTER TABLE performance_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE period_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_production ENABLE ROW LEVEL SECURITY;

-- Políticas para performance_periods
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'performance_periods' AND policyname = 'Admins can manage periods'
  ) THEN
    CREATE POLICY "Admins can manage periods"
      ON performance_periods FOR ALL
      TO authenticated
      USING (get_my_role() = 'administrador')
      WITH CHECK (get_my_role() = 'administrador');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'performance_periods' AND policyname = 'Supervisors and consultants can view periods'
  ) THEN
    CREATE POLICY "Supervisors and consultants can view periods"
      ON performance_periods FOR SELECT
      TO authenticated
      USING (get_my_role() IN ('supervisor', 'consultor', 'qualidade'));
  END IF;
END $$;

-- Políticas para period_goals
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'period_goals' AND policyname = 'Admins can manage goals'
  ) THEN
    CREATE POLICY "Admins can manage goals"
      ON period_goals FOR ALL
      TO authenticated
      USING (get_my_role() = 'administrador')
      WITH CHECK (get_my_role() = 'administrador');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'period_goals' AND policyname = 'Supervisors can view goals for their product'
  ) THEN
    CREATE POLICY "Supervisors can view goals for their product"
      ON period_goals FOR SELECT
      TO authenticated
      USING (
        get_my_role() = 'supervisor' 
        AND product = (SELECT product FROM consultants WHERE id = auth.uid())
        OR get_my_role() = 'qualidade'
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'period_goals' AND policyname = 'Consultants can view goals for their product'
  ) THEN
    CREATE POLICY "Consultants can view goals for their product"
      ON period_goals FOR SELECT
      TO authenticated
      USING (
        get_my_role() = 'consultor' 
        AND product = (SELECT product FROM consultants WHERE id = auth.uid())
      );
  END IF;
END $$;

-- Políticas para daily_production
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'daily_production' AND policyname = 'Admins can manage all production'
  ) THEN
    CREATE POLICY "Admins can manage all production"
      ON daily_production FOR ALL
      TO authenticated
      USING (get_my_role() = 'administrador')
      WITH CHECK (get_my_role() = 'administrador');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'daily_production' AND policyname = 'Supervisors can manage production for their product'
  ) THEN
    CREATE POLICY "Supervisors can manage production for their product"
      ON daily_production FOR ALL
      TO authenticated
      USING (
        get_my_role() = 'supervisor' 
        AND EXISTS (
          SELECT 1 FROM consultants 
          WHERE consultants.id = daily_production.consultant_id 
          AND consultants.product = (SELECT product FROM consultants WHERE id = auth.uid())
        )
      )
      WITH CHECK (
        get_my_role() = 'supervisor' 
        AND EXISTS (
          SELECT 1 FROM consultants 
          WHERE consultants.id = daily_production.consultant_id 
          AND consultants.product = (SELECT product FROM consultants WHERE id = auth.uid())
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'daily_production' AND policyname = 'Qualidade can view all production'
  ) THEN
    CREATE POLICY "Qualidade can view all production"
      ON daily_production FOR SELECT
      TO authenticated
      USING (get_my_role() = 'qualidade');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'daily_production' AND policyname = 'Consultants can view own production'
  ) THEN
    CREATE POLICY "Consultants can view own production"
      ON daily_production FOR SELECT
      TO authenticated
      USING (
        get_my_role() = 'consultor' 
        AND consultant_id = auth.uid()
      );
  END IF;
END $$;
