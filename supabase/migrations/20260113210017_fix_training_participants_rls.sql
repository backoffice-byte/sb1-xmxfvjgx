/*
  # Fix training_participants RLS policies

  1. Changes
    - Drop existing policies on training_participants
    - Create new policies that allow authenticated users to:
      - SELECT all participant records
      - INSERT new participant records
      - UPDATE participant records (attendance status)
      - DELETE participant records

  2. Security
    - All authenticated users can manage training participants
    - This allows supervisors and admins to add/remove participants from trainings
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own training participations" ON public.training_participants;
DROP POLICY IF EXISTS "Responsible can manage participants" ON public.training_participants;

-- Create new policies for authenticated users
CREATE POLICY "Authenticated users can view training participants"
  ON training_participants FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert training participants"
  ON training_participants FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update training participants"
  ON training_participants FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete training participants"
  ON training_participants FOR DELETE
  TO authenticated
  USING (true);