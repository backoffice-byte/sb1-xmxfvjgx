/*
  # Fix Profiles RLS Policies for Imports

  1. Changes
    - Drop existing INSERT policy that checks JWT
    - Create new INSERT policy that checks the profiles table directly
    - This allows administrators to import collaborators via Excel and Bitrix24
  
  2. Security
    - Only administrators (with role='administrador' in profiles table) can insert profiles
    - Maintains security while enabling import functionality
*/

-- Drop the old INSERT policy that checks JWT
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;

-- Create new INSERT policy that checks profiles table
CREATE POLICY "Admins can insert profiles"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'administrador'
    )
  );

-- Drop and recreate DELETE policy to use profiles table instead of JWT
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;

CREATE POLICY "Admins can delete profiles"
  ON profiles
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'administrador'
    )
  );

-- Drop and recreate SELECT policy to use profiles table instead of JWT
DROP POLICY IF EXISTS "Users can view accessible profiles" ON profiles;

CREATE POLICY "Users can view accessible profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('administrador', 'supervisor')
    )
  );
