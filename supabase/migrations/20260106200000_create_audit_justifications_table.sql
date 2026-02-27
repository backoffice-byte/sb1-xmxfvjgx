/*
  # Create Audit Justifications Table

  1. New Tables
    - `audit_justifications`
      - `id` (uuid, primary key)
      - `deal_id` (text) - ID do negócio no Bitrix24
      - `deal_title` (text) - Título do negócio
      - `aluno` (text) - Nome do aluno
      - `codigo` (text) - Código do curso/aluno
      - `curso` (text) - Nome do curso
      - `consultor` (text) - Nome do consultor responsável
      - `etapa_origem` (text) - Etapa de origem (Inconsistência)
      - `etapa_destino` (text) - Etapa de destino (Aprovado Alexandre)
      - `stage_id_origem` (text) - ID da etapa origem no Bitrix
      - `stage_id_destino` (text) - ID da etapa destino no Bitrix
      - `comentario` (text) - Comentário/justificativa da mudança
      - `alterado_por_id` (text) - ID do usuário que fez a mudança no Bitrix
      - `alterado_por_nome` (text) - Nome do usuário que fez a mudança
      - `data_alteracao` (timestamptz) - Data/hora da alteração
      - `bitrix_deal_link` (text) - Link do negócio no Bitrix
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `audit_justifications` table
    - Add policies for authenticated users to read
    - Add policies for supervisors/administrators to manage

  3. Indexes
    - Index on deal_id for faster lookups
    - Index on data_alteracao for date filtering
    - Index on consultor for filtering by consultant
*/

-- Create table for storing audit justifications
CREATE TABLE IF NOT EXISTS audit_justifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id text NOT NULL,
  deal_title text,
  aluno text,
  codigo text,
  curso text,
  consultor text,
  etapa_origem text DEFAULT 'Inconsistência',
  etapa_destino text DEFAULT 'Aprovado Alexandre',
  stage_id_origem text,
  stage_id_destino text,
  comentario text,
  alterado_por_id text,
  alterado_por_nome text,
  data_alteracao timestamptz DEFAULT now(),
  bitrix_deal_link text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE audit_justifications ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can read justifications
CREATE POLICY "Authenticated users can read justifications"
  ON audit_justifications
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Supervisors and administrators can insert justifications
CREATE POLICY "Supervisors and administrators can insert justifications"
  ON audit_justifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

-- Policy: Supervisors and administrators can update justifications
CREATE POLICY "Supervisors and administrators can update justifications"
  ON audit_justifications
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor', 'qualidade')
    )
  );

-- Policy: Administrators can delete justifications
CREATE POLICY "Administrators can delete justifications"
  ON audit_justifications
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_audit_justifications_deal_id ON audit_justifications(deal_id);
CREATE INDEX IF NOT EXISTS idx_audit_justifications_data_alteracao ON audit_justifications(data_alteracao DESC);
CREATE INDEX IF NOT EXISTS idx_audit_justifications_consultor ON audit_justifications(consultor);
CREATE INDEX IF NOT EXISTS idx_audit_justifications_stage_origem ON audit_justifications(stage_id_origem);
CREATE INDEX IF NOT EXISTS idx_audit_justifications_stage_destino ON audit_justifications(stage_id_destino);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_audit_justifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_audit_justifications_updated_at'
  ) THEN
    CREATE TRIGGER update_audit_justifications_updated_at
      BEFORE UPDATE ON audit_justifications
      FOR EACH ROW
      EXECUTE FUNCTION update_audit_justifications_updated_at();
  END IF;
END $$;
