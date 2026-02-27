/*
  # Add Origin Field to Occurrences Table

  1. Changes
    - Add `origin` column to occurrences table
    - Allowed values: 'e-mail', 'ouvidoria', 'planilha_gp'
    - Default value: 'e-mail'
  
  2. Notes
    - This field tracks the source of the occurrence
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'occurrences' AND column_name = 'origin'
  ) THEN
    ALTER TABLE occurrences 
    ADD COLUMN origin text NOT NULL DEFAULT 'e-mail'
    CHECK (origin IN ('e-mail', 'ouvidoria', 'planilha_gp'));
  END IF;
END $$;