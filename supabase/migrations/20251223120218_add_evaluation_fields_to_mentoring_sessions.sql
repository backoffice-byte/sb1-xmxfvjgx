/*
  # Add Evaluation Fields to Mentoring Sessions

  1. New Columns
    - `score_comunicacao` (numeric) - Score for communication criteria (0-100)
    - `score_processos_procedimentos` (numeric) - Score for processes and procedures (0-100)
    - `score_conducao_atendimento` (numeric) - Score for service conduct (0-100)
    - `score_encerramento` (numeric) - Score for closing/conclusion (0-100)
    - `falha_critica` (boolean) - Critical failure flag
    - `parecer_geral` (text) - General assessment text
    - `score_total` (numeric) - Total calculated score (0-100)
    - `classification` (text) - Automatic classification based on score (excelente, satisfatório, necessita_melhoria, crítico)
    - `evaluation_notes` (text) - Detailed evaluation notes describing the service
    - `evaluated_at` (timestamptz) - When the evaluation was completed
    - `evaluated_by` (uuid) - Who performed the evaluation (references profiles)

  2. Changes
    - Adds evaluation scoring system to mentoring sessions
    - Enables tracking of service quality metrics
    - Supports automatic classification based on total score
*/

DO $$ 
BEGIN
  -- Add evaluation fields if they don't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'score_comunicacao'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN score_comunicacao numeric CHECK (score_comunicacao >= 0 AND score_comunicacao <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'score_processos_procedimentos'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN score_processos_procedimentos numeric CHECK (score_processos_procedimentos >= 0 AND score_processos_procedimentos <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'score_conducao_atendimento'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN score_conducao_atendimento numeric CHECK (score_conducao_atendimento >= 0 AND score_conducao_atendimento <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'score_encerramento'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN score_encerramento numeric CHECK (score_encerramento >= 0 AND score_encerramento <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'falha_critica'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN falha_critica boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'parecer_geral'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN parecer_geral text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'score_total'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN score_total numeric CHECK (score_total >= 0 AND score_total <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'classification'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN classification text CHECK (classification IN ('excelente', 'satisfatorio', 'necessita_melhoria', 'critico'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'evaluation_notes'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN evaluation_notes text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'evaluated_at'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN evaluated_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mentoring_sessions' AND column_name = 'evaluated_by'
  ) THEN
    ALTER TABLE mentoring_sessions ADD COLUMN evaluated_by uuid REFERENCES profiles(id);
  END IF;
END $$;