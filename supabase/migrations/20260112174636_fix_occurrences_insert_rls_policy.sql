/*
  # Fix Occurrences INSERT RLS Policy

  1. Changes
    - Drop existing INSERT policy that uses get_user_role()
    - Create new INSERT policy that checks JWT directly
    - This ensures that users with supervisor, qualidade, or administrador roles can insert occurrences
  
  2. Security
    - Maintains role-based access control
    - Uses JWT metadata for authentication
    - More reliable than function-based checks
*/

-- Drop existing INSERT policy
DROP POLICY IF EXISTS occurrences_insert ON occurrences;

-- Create new INSERT policy using JWT directly
CREATE POLICY "occurrences_insert"
  ON occurrences
  FOR INSERT
  TO authenticated
  WITH CHECK (
    COALESCE(
      (auth.jwt() -> 'user_metadata' ->> 'role'),
      (auth.jwt() -> 'app_metadata' ->> 'user_role'),
      (auth.jwt() -> 'app_metadata' ->> 'role'),
      'consultor'
    ) IN ('supervisor', 'administrador', 'qualidade')
  );
