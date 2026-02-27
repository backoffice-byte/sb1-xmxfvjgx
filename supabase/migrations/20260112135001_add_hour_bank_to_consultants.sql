/*
  # Add Hour Bank to Consultants

  1. Changes to `consultants` table
    - Add `hour_bank_balance` (numeric) - Saldo de banco de horas em minutos (pode ser positivo ou negativo)
    - Valores positivos = crédito (trabalhou mais)
    - Valores negativos = débito (trabalhou menos)

  2. Note
    - Mantém o campo `punctuality_score` existente para compatibilidade
    - Novo campo armazena em minutos para maior precisão
*/

-- Add hour bank balance field to consultants table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'hour_bank_balance'
  ) THEN
    ALTER TABLE consultants ADD COLUMN hour_bank_balance integer DEFAULT 0;
  END IF;
END $$;

-- Add comment to explain the field
COMMENT ON COLUMN consultants.hour_bank_balance IS 'Saldo do banco de horas em minutos. Positivo = crédito, Negativo = débito';
