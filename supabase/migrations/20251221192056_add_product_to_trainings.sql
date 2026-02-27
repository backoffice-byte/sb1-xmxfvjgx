/*
  # Add product field to trainings table

  1. Changes
    - Add `product` column to `trainings` table
      - Allows filtering trainings by product (Unicesumar, Uniasselvi, Uniftec)
      - Can be NULL for trainings that apply to all products
  
  2. Notes
    - This enables product-specific training filtering
    - NULL values mean the training applies to all products
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainings' AND column_name = 'product'
  ) THEN
    ALTER TABLE trainings ADD COLUMN product text;
  END IF;
END $$;
