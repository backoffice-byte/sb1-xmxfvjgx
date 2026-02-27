/*
  # Fix quality_audits RLS policies to use correct JWT path

  1. Changes
    - Update all policies to use `auth.jwt() -> 'user_metadata' ->> 'role'` instead of `auth.jwt() ->> 'role'`
    - This fixes the RLS policies to correctly read the role from the JWT token
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Auditors can insert feedbacks and warnings" ON quality_audits;
DROP POLICY IF EXISTS "Supervisors and admins can view all audits" ON quality_audits;
DROP POLICY IF EXISTS "Admins can delete audits" ON quality_audits;

-- Recreate policies with correct JWT path
CREATE POLICY "Auditors can insert feedbacks and warnings"
  ON quality_audits
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('avaliador', 'supervisor', 'administrador')
    AND auditor_id = auth.uid()
  );

CREATE POLICY "Supervisors and admins can view all audits"
  ON quality_audits
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('supervisor', 'administrador', 'avaliador')
  );

CREATE POLICY "Admins can delete audits"
  ON quality_audits
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'administrador'
  );