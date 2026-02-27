/*
  # Fix Trainings INSERT Policy

  1. Changes
    - Update INSERT policy for trainings table to allow all authenticated users
    - This prevents RLS errors when creating trainings
    - Keep UPDATE/DELETE policies restricted to authorized roles
  
  2. Security
    - Maintains RLS enabled
    - Only INSERT is opened to all authenticated users
    - UPDATE and DELETE remain restricted
*/

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "trainings_insert_authorized" ON trainings;

-- Create new INSERT policy for all authenticated users
CREATE POLICY "trainings_insert_all_authenticated"
  ON trainings
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
