/*
  # Fix Audits RLS Policies - Restore Access
  
  ## Problem
  Previous migration removed all audits RLS policies without creating replacements,
  blocking ALL users from viewing audit records.
  
  ## Solution
  Create comprehensive RLS policies for audits table:
  - **SELECT**: Qualidade, Administrador, Supervisor can view all audits
  - **SELECT**: Consultores can view their own audits
  - **INSERT**: Anonymous allowed (for Bitrix imports), Qualidade/Admin for manual creation
  - **UPDATE**: Qualidade, Administrador, Supervisor can update audits
  - **DELETE**: Only Administrador can delete audits
  
  ## Security
  - Enable RLS on audits table
  - Restrictive policies based on user role
  - Allow anonymous INSERT for external integrations (Bitrix)
*/

-- Ensure RLS is enabled
ALTER TABLE audits ENABLE ROW LEVEL SECURITY;

-- SELECT Policies
CREATE POLICY "audits_select_qualidade_admin_supervisor"
  ON audits
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador', 'supervisor')
    )
  );

CREATE POLICY "audits_select_consultor_own"
  ON audits
  FOR SELECT
  TO authenticated
  USING (
    consultor IN (
      SELECT full_name
      FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'consultor'
    )
  );

-- INSERT Policies
CREATE POLICY "audits_insert_anonymous"
  ON audits
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "audits_insert_authenticated"
  ON audits
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador', 'supervisor')
    )
  );

-- UPDATE Policies
CREATE POLICY "audits_update_qualidade_admin_supervisor"
  ON audits
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador', 'supervisor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador', 'supervisor')
    )
  );

-- DELETE Policies
CREATE POLICY "audits_delete_admin_only"
  ON audits
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );
