/*
  # Remove foreign key constraint from profiles to auth.users

  1. Changes
    - Drop profiles_id_fkey constraint
    - This allows creating profiles without corresponding auth users
    - Enables importing collaborators without authentication
  
  2. Security
    - Profiles can now exist independently of auth users
    - RLS policies still protect data access
    - Only admins can create profiles per existing policies
*/

-- Drop the foreign key constraint that requires profiles.id to exist in auth.users
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_id_fkey;
