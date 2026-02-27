/*
  # Fix profiles RLS to allow viewing imported consultants

  1. Changes
    - Drop existing SELECT policies on profiles
    - Create new simplified policies that work for profiles with or without auth users
    - Admins and supervisors can view all profiles
    - Users can view their own profile
  
  2. Security
    - Maintains security while allowing imported profiles to be visible
    - Only authenticated admins/supervisors can see all profiles
*/

-- Drop existing SELECT policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Supervisors and admins can view all profiles" ON profiles;

-- Create new SELECT policy that works for all cases
CREATE POLICY "Users can view accessible profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    -- Users can view their own profile
    auth.uid() = id
    OR
    -- Admins and supervisors can view all profiles
    (auth.jwt() ->> 'user_role') IN ('administrador', 'supervisor')
  );

-- Fix INSERT policy to be simpler
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;

CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'user_role') = 'administrador'
  );
