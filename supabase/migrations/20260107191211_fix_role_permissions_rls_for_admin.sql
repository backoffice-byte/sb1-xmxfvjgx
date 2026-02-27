/*
  # Fix Role Permissions RLS for Admin Access

  1. Changes
    - Drop existing restrictive policies on role_permissions table
    - Create new policies that allow administrators to:
      - View ALL permissions (not just their own)
      - Insert, update, and delete any permission
    - Non-admin users can only view their own role's permissions

  2. Security
    - Only administrators can modify permissions
    - Regular users can only view permissions relevant to their role
*/

-- Drop existing policies
DROP POLICY IF EXISTS "role_permissions_select" ON role_permissions;
DROP POLICY IF EXISTS "role_permissions_insert" ON role_permissions;
DROP POLICY IF EXISTS "role_permissions_update" ON role_permissions;
DROP POLICY IF EXISTS "role_permissions_delete" ON role_permissions;

-- Create new policies

-- Administrators can view ALL permissions
-- Regular users can only view their own role's permissions
CREATE POLICY "role_permissions_select"
  ON role_permissions
  FOR SELECT
  TO authenticated
  USING (
    get_user_role() = 'administrador' 
    OR (role)::text = get_user_role()
  );

-- Only administrators can insert permissions
CREATE POLICY "role_permissions_insert"
  ON role_permissions
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() = 'administrador');

-- Only administrators can update permissions
CREATE POLICY "role_permissions_update"
  ON role_permissions
  FOR UPDATE
  TO authenticated
  USING (get_user_role() = 'administrador')
  WITH CHECK (get_user_role() = 'administrador');

-- Only administrators can delete permissions
CREATE POLICY "role_permissions_delete"
  ON role_permissions
  FOR DELETE
  TO authenticated
  USING (get_user_role() = 'administrador');
