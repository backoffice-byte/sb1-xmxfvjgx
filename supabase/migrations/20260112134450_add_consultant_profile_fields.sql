/*
  # Add Consultant Profile Fields

  1. Changes to `consultants` table
    - Add `behavioral_description` (text) - Descrição comportamental do colaborador
    - Add `punctuality_score` (numeric) - Pontuação de pontualidade (0-10)
    - Add `profile_test_result` (text) - Resultado do teste de perfil
    - Add `profile_test_date` (date) - Data do teste de perfil

  2. New Tables
    - `absences`
      - `id` (uuid, primary key)
      - `consultant_id` (uuid, references consultants)
      - `absence_date` (date) - Data da falta/atestado
      - `type` (text) - Tipo: falta, atestado, justificada
      - `description` (text) - Descrição/motivo
      - `document_url` (text, nullable) - URL do documento comprobatório
      - `status` (text) - Status: pendente, aprovada, reprovada
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  3. Security
    - Enable RLS on `absences` table
    - Add policies for authenticated users
*/

-- Add new fields to consultants table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'behavioral_description'
  ) THEN
    ALTER TABLE consultants ADD COLUMN behavioral_description text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'punctuality_score'
  ) THEN
    ALTER TABLE consultants ADD COLUMN punctuality_score numeric(3,1) DEFAULT 10.0 CHECK (punctuality_score >= 0 AND punctuality_score <= 10);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'profile_test_result'
  ) THEN
    ALTER TABLE consultants ADD COLUMN profile_test_result text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'profile_test_date'
  ) THEN
    ALTER TABLE consultants ADD COLUMN profile_test_date date;
  END IF;
END $$;

-- Create absences table
CREATE TABLE IF NOT EXISTS absences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
  absence_date date NOT NULL,
  type text NOT NULL CHECK (type IN ('falta', 'atestado', 'justificada')),
  description text NOT NULL,
  document_url text,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovada', 'reprovada')),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE absences ENABLE ROW LEVEL SECURITY;

-- Policies for absences
CREATE POLICY "Users can view absences"
  ON absences FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can insert absences"
  ON absences FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador', 'qualidade')
    )
  );

CREATE POLICY "Supervisors and admins can update absences"
  ON absences FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador', 'qualidade')
    )
  );

CREATE POLICY "Admins can delete absences"
  ON absences FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_absences_consultant ON absences(consultant_id);
CREATE INDEX IF NOT EXISTS idx_absences_date ON absences(absence_date);
CREATE INDEX IF NOT EXISTS idx_absences_type ON absences(type);
CREATE INDEX IF NOT EXISTS idx_absences_status ON absences(status);
