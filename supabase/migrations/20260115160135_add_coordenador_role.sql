/*
  # Add coordenador role to user_role enum

  1. Changes
    - Add 'coordenador' value to the user_role enum type
    - This role will have permissions similar to supervisor but may have additional coordination responsibilities
  
  2. Security
    - No RLS changes needed, existing policies will work with the new role
*/

-- Add coordenador to the user_role enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'coordenador';
