/*
  # Fix sync user role trigger for profiles without auth

  1. Changes
    - Modify sync_user_role_to_metadata function to handle profiles without auth users
    - Only update auth.users if the user exists
    - This allows creating profiles for collaborators without auth accounts
  
  2. Security
    - No security changes, just handling edge case
*/

-- Drop and recreate the function to handle profiles without auth users
CREATE OR REPLACE FUNCTION sync_user_role_to_metadata()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update auth.users if the user exists
  -- This allows profiles to be created without corresponding auth users
  UPDATE auth.users
  SET raw_app_meta_data = 
    COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    jsonb_build_object('user_role', NEW.role::text)
  WHERE id = NEW.id;
  
  -- Don't fail if user doesn't exist, just continue
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
