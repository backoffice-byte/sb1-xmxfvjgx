/*
  # Create Deal Distributions Table

  1. New Tables
    - `deal_distributions`
      - `id` (uuid, primary key)
      - `consultant_id` (uuid) - ID from v_collaborators view
      - `consultant_name` (text)
      - `total_deals` (integer) - Total number of deals to distribute
      - `successful` (integer, default 0) - Successfully distributed deals
      - `errors` (integer, default 0) - Failed distributions
      - `status` (text) - processing, completed, failed
      - `logs` (jsonb) - Detailed logs of distribution process
      - `created_at` (timestamptz)
      - `created_by` (uuid, reference to profiles)

  2. Security
    - Enable RLS on `deal_distributions` table
    - Add policies for authenticated users to create and view distributions
    - Restrict access based on user role
*/

CREATE TABLE IF NOT EXISTS deal_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL,
  consultant_name text NOT NULL,
  total_deals integer NOT NULL DEFAULT 0,
  successful integer DEFAULT 0,
  errors integer DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  logs jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) DEFAULT auth.uid()
);

ALTER TABLE deal_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can insert distributions"
  ON deal_distributions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can view own distributions"
  ON deal_distributions FOR SELECT
  TO authenticated
  USING (
    auth.uid() = created_by
    OR (auth.jwt()->>'role')::text IN ('administrador', 'supervisor')
  );

CREATE POLICY "Users can update own distributions"
  ON deal_distributions FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE INDEX idx_deal_distributions_consultant ON deal_distributions(consultant_id);
CREATE INDEX idx_deal_distributions_created_by ON deal_distributions(created_by);
CREATE INDEX idx_deal_distributions_created_at ON deal_distributions(created_at DESC);
