/*
  # Add observations field to trainings

  1. Changes
    - Add `observations` text field to trainings table for notes and comments
    - Field is optional and can store detailed observations about the training

  2. Security
    - No RLS changes needed - inherits existing policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainings' AND column_name = 'observations'
  ) THEN
    ALTER TABLE trainings ADD COLUMN observations text;
  END IF;
END $$;