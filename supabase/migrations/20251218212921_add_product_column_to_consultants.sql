/*
  # Add product column to consultants table

  1. Changes
    - Add `product` column to `consultants` table to store product/vertical information
    - Column is optional (nullable) as not all consultants may have a specific product assigned

  2. Notes
    - Existing consultants will have NULL values for product by default
    - This can be updated via the import Excel feature or manually
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'product'
  ) THEN
    ALTER TABLE consultants ADD COLUMN product text;
  END IF;
END $$;
