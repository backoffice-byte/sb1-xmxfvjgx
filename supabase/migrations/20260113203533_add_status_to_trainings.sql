/*
  # Adicionar campo de status à tabela trainings

  1. Alterações
    - Adiciona coluna `status` à tabela `trainings`
    - Valores possíveis: 'pendente' ou 'concluido'
    - Valor padrão: 'pendente'
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'trainings' AND column_name = 'status'
  ) THEN
    ALTER TABLE trainings ADD COLUMN status text DEFAULT 'pendente' CHECK (status IN ('pendente', 'concluido'));
  END IF;
END $$;