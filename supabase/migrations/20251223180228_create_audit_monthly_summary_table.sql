/*
  # Create Audit Monthly Summary Table

  1. New Tables
    - `audit_monthly_summary`
      - `id` (uuid, primary key)
      - `product` (text) - produto (graduação, pós-graduação, etc)
      - `month` (date) - mês de referência
      - `total_audited` (integer) - total de vendas auditadas
      - `total_ok` (integer) - total de vendas OK
      - `total_inconsistencies` (integer) - total de inconsistências
      - `quality_issues` (integer) - problemas de qualidade
      - `errors` (integer) - erros gerais
      - `percent_ok` (decimal) - percentual OK
      - `percent_inconsistencies` (decimal) - percentual de inconsistências
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `imported_by` (uuid) - usuário que importou

  2. Security
    - Enable RLS on `audit_monthly_summary` table
    - Add policies for authenticated users to read
    - Add policies for supervisores/qualidade/administrador to insert/update
*/

CREATE TABLE IF NOT EXISTS audit_monthly_summary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  month date NOT NULL,
  total_audited integer DEFAULT 0,
  total_ok integer DEFAULT 0,
  total_inconsistencies integer DEFAULT 0,
  quality_issues integer DEFAULT 0,
  errors integer DEFAULT 0,
  percent_ok decimal(5,2) DEFAULT 0,
  percent_inconsistencies decimal(5,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  imported_by uuid REFERENCES profiles(id),
  UNIQUE(product, month)
);

ALTER TABLE audit_monthly_summary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view audit monthly summaries"
  ON audit_monthly_summary
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers can insert audit monthly summaries"
  ON audit_monthly_summary
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'qualidade', 'administrador')
    )
  );

CREATE POLICY "Managers can update audit monthly summaries"
  ON audit_monthly_summary
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'qualidade', 'administrador')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'qualidade', 'administrador')
    )
  );

CREATE POLICY "Managers can delete audit monthly summaries"
  ON audit_monthly_summary
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'qualidade', 'administrador')
    )
  );
