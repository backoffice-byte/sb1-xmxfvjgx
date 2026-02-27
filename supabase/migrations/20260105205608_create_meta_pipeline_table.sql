/*
  # Create meta_pipeline table

  1. New Tables
    - `meta_pipeline`
      - `id` (uuid, primary key)
      - `pipeline_id` (text, unique, required)
      - `pipeline_nome` (text, required)
      - `meta_mensal` (integer, required)
      - `ritmo_esperado` (integer, required)
      - `created_at` (timestamp with time zone)
      - `updated_at` (timestamp with time zone)

  2. Security
    - Enable RLS on `meta_pipeline` table
    - Add policies for authenticated users to manage metas
*/

-- Create meta_pipeline table
CREATE TABLE IF NOT EXISTS meta_pipeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id text UNIQUE NOT NULL,
  pipeline_nome text NOT NULL,
  meta_mensal integer NOT NULL DEFAULT 80,
  ritmo_esperado integer NOT NULL DEFAULT 66,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE meta_pipeline ENABLE ROW LEVEL SECURITY;

-- Policies for meta_pipeline
CREATE POLICY "Authenticated users can view metas"
  ON meta_pipeline
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert metas"
  ON meta_pipeline
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update metas"
  ON meta_pipeline
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete metas"
  ON meta_pipeline
  FOR DELETE
  TO authenticated
  USING (true);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_meta_pipeline_pipeline_id ON meta_pipeline(pipeline_id);

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_meta_pipeline_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER meta_pipeline_updated_at
  BEFORE UPDATE ON meta_pipeline
  FOR EACH ROW
  EXECUTE FUNCTION update_meta_pipeline_updated_at();
