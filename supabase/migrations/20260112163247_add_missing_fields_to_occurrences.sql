/*
  # Adicionar campos faltantes na tabela occurrences

  1. Alterações
    - Adiciona campo `origin` (origem da ocorrência: e-mail, ouvidoria, planilha_gp)
    - Adiciona campo `reason` (motivo/tipo da ocorrência)
    - Adiciona campo `supervisor_feedback` (solicitação de retorno do supervisor)

  2. Objetivo
    - Completar a estrutura da tabela occurrences com todos os campos necessários
    - Permitir rastreamento detalhado da origem e natureza das ocorrências
*/

DO $$
BEGIN
  -- Adicionar campo origin se não existir
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'occurrences' AND column_name = 'origin'
  ) THEN
    ALTER TABLE occurrences 
    ADD COLUMN origin text CHECK (origin IN ('e-mail', 'ouvidoria', 'planilha_gp'));
  END IF;

  -- Adicionar campo reason se não existir
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'occurrences' AND column_name = 'reason'
  ) THEN
    ALTER TABLE occurrences 
    ADD COLUMN reason text;
  END IF;

  -- Adicionar campo supervisor_feedback se não existir
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'occurrences' AND column_name = 'supervisor_feedback'
  ) THEN
    ALTER TABLE occurrences 
    ADD COLUMN supervisor_feedback text;
  END IF;
END $$;
