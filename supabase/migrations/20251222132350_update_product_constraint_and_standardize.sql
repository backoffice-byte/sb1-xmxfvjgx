/*
  # Update Product Constraint and Standardize Values

  1. Changes
    - Removes old product constraint that limits to 7 old values
    - Adds new product constraint with 14 standardized product names
    - Updates existing consultant records to use new standardized format
    
  2. New Product Values
    - UniBF – Cobrança
    - UniBF – Captação
    - Integrado – Presencial
    - Integrado – Semipresencial
    - Integrado – EAD
    - Integrado – Medicina
    - Unicesumar – Graduação
    - Unicesumar – Continuada
    - Uniasselvi – Graduação
    - Uniasselvi – Continuada
    - FASUL – Pós-Graduação / Graduação
    - Agredu
    - Unifatecie
    - Facunicamps – Pós-Graduação
    
  3. Notes
    - Uses proper em-dash (–) character
    - Maps old department values to new product format
    - Ensures data integrity during migration
*/

-- Step 1: Drop the old constraint
ALTER TABLE consultants DROP CONSTRAINT IF EXISTS consultants_product_check;

-- Step 2: Update existing data to new standardized format based on department field
UPDATE consultants
SET product = CASE 
  WHEN department ILIKE '%Integrado Presencial%' THEN 'Integrado – Presencial'
  WHEN department ILIKE '%UniCesumar Graduação%' OR department ILIKE '%Unicesumar Graduação%' THEN 'Unicesumar – Graduação'
  WHEN department ILIKE '%UniCesumar Continuada%' OR department ILIKE '%Unicesumar Continuada%' THEN 'Unicesumar – Continuada'
  WHEN department ILIKE '%Uniasselvi Graduação%' THEN 'Uniasselvi – Graduação'
  WHEN department ILIKE '%Uniasselvi Continuada%' THEN 'Uniasselvi – Continuada'
  WHEN department ILIKE '%UniBF Graduação%' THEN 'UniBF – Captação'
  WHEN department ILIKE '%UniBF Pós%' THEN 'UniBF – Cobrança'
  WHEN department ILIKE '%Unicesumar Profissionalizante%' THEN 'Unicesumar – Continuada'
  WHEN department ILIKE '%Unicesumar Técnico%' THEN 'Unicesumar – Continuada'
  WHEN product = 'Unicesumar Graduação' THEN 'Unicesumar – Graduação'
  WHEN product = 'Integrado' THEN 'Integrado – Presencial'
  ELSE product
END
WHERE product IS NOT NULL OR department IS NOT NULL;

-- Step 3: Add new constraint with standardized values
ALTER TABLE consultants ADD CONSTRAINT consultants_product_check 
CHECK (
  product IS NULL OR 
  product IN (
    'UniBF – Cobrança',
    'UniBF – Captação',
    'Integrado – Presencial',
    'Integrado – Semipresencial',
    'Integrado – EAD',
    'Integrado – Medicina',
    'Unicesumar – Graduação',
    'Unicesumar – Continuada',
    'Uniasselvi – Graduação',
    'Uniasselvi – Continuada',
    'FASUL – Pós-Graduação / Graduação',
    'Agredu',
    'Unifatecie',
    'Facunicamps – Pós-Graduação'
  )
);
