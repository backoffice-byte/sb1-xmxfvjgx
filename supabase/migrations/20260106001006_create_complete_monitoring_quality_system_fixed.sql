/*
  # Sistema Completo de Monitoria de Qualidade HAG - Corrigido

  1. Novas Tabelas e Modificações
    - `quality_goals`: Metas de qualidade por período
    - `quality_recognitions`: Reconhecimentos automáticos (Oscar, Melhor Atendimento, etc)
    - `quality_automatic_messages`: Mensagens automáticas baseadas em performance

  2. Estrutura por Instituição/Produto
    - Unicesumar Graduação
    - Unicesumar Continuada
    - Uniasselvi Graduação

  3. Reconhecimentos Automáticos
    - Melhor Atendimento do Ano
    - Voz que Encanta
    - Atendimento Nota 10
    - Evolução & Desenvolvimento
    - Aprendizado em Cena
    - Oscar da HAG

  4. Frases Automáticas por Performance

  5. Segurança
    - RLS habilitado
    - Políticas apropriadas
*/

-- Tabela de metas de qualidade
CREATE TABLE IF NOT EXISTS quality_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  institution text NOT NULL,
  goal_percentage numeric NOT NULL,
  excellent_percentage numeric NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Tabela de reconhecimentos automáticos
CREATE TABLE IF NOT EXISTS quality_recognitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE,
  recognition_type text NOT NULL CHECK (recognition_type IN (
    'melhor_atendimento_ano',
    'voz_que_encanta',
    'atendimento_nota_10',
    'evolucao_desenvolvimento',
    'aprendizado_em_cena',
    'oscar_hag'
  )),
  period text NOT NULL,
  evaluation_id uuid REFERENCES monitoring_evaluations(id) ON DELETE SET NULL,
  average_score numeric NOT NULL,
  total_evaluations integer NOT NULL,
  criteria_met jsonb NOT NULL,
  awarded_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Tabela de mensagens automáticas
CREATE TABLE IF NOT EXISTS quality_automatic_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  performance_level text NOT NULL CHECK (performance_level IN (
    'acima_meta',
    'dentro_meta',
    'abaixo_meta',
    'excelente'
  )),
  message_type text NOT NULL CHECK (message_type IN (
    'feedback_positivo',
    'feedback_melhoria',
    'feedback_atencao',
    'parabenizacao'
  )),
  message_text text NOT NULL,
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Adicionar campos à tabela monitoring_evaluations se não existirem
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'eligible_for_recognition'
  ) THEN
    ALTER TABLE monitoring_evaluations ADD COLUMN eligible_for_recognition boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'automatic_feedback'
  ) THEN
    ALTER TABLE monitoring_evaluations ADD COLUMN automatic_feedback text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'performance_level'
  ) THEN
    ALTER TABLE monitoring_evaluations ADD COLUMN performance_level text CHECK (performance_level IN (
      'acima_meta', 'dentro_meta', 'abaixo_meta', 'excelente'
    ));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'max_possible_score'
  ) THEN
    ALTER TABLE monitoring_evaluations ADD COLUMN max_possible_score numeric NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Adicionar campos aos itens
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_items' AND column_name = 'detailed_criteria'
  ) THEN
    ALTER TABLE monitoring_items ADD COLUMN detailed_criteria text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_items' AND column_name = 'impacts_recognition'
  ) THEN
    ALTER TABLE monitoring_items ADD COLUMN impacts_recognition boolean DEFAULT true;
  END IF;
END $$;

-- Habilitar RLS
ALTER TABLE quality_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_recognitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_automatic_messages ENABLE ROW LEVEL SECURITY;

-- Políticas para quality_goals
DROP POLICY IF EXISTS "quality_goals_select" ON quality_goals;
CREATE POLICY "quality_goals_select" ON quality_goals FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "quality_goals_insert" ON quality_goals;
CREATE POLICY "quality_goals_insert" ON quality_goals FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ));

DROP POLICY IF EXISTS "quality_goals_update" ON quality_goals;
CREATE POLICY "quality_goals_update" ON quality_goals FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ));

-- Políticas para quality_recognitions
DROP POLICY IF EXISTS "quality_recognitions_select" ON quality_recognitions;
CREATE POLICY "quality_recognitions_select" ON quality_recognitions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "quality_recognitions_insert" ON quality_recognitions;
CREATE POLICY "quality_recognitions_insert" ON quality_recognitions FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ));

-- Políticas para quality_automatic_messages
DROP POLICY IF EXISTS "quality_automatic_messages_select" ON quality_automatic_messages;
CREATE POLICY "quality_automatic_messages_select" ON quality_automatic_messages FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "quality_automatic_messages_insert" ON quality_automatic_messages;
CREATE POLICY "quality_automatic_messages_insert" ON quality_automatic_messages FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ));

DROP POLICY IF EXISTS "quality_automatic_messages_update" ON quality_automatic_messages;
CREATE POLICY "quality_automatic_messages_update" ON quality_automatic_messages FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')
  ));

-- Inserir mensagens automáticas padrão
INSERT INTO quality_automatic_messages (performance_level, message_type, message_text, display_order)
VALUES
  ('excelente', 'parabenizacao', 'Parabéns! Excelente aplicação dos critérios de qualidade. Você está no caminho do Oscar da HAG!', 1),
  ('excelente', 'feedback_positivo', 'Atendimento exemplar! Continue sendo referência em qualidade.', 2),
  ('acima_meta', 'feedback_positivo', 'Excelente aplicação dos critérios de qualidade.', 1),
  ('acima_meta', 'feedback_positivo', 'Atendimento dentro do padrão HAG de excelência.', 2),
  ('acima_meta', 'parabenizacao', 'Continue assim! Você está superando as expectativas.', 3),
  ('dentro_meta', 'feedback_melhoria', 'Bom resultado, com oportunidades de melhoria.', 1),
  ('dentro_meta', 'feedback_positivo', 'Você está no caminho certo. Continue se desenvolvendo!', 2),
  ('abaixo_meta', 'feedback_atencao', 'Necessário reforçar os critérios do manual de monitoria.', 1),
  ('abaixo_meta', 'feedback_atencao', 'Atenção aos pontos sinalizados para evolução.', 2),
  ('abaixo_meta', 'feedback_melhoria', 'Vamos trabalhar juntos para melhorar estes pontos. Conte com o apoio da equipe!', 3)
ON CONFLICT DO NOTHING;

-- Inserir metas de qualidade padrão
INSERT INTO quality_goals (product, institution, goal_percentage, excellent_percentage, period_start, period_end, is_active)
VALUES
  ('Graduação', 'Unicesumar', 80.0, 90.0, '2024-01-01', '2024-12-31', true),
  ('Continuada', 'Unicesumar', 80.0, 90.0, '2024-01-01', '2024-12-31', true),
  ('Graduação', 'Uniasselvi', 80.0, 90.0, '2024-01-01', '2024-12-31', true),
  ('Graduação', 'Unicesumar', 82.0, 92.0, '2025-01-01', '2025-12-31', true),
  ('Continuada', 'Unicesumar', 82.0, 92.0, '2025-01-01', '2025-12-31', true),
  ('Graduação', 'Uniasselvi', 82.0, 92.0, '2025-01-01', '2025-12-31', true)
ON CONFLICT DO NOTHING;

-- Função para calcular elegibilidade
CREATE OR REPLACE FUNCTION check_recognition_eligibility(evaluation_id_param uuid)
RETURNS boolean AS $$
DECLARE
  v_has_critical_failure boolean;
  v_percentage numeric;
BEGIN
  SELECT has_critical_failure, final_percentage
  INTO v_has_critical_failure, v_percentage
  FROM monitoring_evaluations
  WHERE id = evaluation_id_param;

  IF v_has_critical_failure = true OR v_percentage < 80 THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Função para obter mensagem automática
CREATE OR REPLACE FUNCTION get_automatic_feedback(
  percentage_param numeric,
  has_critical_failure_param boolean,
  product_param text,
  institution_param text
)
RETURNS text AS $$
DECLARE
  v_level text;
  v_goal numeric;
  v_excellent numeric;
  v_messages text[];
  v_final_message text := '';
BEGIN
  SELECT goal_percentage, excellent_percentage
  INTO v_goal, v_excellent
  FROM quality_goals
  WHERE product = product_param 
    AND institution = institution_param
    AND is_active = true
    AND CURRENT_DATE BETWEEN period_start AND period_end
  LIMIT 1;

  IF v_goal IS NULL THEN
    v_goal := 80.0;
    v_excellent := 90.0;
  END IF;

  IF has_critical_failure_param THEN
    v_level := 'abaixo_meta';
  ELSIF percentage_param >= v_excellent THEN
    v_level := 'excelente';
  ELSIF percentage_param >= v_goal THEN
    v_level := 'acima_meta';
  ELSIF percentage_param >= (v_goal - 10) THEN
    v_level := 'dentro_meta';
  ELSE
    v_level := 'abaixo_meta';
  END IF;

  SELECT array_agg(message_text ORDER BY display_order)
  INTO v_messages
  FROM quality_automatic_messages
  WHERE performance_level = v_level
    AND is_active = true;

  IF v_messages IS NOT NULL AND array_length(v_messages, 1) > 0 THEN
    v_final_message := array_to_string(v_messages, ' ');
  END IF;

  RETURN v_final_message;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar feedback automaticamente
CREATE OR REPLACE FUNCTION update_evaluation_feedback()
RETURNS TRIGGER AS $$
DECLARE
  v_feedback text;
  v_eligible boolean;
  v_level text;
  v_product text;
  v_institution text;
  v_goal numeric;
  v_excellent numeric;
BEGIN
  SELECT f.product, f.institution
  INTO v_product, v_institution
  FROM monitoring_forms f
  WHERE f.id = NEW.form_id;

  SELECT goal_percentage, excellent_percentage
  INTO v_goal, v_excellent
  FROM quality_goals
  WHERE product = v_product 
    AND institution = v_institution
    AND is_active = true
    AND CURRENT_DATE BETWEEN period_start AND period_end
  LIMIT 1;

  IF v_goal IS NULL THEN
    v_goal := 80.0;
    v_excellent := 90.0;
  END IF;

  IF NEW.has_critical_failure THEN
    v_level := 'abaixo_meta';
  ELSIF NEW.final_percentage >= v_excellent THEN
    v_level := 'excelente';
  ELSIF NEW.final_percentage >= v_goal THEN
    v_level := 'acima_meta';
  ELSIF NEW.final_percentage >= (v_goal - 10) THEN
    v_level := 'dentro_meta';
  ELSE
    v_level := 'abaixo_meta';
  END IF;

  v_feedback := get_automatic_feedback(
    NEW.final_percentage,
    NEW.has_critical_failure,
    v_product,
    v_institution
  );

  v_eligible := check_recognition_eligibility(NEW.id);

  NEW.automatic_feedback := v_feedback;
  NEW.eligible_for_recognition := v_eligible;
  NEW.performance_level := v_level;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_evaluation_feedback ON monitoring_evaluations;
CREATE TRIGGER trigger_update_evaluation_feedback
  BEFORE INSERT OR UPDATE OF total_score, final_percentage, has_critical_failure
  ON monitoring_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_evaluation_feedback();

-- View para ranking de qualidade
CREATE OR REPLACE VIEW quality_ranking AS
SELECT 
  c.id as consultant_id,
  p.full_name,
  c.product,
  COUNT(me.id) as total_evaluations,
  AVG(me.final_percentage) as average_score,
  COUNT(CASE WHEN me.has_critical_failure = false THEN 1 END) as evaluations_without_critical,
  COUNT(CASE WHEN me.eligible_for_recognition = true THEN 1 END) as eligible_evaluations,
  MAX(me.final_percentage) as best_score,
  MIN(me.final_percentage) as worst_score,
  EXTRACT(YEAR FROM me.evaluation_date) as year,
  EXTRACT(MONTH FROM me.evaluation_date) as month
FROM consultants c
JOIN profiles p ON p.id = c.profile_id
LEFT JOIN monitoring_evaluations me ON me.consultant_id = c.id
WHERE me.status = 'concluida'
GROUP BY c.id, p.full_name, c.product, EXTRACT(YEAR FROM me.evaluation_date), EXTRACT(MONTH FROM me.evaluation_date);

-- View para dashboard de qualidade
CREATE OR REPLACE VIEW quality_dashboard AS
SELECT 
  p.full_name as consultant_name,
  c.product,
  f.institution,
  me.evaluation_date,
  me.final_percentage,
  me.has_critical_failure,
  me.performance_level,
  me.eligible_for_recognition,
  me.automatic_feedback,
  pe.full_name as evaluator_name,
  me.id as evaluation_id
FROM monitoring_evaluations me
JOIN consultants c ON c.id = me.consultant_id
JOIN profiles p ON p.id = c.profile_id
JOIN monitoring_forms f ON f.id = me.form_id
JOIN profiles pe ON pe.id = me.evaluator_id
WHERE me.status = 'concluida'
ORDER BY me.evaluation_date DESC;
