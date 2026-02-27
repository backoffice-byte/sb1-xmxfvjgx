/*
  # Fix Trainings RLS Policies

  1. Problem
    - Multiple conflicting RLS policies on trainings table
    - Old policies "Responsible can view their trainings" restricting access
    - Users cannot see trainings they didn't create

  2. Solution
    - Drop all existing policies
    - Create clean, simple policies:
      - SELECT: All authenticated users can view all trainings
      - INSERT: Supervisors, admins, and qualidade can create trainings
      - UPDATE: Admins and qualidade can update trainings
      - DELETE: Only admins can delete trainings

  3. Security
    - RLS enabled
    - All policies use JWT-based role checking
    - No recursion issues
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Responsible can view their trainings" ON public.trainings;
DROP POLICY IF EXISTS "Responsible can update their trainings" ON public.trainings;
DROP POLICY IF EXISTS "trainings_select" ON public.trainings;
DROP POLICY IF EXISTS "trainings_insert" ON public.trainings;
DROP POLICY IF EXISTS "trainings_update" ON public.trainings;
DROP POLICY IF EXISTS "trainings_delete" ON public.trainings;

-- Create clean policies

-- SELECT: All authenticated users can view all trainings
CREATE POLICY "trainings_select_all"
  ON public.trainings
  FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: Supervisors, admins, and qualidade can create
CREATE POLICY "trainings_insert_authorized"
  ON public.trainings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'role')::text IN ('supervisor', 'administrador', 'qualidade')
  );

-- UPDATE: Admins and qualidade can update
CREATE POLICY "trainings_update_authorized"
  ON public.trainings
  FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text IN ('administrador', 'qualidade')
  )
  WITH CHECK (
    (auth.jwt()->>'role')::text IN ('administrador', 'qualidade')
  );

-- DELETE: Only admins can delete
CREATE POLICY "trainings_delete_admin_only"
  ON public.trainings
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'administrador'
  );
