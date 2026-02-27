/*
  # Adicionar form_id à tabela monitoring_evaluations

  ## Mudanças
  1. Estrutura
    - Adiciona coluna `form_id` referenciando monitoring_forms
    - Cria índice para melhor performance
  
  ## Notas
  - Esta coluna é necessária para vincular avaliações aos formulários corretos
*/

-- Adicionar coluna form_id se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'form_id'
  ) THEN
    ALTER TABLE monitoring_evaluations 
    ADD COLUMN form_id uuid REFERENCES monitoring_forms(id) ON DELETE CASCADE;
    
    -- Criar índice
    CREATE INDEX idx_monitoring_evaluations_form ON monitoring_evaluations(form_id);
  END IF;
END $$;
