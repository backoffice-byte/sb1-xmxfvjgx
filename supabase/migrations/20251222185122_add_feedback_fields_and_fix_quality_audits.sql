/*
  # Adicionar Campos de Feedback e Corrigir quality_audits

  ## Problema
  1. O código frontend espera um campo `feedback` mas a tabela tem `notes`
  2. Falta campo para tipo de feedback (corretivo, construtivo, rotina)
  3. Falta campo para anexo de arquivo

  ## Solução
  1. Adicionar coluna `feedback` para compatibilidade com o frontend
  2. Adicionar enum `feedback_type_enum` com valores: corretivo, construtivo, rotina
  3. Adicionar coluna `feedback_type` na tabela quality_audits
  4. Adicionar coluna `attachment_url` para armazenar URL do arquivo anexado

  ## Notas
  - Mantemos `notes` para não quebrar possíveis referências existentes
  - O campo `feedback` será a nova forma padrão de armazenar feedback textual
*/

-- Criar enum para tipo de feedback
DO $$ BEGIN
  CREATE TYPE feedback_type_enum AS ENUM ('corretivo', 'construtivo', 'rotina');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Adicionar coluna feedback se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'feedback'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN feedback text;
  END IF;
END $$;

-- Adicionar coluna feedback_type se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'feedback_type'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN feedback_type feedback_type_enum;
  END IF;
END $$;

-- Adicionar coluna attachment_url se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'attachment_url'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN attachment_url text;
  END IF;
END $$;

-- Copiar dados de notes para feedback se feedback estiver vazio
UPDATE quality_audits
SET feedback = notes
WHERE feedback IS NULL AND notes IS NOT NULL;
