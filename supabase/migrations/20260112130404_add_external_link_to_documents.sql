/*
  # Add external link support to documents

  1. Changes
    - Add `external_link` column to store URLs (for surveys, external resources)
    - Make `file_path`, `file_size`, and `file_type` nullable (optional when using external links)
    - Add check constraint to ensure either file_path or external_link is provided

  2. Notes
    - This allows documents to be either uploaded files or external links
    - Useful for surveys, forms, and other external resources
*/

-- Add external_link column
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS external_link text;

-- Make file-related columns nullable
ALTER TABLE documents 
ALTER COLUMN file_path DROP NOT NULL,
ALTER COLUMN file_size DROP NOT NULL,
ALTER COLUMN file_type DROP NOT NULL;

-- Set defaults for nullable columns to prevent issues
ALTER TABLE documents 
ALTER COLUMN file_size SET DEFAULT 0;

ALTER TABLE documents 
ALTER COLUMN file_type SET DEFAULT '';

-- Add constraint to ensure either file_path or external_link is provided
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'documents_file_or_link_check'
  ) THEN
    ALTER TABLE documents 
    ADD CONSTRAINT documents_file_or_link_check 
    CHECK (
      (file_path IS NOT NULL AND file_path != '') 
      OR 
      (external_link IS NOT NULL AND external_link != '')
    );
  END IF;
END $$;