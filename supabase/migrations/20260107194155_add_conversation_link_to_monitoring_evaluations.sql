/*
  # Adicionar campo de link da conversa nas avaliações de monitoria

  1. Alterações
    - Adiciona coluna `conversation_link` na tabela `monitoring_evaluations`
      - `conversation_link` (text, opcional) - Link da conversa avaliada no atendimento
  
  2. Detalhes
    - Permite que cada avaliação de monitoria tenha um link da conversa/atendimento avaliado
    - Campo opcional para não impactar avaliações existentes
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_evaluations' 
    AND column_name = 'conversation_link'
  ) THEN
    ALTER TABLE monitoring_evaluations 
    ADD COLUMN conversation_link text;
  END IF;
END $$;
