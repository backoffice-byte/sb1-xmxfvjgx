/*
  # Adicionar Campo detailed_criteria aos Itens de Monitoria

  ## Mudanças
  1. Alterações
    - Adiciona coluna `detailed_criteria` para critérios detalhados de avaliação
*/

-- Adicionar coluna detailed_criteria se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_items' AND column_name = 'detailed_criteria'
  ) THEN
    ALTER TABLE monitoring_items ADD COLUMN detailed_criteria text;
  END IF;
END $$;
