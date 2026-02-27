/*
  # Adicionar form_id à tabela monitoring_categories

  ## Mudanças
  1. Alterações
    - Adiciona coluna form_id com foreign key para monitoring_forms
*/

-- Adicionar coluna form_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_categories' AND column_name = 'form_id'
  ) THEN
    ALTER TABLE monitoring_categories ADD COLUMN form_id uuid REFERENCES monitoring_forms(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Criar índice
CREATE INDEX IF NOT EXISTS idx_monitoring_categories_form_id ON monitoring_categories(form_id);
