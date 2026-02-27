/*
  # Fix Trainings Delete Policy - JWT Path

  1. Problem
    - DELETE policy uses wrong JWT path: auth.jwt()->>'role'
    - Should use: auth.jwt() -> 'app_metadata' ->> 'role'
    - Role is stored in app_metadata, not at root level

  2. Solution
    - Update DELETE policy to use correct JWT path
    - Align with other policies in the system

  3. Security
    - RLS remains enabled
    - Only authorized roles can delete
    - Correct JWT-based role checking
*/

-- Drop existing delete policy
DROP POLICY IF EXISTS "trainings_delete_authorized" ON public.trainings;

-- Create new delete policy with correct JWT path
CREATE POLICY "trainings_delete_authorized"
  ON public.trainings
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('supervisor', 'administrador', 'qualidade')
  );
