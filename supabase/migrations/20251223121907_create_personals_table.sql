/*
  # Create Personals Table

  1. New Tables
    - `personals`
      - `id` (uuid, primary key)
      - `consultant_id` (uuid, references consultants) - Consultor acompanhado
      - `supervisor_id` (uuid, references profiles) - Supervisor que acompanhou
      - `personal_date` (date) - Data do acompanhamento
      - `reason` (text) - Motivo do personal
      - `observed_failures` (text) - Falhas observadas
      - `applied_guidance` (text) - Orientações aplicadas
      - `created_at` (timestamptz) - Data de criação
      - `updated_at` (timestamptz) - Data de atualização

  2. Security
    - Enable RLS on `personals` table
    - Add policies for authenticated users to manage personals
*/

CREATE TABLE IF NOT EXISTS personals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
  supervisor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  personal_date date NOT NULL,
  reason text NOT NULL,
  observed_failures text,
  applied_guidance text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE personals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view personals"
  ON personals FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can insert personals"
  ON personals FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador', 'qualidade')
    )
  );

CREATE POLICY "Supervisors and admins can update personals"
  ON personals FOR UPDATE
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

CREATE POLICY "Admins can delete personals"
  ON personals FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

CREATE INDEX IF NOT EXISTS idx_personals_consultant ON personals(consultant_id);
CREATE INDEX IF NOT EXISTS idx_personals_supervisor ON personals(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_personals_date ON personals(personal_date);