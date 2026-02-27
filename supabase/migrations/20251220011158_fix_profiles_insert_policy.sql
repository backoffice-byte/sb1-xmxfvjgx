/*
  # Fix profiles insert policy to allow admin inserts

  1. Changes
    - Drop existing admin insert policy that checks JWT
    - Create new admin insert policy that checks profiles table role
    - This allows admins to create new profiles for collaborators without auth
  
  2. Security
    - Still restricts inserts to authenticated admin users
    - Checks actual role from profiles table instead of JWT metadata
*/

-- Drop the old policy that checks JWT
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;

-- Create new policy that checks the profiles table for admin role
CREATE POLICY "Admins can insert profiles"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'administrador'
    )
  );
