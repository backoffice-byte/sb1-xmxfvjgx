/*
  # Sistema de Monitoria HAG - Estrutura Correta

  1. Novas Tabelas
    - `monitoring_forms`: Formulários por instituição/produto
    - `monitoring_categories`: Categorias de avaliação (Comunicação, Processos, Condução, Encerramento)
    - `monitoring_items`: Itens de avaliação (Não Críticas e Críticas)
    - `monitoring_evaluations`: Avaliações realizadas
    - `monitoring_scores`: Pontuações individuais por item

  2. Estrutura
    - Falhas Não Críticas: itens com pontuação (total 100 pontos)
    - Falhas Críticas: itens eliminatórios (peso 0)
    - Pontuação pode ser Integral ou Parcial (com faixas)

  3. Segurança
    - RLS habilitado em todas as tabelas
    - Políticas apropriadas por perfil
*/

-- Tabela de formulários
CREATE TABLE IF NOT EXISTS monitoring_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  institution text NOT NULL,
  form_name text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Tabela de categorias
CREATE TABLE IF NOT EXISTS monitoring_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid REFERENCES monitoring_forms(id) ON DELETE CASCADE,
  category_name text NOT NULL,
  section text NOT NULL CHECK (section IN ('nao_critica', 'critica')),
  display_order integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Tabela de itens de avaliação
CREATE TABLE IF NOT EXISTS monitoring_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES monitoring_categories(id) ON DELETE CASCADE,
  item_name text NOT NULL,
  description text NOT NULL,
  weight numeric NOT NULL,
  scoring_type text NOT NULL CHECK (scoring_type IN ('integral', 'parcial')),
  partial_options jsonb,
  display_order integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Tabela de avaliações
CREATE TABLE IF NOT EXISTS monitoring_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid REFERENCES monitoring_forms(id) ON DELETE CASCADE,
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE,
  evaluator_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  evaluation_date timestamptz NOT NULL,
  total_score numeric NOT NULL DEFAULT 0,
  max_possible_score numeric NOT NULL DEFAULT 100,
  final_percentage numeric NOT NULL DEFAULT 0,
  has_critical_failure boolean DEFAULT false,
  critical_failure_items text[],
  status text DEFAULT 'concluida' CHECK (status IN ('concluida', 'em_andamento', 'cancelada')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Tabela de pontuações individuais
CREATE TABLE IF NOT EXISTS monitoring_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id uuid REFERENCES monitoring_evaluations(id) ON DELETE CASCADE,
  item_id uuid REFERENCES monitoring_items(id) ON DELETE CASCADE,
  score_given numeric NOT NULL,
  max_score numeric NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE monitoring_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_scores ENABLE ROW LEVEL SECURITY;

-- Políticas de leitura (todos autenticados)
CREATE POLICY "monitoring_forms_select" ON monitoring_forms FOR SELECT TO authenticated USING (true);
CREATE POLICY "monitoring_categories_select" ON monitoring_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "monitoring_items_select" ON monitoring_items FOR SELECT TO authenticated USING (true);

-- Políticas de escrita para formulários e itens (apenas qualidade e admin)
CREATE POLICY "monitoring_forms_insert" ON monitoring_forms FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')));

CREATE POLICY "monitoring_forms_update" ON monitoring_forms FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')));

-- Políticas para avaliações
CREATE POLICY "monitoring_evaluations_select" ON monitoring_evaluations FOR SELECT TO authenticated
  USING (
    evaluator_id = auth.uid() OR
    consultant_id IN (SELECT id FROM consultants WHERE profile_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade', 'supervisor'))
  );

CREATE POLICY "monitoring_evaluations_insert" ON monitoring_evaluations FOR INSERT TO authenticated
  WITH CHECK (
    evaluator_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade', 'supervisor'))
  );

CREATE POLICY "monitoring_evaluations_update" ON monitoring_evaluations FOR UPDATE TO authenticated
  USING (
    evaluator_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade'))
  )
  WITH CHECK (
    evaluator_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade'))
  );

-- Políticas para scores
CREATE POLICY "monitoring_scores_select" ON monitoring_scores FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM monitoring_evaluations me
      WHERE me.id = evaluation_id AND (
        me.evaluator_id = auth.uid() OR
        me.consultant_id IN (SELECT id FROM consultants WHERE profile_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade', 'supervisor'))
      )
    )
  );

CREATE POLICY "monitoring_scores_insert" ON monitoring_scores FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM monitoring_evaluations me
      WHERE me.id = evaluation_id AND (
        me.evaluator_id = auth.uid() OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade'))
      )
    )
  );
