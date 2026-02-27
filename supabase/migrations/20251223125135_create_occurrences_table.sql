/*
  # Create Occurrences Table

  1. New Tables
    - `occurrences`
      - `id` (uuid, primary key)
      - `consultant_id` (uuid, references consultants) - Consultor que recebeu a ocorrência
      - `supervisor_id` (uuid, references profiles) - Supervisor responsável
      - `occurrence_date` (date) - Data da ocorrência
      - `description` (text) - Descrição detalhada da ocorrência
      - `required_action` (text) - Ação necessária/solicitada
      - `status` (text) - Status: pendente, em_andamento, concluida
      - `resolution_date` (date, nullable) - Data de resolução
      - `resolution_notes` (text, nullable) - Observações da resolução
      - `created_at` (timestamptz) - Data de criação
      - `updated_at` (timestamptz) - Data de atualização

  2. Security
    - Enable RLS on `occurrences` table
    - Add policies for authenticated users to manage occurrences
    - Supervisors can manage occurrences for their consultants
    - Admins and quality team can manage all occurrences
*/

CREATE TABLE IF NOT EXISTS occurrences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
  supervisor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  occurrence_date date NOT NULL DEFAULT CURRENT_DATE,
  description text NOT NULL,
  required_action text NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluida')),
  resolution_date date,
  resolution_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE occurrences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view occurrences"
  ON occurrences FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can insert occurrences"
  ON occurrences FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador', 'qualidade')
    )
  );

CREATE POLICY "Supervisors and admins can update occurrences"
  ON occurrences FOR UPDATE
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

CREATE POLICY "Admins can delete occurrences"
  ON occurrences FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

CREATE INDEX IF NOT EXISTS idx_occurrences_consultant ON occurrences(consultant_id);
CREATE INDEX IF NOT EXISTS idx_occurrences_supervisor ON occurrences(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_occurrences_status ON occurrences(status);
CREATE INDEX IF NOT EXISTS idx_occurrences_date ON occurrences(occurrence_date);