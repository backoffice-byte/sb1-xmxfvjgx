/*
  # Corrigir tabela monitoring_evaluations

  1. Alterações
    - Atualizar campo 'status' para aceitar os valores corretos: 'aprovado', 'reprovado', 'em_revisao'
    - Adicionar campo 'automatic_message' para armazenar a mensagem automática gerada
    - Adicionar campo 'affects_bonus' para indicar se a avaliação afeta bônus
    
  2. Motivo
    - O código estava enviando valores de status ('aprovado', 'reprovado', 'em_revisao') que não eram aceitos pela constraint CHECK
    - Faltavam campos que o código está tentando salvar (automatic_message, affects_bonus)
*/

-- Remover a constraint antiga de status
DO $$ 
BEGIN
  ALTER TABLE monitoring_evaluations DROP CONSTRAINT IF EXISTS monitoring_evaluations_status_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Adicionar novos campos se não existirem
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'automatic_message'
  ) THEN
    ALTER TABLE monitoring_evaluations ADD COLUMN automatic_message text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'affects_bonus'
  ) THEN
    ALTER TABLE monitoring_evaluations ADD COLUMN affects_bonus boolean DEFAULT false;
  END IF;
END $$;

-- Atualizar valores antigos para os novos
UPDATE monitoring_evaluations SET status = 'aprovado' WHERE status = 'concluida';

-- Adicionar a nova constraint com os valores corretos
ALTER TABLE monitoring_evaluations 
  ADD CONSTRAINT monitoring_evaluations_status_check 
  CHECK (status IN ('aprovado', 'reprovado', 'em_revisao'));

-- Alterar o valor default
ALTER TABLE monitoring_evaluations 
  ALTER COLUMN status SET DEFAULT 'em_revisao';