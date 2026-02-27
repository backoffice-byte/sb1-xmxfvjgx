/*
  # Sistema de Gestão de Consultores Educacionais
  
  ## Visão Geral
  Sistema completo para gestão de qualidade, performance, treinamento e mentoria de consultores.
  
  ## 1. Tabelas Principais
  
  ### Perfis e Usuários
  - `profiles` - Perfis de usuários com roles (consultor, avaliador, supervisor, admin)
  - `consultants` - Informações detalhadas dos consultores
  
  ### Qualidade e Auditoria  
  - `quality_audits` - Auditorias de qualidade realizadas
  - `quality_feedbacks` - Feedbacks estruturados por auditoria
  - `feedback_actions` - Ações corretivas dos supervisores sobre feedbacks
  
  ### Mentorias e Ações Corretivas
  - `mentoring_sessions` - Sessões de mentoria realizadas
  - `corrective_actions` - Ações corretivas aplicadas
  - `action_follow_ups` - Acompanhamento das ações corretivas
  
  ### Treinamentos
  - `trainings` - Treinamentos disponíveis
  - `training_participations` - Participação dos consultores em treinamentos
  
  ### Metas e Performance
  - `goals` - Metas individuais e coletivas
  - `goal_progress` - Progresso das metas
  - `performance_metrics` - Métricas de performance (conversão, tempo, etc)
  - `commercial_metrics` - Métricas comerciais detalhadas
  
  ### Reconhecimento
  - `recognitions` - Reconhecimentos e premiações
  
  ### Comunicação
  - `notification_settings` - Configurações de notificações
  - `email_logs` - Histórico de emails enviados
  
  ## 2. Segurança (RLS)
  - Todas as tabelas possuem RLS habilitado
  - Políticas específicas por role (consultor, avaliador, supervisor, admin)
  - Consultores veem apenas seus dados
  - Avaliadores veem dados necessários para auditoria
  - Supervisores têm acesso amplo à equipe
  - Admins têm acesso total
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================
-- PROFILES AND USERS
-- ==============================================

-- User roles enum
CREATE TYPE user_role AS ENUM ('consultor', 'avaliador', 'supervisor', 'administrador');

-- User status enum
CREATE TYPE user_status AS ENUM ('ativo', 'inativo', 'afastado', 'desligado');

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role user_role NOT NULL DEFAULT 'consultor',
  status user_status NOT NULL DEFAULT 'ativo',
  avatar_url text,
  phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Consultants detailed information
CREATE TABLE IF NOT EXISTS consultants (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  supervisor_id uuid REFERENCES profiles(id),
  team_name text,
  hire_date date NOT NULL,
  termination_date date,
  current_quality_score decimal(3,2),
  last_quality_audit_date timestamptz,
  total_enrollments int DEFAULT 0,
  conversion_rate decimal(5,2),
  average_service_time int,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(profile_id)
);

-- ==============================================
-- QUALITY AND AUDIT
-- ==============================================

-- Quality audit status
CREATE TYPE audit_status AS ENUM ('pendente', 'em_analise', 'concluido');

-- Quality audits
CREATE TABLE IF NOT EXISTS quality_audits (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  auditor_id uuid REFERENCES profiles(id) NOT NULL,
  audit_date date NOT NULL,
  score decimal(3,2) NOT NULL CHECK (score >= 0 AND score <= 10),
  status audit_status DEFAULT 'concluido',
  call_reference text,
  duration_minutes int,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Quality feedback categories
CREATE TYPE feedback_category AS ENUM (
  'tecnica',
  'comportamental',
  'processo',
  'comunicacao',
  'produto',
  'outro'
);

-- Quality feedbacks
CREATE TABLE IF NOT EXISTS quality_feedbacks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  audit_id uuid REFERENCES quality_audits(id) ON DELETE CASCADE NOT NULL,
  category feedback_category NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  is_positive boolean DEFAULT false,
  priority int DEFAULT 3 CHECK (priority >= 1 AND priority <= 5),
  requires_action boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Feedback actions (supervisor response)
CREATE TYPE action_status AS ENUM ('pendente', 'em_progresso', 'concluida', 'cancelada');

CREATE TABLE IF NOT EXISTS feedback_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  feedback_id uuid REFERENCES quality_feedbacks(id) ON DELETE CASCADE NOT NULL,
  supervisor_id uuid REFERENCES profiles(id) NOT NULL,
  action_plan text NOT NULL,
  status action_status DEFAULT 'pendente',
  due_date date,
  completed_date date,
  supervisor_notes text,
  consultant_response text,
  consultant_response_date timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ==============================================
-- MENTORING AND CORRECTIVE ACTIONS
-- ==============================================

-- Mentoring types
CREATE TYPE mentoring_type AS ENUM (
  'individual',
  'grupo',
  'acompanhamento',
  'corretiva',
  'desenvolvimento'
);

-- Mentoring sessions
CREATE TABLE IF NOT EXISTS mentoring_sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  mentor_id uuid REFERENCES profiles(id) NOT NULL,
  session_date timestamptz NOT NULL,
  type mentoring_type NOT NULL,
  title text NOT NULL,
  description text,
  duration_minutes int,
  objectives text[],
  outcomes text,
  next_steps text,
  quality_score_before decimal(3,2),
  quality_score_after decimal(3,2),
  status action_status DEFAULT 'concluida',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Corrective actions
CREATE TABLE IF NOT EXISTS corrective_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES profiles(id) NOT NULL,
  mentoring_session_id uuid REFERENCES mentoring_sessions(id),
  title text NOT NULL,
  description text NOT NULL,
  action_plan text NOT NULL,
  expected_result text,
  status action_status DEFAULT 'pendente',
  priority int DEFAULT 3 CHECK (priority >= 1 AND priority <= 5),
  due_date date NOT NULL,
  completed_date date,
  adherence_score int CHECK (adherence_score >= 0 AND adherence_score <= 100),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Action follow-ups
CREATE TABLE IF NOT EXISTS action_follow_ups (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  action_id uuid REFERENCES corrective_actions(id) ON DELETE CASCADE NOT NULL,
  follow_up_date timestamptz NOT NULL,
  notes text NOT NULL,
  progress_percentage int CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  created_by uuid REFERENCES profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ==============================================
-- TRAININGS
-- ==============================================

-- Training categories
CREATE TYPE training_category AS ENUM (
  'produto',
  'tecnica_vendas',
  'atendimento',
  'sistema',
  'compliance',
  'desenvolvimento_pessoal'
);

-- Trainings
CREATE TABLE IF NOT EXISTS trainings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  description text,
  category training_category NOT NULL,
  instructor_name text,
  duration_hours decimal(4,2),
  training_date date NOT NULL,
  survey_link text,
  materials_link text,
  is_mandatory boolean DEFAULT false,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Training participations
CREATE TABLE IF NOT EXISTS training_participations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  training_id uuid REFERENCES trainings(id) ON DELETE CASCADE NOT NULL,
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  attended boolean DEFAULT false,
  attendance_percentage int CHECK (attendance_percentage >= 0 AND attendance_percentage <= 100),
  survey_completed boolean DEFAULT false,
  survey_score decimal(3,2),
  notes text,
  quality_score_before decimal(3,2),
  quality_score_after decimal(3,2),
  performance_before decimal(5,2),
  performance_after decimal(5,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(training_id, consultant_id)
);

-- ==============================================
-- GOALS AND PERFORMANCE
-- ==============================================

-- Goal types
CREATE TYPE goal_type AS ENUM ('individual', 'equipe', 'empresa');

-- Goal periods
CREATE TYPE goal_period AS ENUM ('diario', 'semanal', 'mensal', 'trimestral', 'anual');

-- Goals
CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE,
  team_name text,
  type goal_type NOT NULL,
  period goal_period NOT NULL,
  metric_name text NOT NULL,
  target_value decimal(10,2) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  description text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CHECK (
    (type = 'individual' AND consultant_id IS NOT NULL) OR
    (type IN ('equipe', 'empresa') AND team_name IS NOT NULL)
  )
);

-- Goal progress tracking
CREATE TABLE IF NOT EXISTS goal_progress (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id uuid REFERENCES goals(id) ON DELETE CASCADE NOT NULL,
  progress_date date NOT NULL,
  current_value decimal(10,2) NOT NULL,
  percentage_achieved decimal(5,2),
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(goal_id, progress_date)
);

-- Performance metrics (general)
CREATE TABLE IF NOT EXISTS performance_metrics (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  metric_date date NOT NULL,
  calls_made int DEFAULT 0,
  calls_answered int DEFAULT 0,
  enrollments int DEFAULT 0,
  conversion_rate decimal(5,2),
  average_ticket decimal(10,2),
  revenue_generated decimal(10,2),
  quality_score decimal(3,2),
  attendance_score decimal(3,2),
  created_at timestamptz DEFAULT now(),
  UNIQUE(consultant_id, metric_date)
);

-- Commercial metrics (detailed funnel)
CREATE TABLE IF NOT EXISTS commercial_metrics (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  metric_date date NOT NULL,
  leads_received int DEFAULT 0,
  leads_contacted int DEFAULT 0,
  proposals_sent int DEFAULT 0,
  enrollments_completed int DEFAULT 0,
  average_time_to_enrollment_hours decimal(6,2),
  conversion_by_product jsonb,
  created_at timestamptz DEFAULT now(),
  UNIQUE(consultant_id, metric_date)
);

-- ==============================================
-- RECOGNITION
-- ==============================================

-- Recognition types
CREATE TYPE recognition_type AS ENUM (
  'top_performer',
  'qualidade_excelente',
  'evolucao_rapida',
  'meta_superada',
  'melhor_conversao',
  'destaque_dia',
  'destaque_semana',
  'destaque_mes'
);

-- Recognitions
CREATE TABLE IF NOT EXISTS recognitions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  consultant_id uuid REFERENCES consultants(id) ON DELETE CASCADE NOT NULL,
  type recognition_type NOT NULL,
  title text NOT NULL,
  description text,
  metric_value decimal(10,2),
  recognition_date date NOT NULL,
  created_by uuid REFERENCES profiles(id),
  is_public boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- ==============================================
-- COMMUNICATION
-- ==============================================

-- Notification types
CREATE TYPE notification_type AS ENUM (
  'feedback_recebido',
  'mentoria_agendada',
  'acao_corretiva',
  'treinamento_agendado',
  'meta_proxima',
  'reconhecimento'
);

-- Notification settings
CREATE TABLE IF NOT EXISTS notification_settings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  notification_type notification_type NOT NULL,
  email_enabled boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(profile_id, notification_type)
);

-- Email logs
CREATE TABLE IF NOT EXISTS email_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_id uuid REFERENCES profiles(id) NOT NULL,
  email_type text NOT NULL,
  subject text NOT NULL,
  sent_at timestamptz DEFAULT now(),
  status text DEFAULT 'enviado',
  reference_id uuid,
  reference_type text
);

-- ==============================================
-- INDEXES FOR PERFORMANCE
-- ==============================================

CREATE INDEX IF NOT EXISTS idx_consultants_supervisor ON consultants(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_consultants_team ON consultants(team_name);
CREATE INDEX IF NOT EXISTS idx_quality_audits_consultant ON quality_audits(consultant_id);
CREATE INDEX IF NOT EXISTS idx_quality_audits_date ON quality_audits(audit_date DESC);
CREATE INDEX IF NOT EXISTS idx_mentoring_consultant ON mentoring_sessions(consultant_id);
CREATE INDEX IF NOT EXISTS idx_mentoring_date ON mentoring_sessions(session_date DESC);
CREATE INDEX IF NOT EXISTS idx_goals_consultant ON goals(consultant_id);
CREATE INDEX IF NOT EXISTS idx_goals_period ON goals(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_performance_consultant_date ON performance_metrics(consultant_id, metric_date DESC);

-- ==============================================
-- ROW LEVEL SECURITY (RLS)
-- ==============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultants ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentoring_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE corrective_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE commercial_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE recognitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- RLS POLICIES - PROFILES
-- ==============================================

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Supervisors and admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Admins can manage profiles"
  ON profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'administrador'
    )
  );

-- ==============================================
-- RLS POLICIES - CONSULTANTS
-- ==============================================

CREATE POLICY "Consultants can view own data"
  ON consultants FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Supervisors can view team consultants"
  ON consultants FOR SELECT
  TO authenticated
  USING (
    supervisor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Admins and supervisors can manage consultants"
  ON consultants FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - QUALITY AUDITS
-- ==============================================

CREATE POLICY "Consultants can view own audits"
  ON quality_audits FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    )
  );

CREATE POLICY "Auditors can view all audits"
  ON quality_audits FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('avaliador', 'supervisor', 'administrador')
    )
  );

CREATE POLICY "Auditors can create audits"
  ON quality_audits FOR INSERT
  TO authenticated
  WITH CHECK (
    auditor_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('avaliador', 'supervisor', 'administrador')
    )
  );

CREATE POLICY "Auditors can update own audits"
  ON quality_audits FOR UPDATE
  TO authenticated
  USING (auditor_id = auth.uid())
  WITH CHECK (auditor_id = auth.uid());

-- ==============================================
-- RLS POLICIES - QUALITY FEEDBACKS
-- ==============================================

CREATE POLICY "Users can view feedbacks from their audits"
  ON quality_feedbacks FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM quality_audits qa
      JOIN consultants c ON qa.consultant_id = c.id
      WHERE qa.id = audit_id
      AND (c.profile_id = auth.uid() OR qa.auditor_id = auth.uid())
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Auditors can create feedbacks"
  ON quality_feedbacks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM quality_audits qa
      WHERE qa.id = audit_id
      AND qa.auditor_id = auth.uid()
    )
  );

-- ==============================================
-- RLS POLICIES - FEEDBACK ACTIONS
-- ==============================================

CREATE POLICY "Users can view feedback actions"
  ON feedback_actions FOR SELECT
  TO authenticated
  USING (
    supervisor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM quality_feedbacks qf
      JOIN quality_audits qa ON qf.audit_id = qa.id
      JOIN consultants c ON qa.consultant_id = c.id
      WHERE qf.id = feedback_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'administrador'
    )
  );

CREATE POLICY "Supervisors can manage feedback actions"
  ON feedback_actions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - MENTORING
-- ==============================================

CREATE POLICY "Users can view own mentoring sessions"
  ON mentoring_sessions FOR SELECT
  TO authenticated
  USING (
    mentor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage mentoring sessions"
  ON mentoring_sessions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - CORRECTIVE ACTIONS
-- ==============================================

CREATE POLICY "Users can view own corrective actions"
  ON corrective_actions FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage corrective actions"
  ON corrective_actions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- Similar policies for action_follow_ups
CREATE POLICY "Users can view action follow-ups"
  ON action_follow_ups FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM corrective_actions ca
      JOIN consultants c ON ca.consultant_id = c.id
      WHERE ca.id = action_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can create follow-ups"
  ON action_follow_ups FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid() AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - TRAININGS
-- ==============================================

CREATE POLICY "All authenticated users can view trainings"
  ON trainings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can manage trainings"
  ON trainings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Users can view own training participations"
  ON training_participations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage participations"
  ON training_participations FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - GOALS
-- ==============================================

CREATE POLICY "Consultants can view own goals"
  ON goals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage goals"
  ON goals FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Users can view goal progress"
  ON goal_progress FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM goals g
      JOIN consultants c ON g.consultant_id = c.id
      WHERE g.id = goal_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage goal progress"
  ON goal_progress FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - PERFORMANCE METRICS
-- ==============================================

CREATE POLICY "Consultants can view own metrics"
  ON performance_metrics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage metrics"
  ON performance_metrics FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- Similar for commercial_metrics
CREATE POLICY "Consultants can view own commercial metrics"
  ON commercial_metrics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage commercial metrics"
  ON commercial_metrics FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - RECOGNITIONS
-- ==============================================

CREATE POLICY "All users can view public recognitions"
  ON recognitions FOR SELECT
  TO authenticated
  USING (
    is_public = true OR
    EXISTS (
      SELECT 1 FROM consultants c
      WHERE c.id = consultant_id
      AND c.profile_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisors can manage recognitions"
  ON recognitions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('supervisor', 'administrador')
    )
  );

-- ==============================================
-- RLS POLICIES - NOTIFICATIONS
-- ==============================================

CREATE POLICY "Users can manage own notification settings"
  ON notification_settings FOR ALL
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can view own email logs"
  ON email_logs FOR SELECT
  TO authenticated
  USING (
    recipient_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'administrador'
    )
  );

CREATE POLICY "System can create email logs"
  ON email_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ==============================================
-- FUNCTIONS AND TRIGGERS
-- ==============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_consultants_updated_at BEFORE UPDATE ON consultants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quality_audits_updated_at BEFORE UPDATE ON quality_audits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_feedback_actions_updated_at BEFORE UPDATE ON feedback_actions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mentoring_sessions_updated_at BEFORE UPDATE ON mentoring_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_corrective_actions_updated_at BEFORE UPDATE ON corrective_actions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trainings_updated_at BEFORE UPDATE ON trainings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_training_participations_updated_at BEFORE UPDATE ON training_participations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goals_updated_at BEFORE UPDATE ON goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_settings_updated_at BEFORE UPDATE ON notification_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();