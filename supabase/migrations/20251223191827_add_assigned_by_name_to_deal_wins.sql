/*
  # Adicionar nome do responsável aos negócios ganhos

  1. Alterações
    - Adiciona coluna `assigned_by_name` à tabela `deal_wins`
    - Esta coluna armazena o nome completo do responsável do Bitrix
    - Permite valores padrão para casos onde o responsável não é encontrado
  
  2. Objetivo
    - Eliminar a necessidade de joins complexos para exibir o nome do responsável
    - Seguir a estrutura do script do Google Sheets que armazena o nome diretamente
*/

-- Adicionar coluna para nome do responsável
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deal_wins' AND column_name = 'assigned_by_name'
  ) THEN
    ALTER TABLE deal_wins
    ADD COLUMN assigned_by_name text DEFAULT 'RESPONSÁVEL NÃO ENCONTRADO';
  END IF;
END $$;
