/*
  # Sistema Completo de Integração (Onboarding)

  1. Novas Tabelas
    - `onboarding_processes` - Processos de integração de novos colaboradores
      - `id` (uuid, primary key)
      - `consultant_id` (uuid, foreign key)
      - `supervisor_id` (uuid, foreign key)
      - `start_date` (date)
      - `expected_end_date` (date)
      - `actual_end_date` (date, nullable)
      - `status` (text) - 'em_andamento', 'concluido', 'cancelado'
      - `initial_report` (text, nullable) - Relatório inicial da supervisão
      - `final_report` (text, nullable) - Relatório final
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `onboarding_checklist_items` - Itens do checklist de integração
      - `id` (uuid, primary key)
      - `onboarding_id` (uuid, foreign key)
      - `title` (text)
      - `category` (text) - 'treinamento_inicial', 'acompanhamento', 'avaliacao'
      - `training_id` (uuid, nullable, foreign key) - Referência ao treinamento
      - `scheduled_date` (date, nullable)
      - `completed_date` (date, nullable)
      - `completed_by` (uuid, nullable, foreign key)
      - `is_completed` (boolean)
      - `order_index` (integer)
      - `created_at` (timestamptz)

    - `onboarding_team_forms` - Formulários da liderança de equipe
      - `id` (uuid, primary key)
      - `onboarding_id` (uuid, foreign key)
      - `filled_by` (uuid, foreign key) - Quem preencheu (supervisor/líder)
      - `form_date` (date)
      - `understanding_role` (integer) - 1-5
      - `team_integration` (integer) - 1-5
      - `knowledge_acquisition` (integer) - 1-5
      - `performance_expectation` (integer) - 1-5
      - `observations` (text, nullable)
      - `created_at` (timestamptz)

    - `onboarding_supervisor_feedbacks` - Feedbacks do supervisor durante integração
      - `id` (uuid, primary key)
      - `onboarding_id` (uuid, foreign key)
      - `supervisor_id` (uuid, foreign key)
      - `feedback_date` (date)
      - `week_number` (integer) - Semana da integração (1, 2, 3, 4)
      - `positive_points` (text)
      - `improvement_points` (text)
      - `next_steps` (text)
      - `overall_rating` (integer) - 1-5
      - `created_at` (timestamptz)

  2. Segurança
    - Habilitar RLS em todas as tabelas
    - Políticas para acesso baseado em função
*/

-- Criar tabela de processos de integração
CREATE TABLE IF NOT EXISTS onboarding_processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  supervisor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  expected_end_date date NOT NULL,
  actual_end_date date,
  status text NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('em_andamento', 'concluido', 'cancelado')),
  initial_report text,
  final_report text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de itens do checklist
CREATE TABLE IF NOT EXISTS onboarding_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  onboarding_id uuid REFERENCES onboarding_processes(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('treinamento_inicial', 'acompanhamento', 'avaliacao')),
  training_id uuid REFERENCES trainings(id) ON DELETE SET NULL,
  scheduled_date date,
  completed_date date,
  completed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  is_completed boolean DEFAULT false,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de formulários da equipe
CREATE TABLE IF NOT EXISTS onboarding_team_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  onboarding_id uuid REFERENCES onboarding_processes(id) ON DELETE CASCADE NOT NULL,
  filled_by uuid REFERENCES profiles(id) ON DELETE SET NULL NOT NULL,
  form_date date NOT NULL DEFAULT CURRENT_DATE,
  understanding_role integer NOT NULL CHECK (understanding_role BETWEEN 1 AND 5),
  team_integration integer NOT NULL CHECK (team_integration BETWEEN 1 AND 5),
  knowledge_acquisition integer NOT NULL CHECK (knowledge_acquisition BETWEEN 1 AND 5),
  performance_expectation integer NOT NULL CHECK (performance_expectation BETWEEN 1 AND 5),
  observations text,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de feedbacks do supervisor
CREATE TABLE IF NOT EXISTS onboarding_supervisor_feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  onboarding_id uuid REFERENCES onboarding_processes(id) ON DELETE CASCADE NOT NULL,
  supervisor_id uuid REFERENCES profiles(id) ON DELETE SET NULL NOT NULL,
  feedback_date date NOT NULL DEFAULT CURRENT_DATE,
  week_number integer NOT NULL CHECK (week_number BETWEEN 1 AND 4),
  positive_points text NOT NULL,
  improvement_points text NOT NULL,
  next_steps text NOT NULL,
  overall_rating integer NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  created_at timestamptz DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE onboarding_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_team_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_supervisor_feedbacks ENABLE ROW LEVEL SECURITY;

-- Políticas para onboarding_processes
CREATE POLICY "Supervisores e admins podem ver todos os processos"
  ON onboarding_processes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Consultores podem ver seu próprio processo"
  ON onboarding_processes FOR SELECT
  TO authenticated
  USING (
    consultant_id IN (
      SELECT id FROM consultants WHERE profile_id = auth.uid()
    )
  );

CREATE POLICY "Supervisores e admins podem criar processos"
  ON onboarding_processes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisores e admins podem atualizar processos"
  ON onboarding_processes FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

-- Políticas para onboarding_checklist_items
CREATE POLICY "Usuários autenticados podem ver itens de checklist"
  ON onboarding_checklist_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM onboarding_processes
      WHERE onboarding_processes.id = onboarding_checklist_items.onboarding_id
      AND (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role IN ('supervisor', 'administrador')
        )
        OR onboarding_processes.consultant_id IN (
          SELECT id FROM consultants WHERE profile_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Supervisores e admins podem gerenciar checklist"
  ON onboarding_checklist_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

-- Políticas para onboarding_team_forms
CREATE POLICY "Supervisores e admins podem ver formulários"
  ON onboarding_team_forms FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisores e admins podem criar formulários"
  ON onboarding_team_forms FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

-- Políticas para onboarding_supervisor_feedbacks
CREATE POLICY "Todos podem ver feedbacks de processos que participam"
  ON onboarding_supervisor_feedbacks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM onboarding_processes
      WHERE onboarding_processes.id = onboarding_supervisor_feedbacks.onboarding_id
      AND (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role IN ('supervisor', 'administrador')
        )
        OR onboarding_processes.consultant_id IN (
          SELECT id FROM consultants WHERE profile_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Supervisores podem criar feedbacks"
  ON onboarding_supervisor_feedbacks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_onboarding_processes_consultant ON onboarding_processes(consultant_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_processes_supervisor ON onboarding_processes(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_processes_status ON onboarding_processes(status);
CREATE INDEX IF NOT EXISTS idx_onboarding_checklist_onboarding ON onboarding_checklist_items(onboarding_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_team_forms_onboarding ON onboarding_team_forms(onboarding_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_feedbacks_onboarding ON onboarding_supervisor_feedbacks(onboarding_id);
