/*
  # Fix get_user_role function to properly read role from JWT
  
  1. Problem
    - Current function only checks user_metadata -> role
    - Need to check multiple JWT paths for role
    - Also check app_metadata for user_role field
    
  2. Solution
    - Update function to check both user_metadata and app_metadata
    - Use COALESCE to try multiple paths in order
    - Default to 'consultor' if nothing found
*/

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    (auth.jwt() -> 'app_metadata' ->> 'user_role'),
    (auth.jwt() -> 'app_metadata' ->> 'role'),
    'consultor'
  )::text;
$$;