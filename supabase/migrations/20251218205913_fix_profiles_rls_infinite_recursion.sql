/*
  # Fix Infinite Recursion in Profiles RLS Policies

  ## Problem
  The profiles table RLS policies were causing infinite recursion by querying
  the profiles table within the policy conditions.

  ## Solution
  - Drop the recursive policies
  - Create new policies that use auth.jwt() to access user role directly
  - Store role information in JWT metadata to avoid table lookups
  
  ## Changes
  1. Drop existing problematic policies
  2. Create non-recursive policies using JWT metadata
  3. Add trigger to sync role to auth.users metadata
*/

-- Drop existing recursive policies
DROP POLICY IF EXISTS "Supervisors and admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can manage profiles" ON profiles;

-- Create non-recursive policies
-- Supervisors and admins can view all profiles
CREATE POLICY "Supervisors and admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    (auth.jwt() ->> 'user_role')::text IN ('supervisor', 'administrador')
  );

-- Admins can insert profiles
CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'user_role')::text = 'administrador'
  );

-- Admins can delete profiles
CREATE POLICY "Admins can delete profiles"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() ->> 'user_role')::text = 'administrador'
  );

-- Function to sync profile role to auth.users metadata
CREATE OR REPLACE FUNCTION sync_user_role_to_metadata()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the user's raw_app_meta_data with their role
  UPDATE auth.users
  SET raw_app_meta_data = 
    COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    jsonb_build_object('user_role', NEW.role::text)
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to sync role on insert/update
DROP TRIGGER IF EXISTS sync_profile_role_on_change ON profiles;
CREATE TRIGGER sync_profile_role_on_change
  AFTER INSERT OR UPDATE OF role ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_user_role_to_metadata();

-- Update existing users' metadata with their current roles
UPDATE auth.users u
SET raw_app_meta_data = 
  COALESCE(raw_app_meta_data, '{}'::jsonb) || 
  jsonb_build_object('user_role', p.role::text)
FROM profiles p
WHERE u.id = p.id;