/*
  # Fix Trainings UPDATE Policy

  1. Changes
    - Update UPDATE policy for trainings table to allow all authenticated users
    - This prevents RLS errors when updating trainings (status, observations)
    - Keep DELETE policy restricted to admin only
  
  2. Security
    - Maintains RLS enabled
    - UPDATE opened to all authenticated users
    - DELETE remains restricted to administrators
*/

-- Drop existing UPDATE policy
DROP POLICY IF EXISTS "trainings_update_authorized" ON trainings;

-- Create new UPDATE policy for all authenticated users
CREATE POLICY "trainings_update_all_authenticated"
  ON trainings
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
