/*
  # Allow null profile_id in consultants table
  
  1. Changes
    - Make profile_id nullable in consultants table
    - This allows importing collaborators from Bitrix who don't have a user account yet
  
  2. Notes
    - Collaborators without email or user account will have profile_id = NULL
    - They can be linked to a profile later when they create an account
*/

-- Make profile_id nullable
ALTER TABLE consultants ALTER COLUMN profile_id DROP NOT NULL;