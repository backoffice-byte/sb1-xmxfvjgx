/*
  # Fix Profiles Infinite Recursion

  1. Problem
    - Current RLS policies cause infinite recursion when checking user role
    - Policy checks profiles table, which triggers the same policy again
  
  2. Solution
    - Create a security definer function to safely check user role
    - Use this function in policies to avoid recursion
    - Function runs with elevated privileges and bypasses RLS
  
  3. Security
    - Function is secure and only returns current user's role
    - Maintains all security while fixing recursion issue
*/

-- Create a security definer function to get user role without recursion
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN (
    SELECT role
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1
  );
END;
$$;

-- Drop all existing policies
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view accessible profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Supervisors and admins can view all profiles" ON profiles;

-- Recreate policies using the security definer function
CREATE POLICY "Users can view own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Supervisors and admins can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (get_my_role() IN ('supervisor', 'administrador'));

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can insert profiles"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (get_my_role() = 'administrador');

CREATE POLICY "Admins can delete profiles"
  ON profiles
  FOR DELETE
  TO authenticated
  USING (get_my_role() = 'administrador');
