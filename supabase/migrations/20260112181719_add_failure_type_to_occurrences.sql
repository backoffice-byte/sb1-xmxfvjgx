/*
  # Add failure_type field to occurrences table

  1. Changes
    - Add `failure_type` column to `occurrences` table
    - Values: sistemica, operacional, comportamental, processo, infraestrutura, comunicacao, outros
    - Default: NULL (optional field)
  
  2. Notes
    - This field helps categorize the type of failure that caused the occurrence
    - Useful for root cause analysis and prevention strategies
*/

-- Add failure_type column
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'occurrences' AND column_name = 'failure_type'
  ) THEN
    ALTER TABLE occurrences 
    ADD COLUMN failure_type text CHECK (
      failure_type IN (
        'sistemica', 
        'operacional', 
        'comportamental', 
        'processo', 
        'infraestrutura', 
        'comunicacao', 
        'outros'
      )
    );
    
    COMMENT ON COLUMN occurrences.failure_type IS 'Tipo de falha que gerou a ocorrência';
  END IF;
END $$;
