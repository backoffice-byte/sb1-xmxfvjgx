/*
  # Add Bitrix ID to Consultants Table

  1. Changes
    - Add `bitrix_id` column to `consultants` table for syncing with Bitrix24
    - Make it unique to prevent duplicate entries

  2. Purpose
    - Enable synchronization of consultant data from Bitrix24
    - Track which consultants are linked to Bitrix users
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'bitrix_id'
  ) THEN
    ALTER TABLE consultants ADD COLUMN bitrix_id text;
    CREATE UNIQUE INDEX IF NOT EXISTS consultants_bitrix_id_unique ON consultants(bitrix_id) WHERE bitrix_id IS NOT NULL;
  END IF;
END $$;
