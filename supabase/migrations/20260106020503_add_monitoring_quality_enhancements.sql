/*
  # Melhorias no Sistema de Monitoria de Qualidade

  ## Mudanças

  1. Tabela monitoring_items
     - Adiciona `is_critical` para identificar falhas críticas
     - Adiciona `affects_eligibility` para indicar se afeta metas/ranking
  
  2. Tabela monitoring_forms
     - Adiciona `passing_score` para definir nota mínima de aprovação
     - Adiciona `passing_percentage` para definir percentual mínimo
     - Adiciona `automatic_messages` (jsonb) para armazenar frases automáticas
  
  3. Tabela monitoring_evaluations
     - Adiciona `automatic_message` para armazenar mensagem gerada
     - Adiciona `affects_bonus` para indicar se resultado afeta bonificações
  
  ## Segurança
  - Não altera políticas RLS existentes
*/

-- Adicionar campos em monitoring_items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_items' AND column_name = 'is_critical'
  ) THEN
    ALTER TABLE monitoring_items 
    ADD COLUMN is_critical boolean DEFAULT false NOT NULL;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_items' AND column_name = 'affects_eligibility'
  ) THEN
    ALTER TABLE monitoring_items 
    ADD COLUMN affects_eligibility boolean DEFAULT false NOT NULL;
  END IF;
END $$;

-- Adicionar campos em monitoring_forms
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_forms' AND column_name = 'passing_score'
  ) THEN
    ALTER TABLE monitoring_forms 
    ADD COLUMN passing_score decimal(10,2) DEFAULT 70.00;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_forms' AND column_name = 'passing_percentage'
  ) THEN
    ALTER TABLE monitoring_forms 
    ADD COLUMN passing_percentage decimal(5,2) DEFAULT 70.00;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_forms' AND column_name = 'automatic_messages'
  ) THEN
    ALTER TABLE monitoring_forms 
    ADD COLUMN automatic_messages jsonb DEFAULT '{"excellent": "Excelente aplicação dos critérios de qualidade.", "good": "Bom resultado, com oportunidades de melhoria.", "needs_improvement": "Necessário reforçar os critérios do manual de monitoria."}'::jsonb;
  END IF;
END $$;

-- Adicionar campos em monitoring_evaluations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'automatic_message'
  ) THEN
    ALTER TABLE monitoring_evaluations 
    ADD COLUMN automatic_message text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'monitoring_evaluations' AND column_name = 'affects_bonus'
  ) THEN
    ALTER TABLE monitoring_evaluations 
    ADD COLUMN affects_bonus boolean DEFAULT true NOT NULL;
  END IF;
END $$;

-- Atualizar mensagens automáticas padrão em todos os formulários
UPDATE monitoring_forms
SET automatic_messages = '{
  "excellent": "Excelente aplicação dos critérios de qualidade. Atendimento dentro do padrão HAG de excelência.",
  "good": "Bom resultado, com oportunidades de melhoria.",
  "needs_improvement": "Necessário reforçar os critérios do manual de monitoria. Atenção aos pontos sinalizados para evolução."
}'::jsonb
WHERE automatic_messages IS NULL;
