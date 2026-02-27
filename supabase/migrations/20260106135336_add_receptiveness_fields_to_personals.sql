/*
  # Add Receptiveness Fields to Personals Table

  1. Changes
    - Add `receptiveness_level` (text) - Grau de receptividade: baixa, média, alta
    - Add `receptiveness_notes` (text, nullable) - Observações sobre a receptividade

  2. Notes
    - These fields will be used to track consultant receptiveness during personal meetings
    - The `receptiveness_level` should contain: 'baixa', 'media', or 'alta'
    - The `receptiveness_notes` is optional and can contain additional observations
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'personals' AND column_name = 'receptiveness_level'
  ) THEN
    ALTER TABLE personals ADD COLUMN receptiveness_level text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'personals' AND column_name = 'receptiveness_notes'
  ) THEN
    ALTER TABLE personals ADD COLUMN receptiveness_notes text;
  END IF;
END $$;
