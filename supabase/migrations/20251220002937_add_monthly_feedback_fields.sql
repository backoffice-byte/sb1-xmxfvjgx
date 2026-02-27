/*
  # Adicionar campos de feedback mensal estruturado

  1. Alterações
    - Adicionar coluna `positive_point` (ponto positivo) na tabela `quality_audits`
    - Adicionar coluna `improvement_point` (ponto de melhoria) na tabela `quality_audits`
    - Adicionar coluna `action_plan` (plano de ação) na tabela `quality_audits`
    - Adicionar coluna `deadline` (prazo) na tabela `quality_audits`
    - Adicionar coluna `month_year` (mês/ano) na tabela `quality_audits` para controle mensal
    - Criar índice composto para garantir unicidade de feedback mensal por consultor
    - Criar constraint único para 1 feedback mensal por consultor
  
  2. Notas Importantes
    - Os campos são opcionais para manter compatibilidade com feedbacks, advertências e sugestões existentes
    - A constraint de unicidade só se aplica quando month_year está preenchido
    - Isso permite tanto o sistema de feedback estruturado quanto o sistema de comunicações gerais
  
  3. Segurança
    - Nenhuma alteração nas políticas RLS existentes
    - Campos seguem as mesmas regras de acesso da tabela
*/

-- Adicionar novos campos opcionais para feedback mensal estruturado
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'positive_point'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN positive_point text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'improvement_point'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN improvement_point text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'action_plan'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN action_plan text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'deadline'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN deadline date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quality_audits' AND column_name = 'month_year'
  ) THEN
    ALTER TABLE quality_audits ADD COLUMN month_year text;
  END IF;
END $$;

-- Criar índice para melhorar performance de consultas mensais
CREATE INDEX IF NOT EXISTS quality_audits_month_year_idx ON quality_audits(month_year);

-- Criar constraint único para garantir apenas 1 feedback mensal por consultor
-- Usa partial unique index para permitir múltiplos registros quando month_year é NULL
DROP INDEX IF EXISTS quality_audits_consultant_month_unique;
CREATE UNIQUE INDEX quality_audits_consultant_month_unique 
  ON quality_audits(consultant_id, month_year) 
  WHERE month_year IS NOT NULL AND type = 'feedback';