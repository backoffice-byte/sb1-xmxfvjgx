/*
  # Fix Trainings Delete Policy

  1. Problem
    - Current DELETE policy only allows 'administrador' role
    - Frontend allows 'supervisor' and 'qualidade' roles to delete trainings
    - Users get permission error when trying to delete

  2. Solution
    - Update DELETE policy to allow supervisor, qualidade, and administrador
    - Align database permissions with frontend interface

  3. Security
    - RLS remains enabled
    - Only authorized roles can delete
    - JWT-based role checking
*/

-- Drop existing delete policy
DROP POLICY IF EXISTS "trainings_delete_admin_only" ON public.trainings;

-- Create new delete policy allowing supervisors, qualidade, and admins
CREATE POLICY "trainings_delete_authorized"
  ON public.trainings
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text IN ('supervisor', 'administrador', 'qualidade')
  );
