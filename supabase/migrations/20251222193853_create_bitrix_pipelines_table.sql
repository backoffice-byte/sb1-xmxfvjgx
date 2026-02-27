/*
  # Create Bitrix Pipelines Table

  1. New Tables
    - `bitrix_pipelines`
      - `id` (uuid, primary key)
      - `id_bitrix` (text, unique) - ID do pipeline no Bitrix24
      - `name` (text) - Nome do pipeline/funil
      - `entity_type_id` (text) - Tipo de entidade (2 = DEAL)
      - `sort` (integer) - Ordem de exibição
      - `is_default` (boolean) - Se é o pipeline padrão
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `bitrix_pipelines` table
    - Add policy for authenticated users to read pipelines
    - Add policy for administrators to manage pipelines
*/

-- Create table for storing Bitrix24 pipelines
CREATE TABLE IF NOT EXISTS bitrix_pipelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_bitrix text UNIQUE NOT NULL,
  name text NOT NULL,
  entity_type_id text DEFAULT '2',
  sort integer DEFAULT 500,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE bitrix_pipelines ENABLE ROW LEVEL SECURITY;

-- Policy: All authenticated users can read pipelines
CREATE POLICY "Authenticated users can read pipelines"
  ON bitrix_pipelines
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Administrators can insert pipelines
CREATE POLICY "Administrators can insert pipelines"
  ON bitrix_pipelines
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor')
    )
  );

-- Policy: Administrators can update pipelines
CREATE POLICY "Administrators can update pipelines"
  ON bitrix_pipelines
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor')
    )
  );

-- Policy: Administrators can delete pipelines
CREATE POLICY "Administrators can delete pipelines"
  ON bitrix_pipelines
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor')
    )
  );

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_bitrix_pipelines_id_bitrix ON bitrix_pipelines(id_bitrix);
CREATE INDEX IF NOT EXISTS idx_bitrix_pipelines_sort ON bitrix_pipelines(sort);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_bitrix_pipelines_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_bitrix_pipelines_updated_at'
  ) THEN
    CREATE TRIGGER update_bitrix_pipelines_updated_at
      BEFORE UPDATE ON bitrix_pipelines
      FOR EACH ROW
      EXECUTE FUNCTION update_bitrix_pipelines_updated_at();
  END IF;
END $$;
