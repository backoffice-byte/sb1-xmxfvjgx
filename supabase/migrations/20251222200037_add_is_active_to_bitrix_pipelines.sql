/*
  # Add is_active field to bitrix_pipelines table

  1. Changes
    - Add `is_active` (boolean) column to `bitrix_pipelines` table
    - Default value is `true` (active)
    - This field controls which pipelines are displayed by default
  
  2. Notes
    - Existing pipelines will be set to active by default
    - Administrators can toggle this field to hide/show pipelines
*/

-- Add is_active column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bitrix_pipelines' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE bitrix_pipelines ADD COLUMN is_active boolean DEFAULT true;
  END IF;
END $$;

-- Update existing records to be active by default
UPDATE bitrix_pipelines SET is_active = true WHERE is_active IS NULL;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_bitrix_pipelines_is_active ON bitrix_pipelines(is_active);
