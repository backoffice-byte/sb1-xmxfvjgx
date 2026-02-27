/*
  # Adicionar campo de função e tornar campos obrigatórios

  ## Descrição
  Esta migração adiciona o campo de função (job_title) à tabela consultants
  e torna os campos job_title, department e product obrigatórios.

  ## Alterações
  
  ### 1. Tabela consultants
    - Adiciona coluna `job_title` (text, obrigatório) - Função exercida pelo colaborador
    - Atualiza coluna `department` para ser obrigatória - Departamento do colaborador
    - Atualiza coluna `product` para ser obrigatória - Produto atendido pela HAG
  
  ## Notas Importantes
  - Campos preenchidos com valores padrão para registros existentes
  - Estes campos são essenciais para:
    - Correta identificação do colaborador
    - Análises e filtros de qualidade
    - Auditoria e performance
    - Direcionamentos adequados nas tratativas
*/

-- Adicionar campo job_title com valor padrão temporário para registros existentes
ALTER TABLE consultants 
ADD COLUMN IF NOT EXISTS job_title text DEFAULT 'Consultor Educacional';

-- Atualizar registros existentes que não possuem department
UPDATE consultants 
SET department = 'Vendas'
WHERE department IS NULL;

-- Atualizar registros existentes que não possuem product
UPDATE consultants 
SET product = 'Geral'
WHERE product IS NULL;

-- Remover valor padrão e tornar job_title obrigatório
ALTER TABLE consultants 
ALTER COLUMN job_title DROP DEFAULT,
ALTER COLUMN job_title SET NOT NULL;

-- Tornar department obrigatório
ALTER TABLE consultants 
ALTER COLUMN department SET NOT NULL;

-- Tornar product obrigatório
ALTER TABLE consultants 
ALTER COLUMN product SET NOT NULL;

-- Adicionar comentários às colunas para documentação
COMMENT ON COLUMN consultants.job_title IS 'Função exercida pelo colaborador (ex: Consultor Educacional, Analista de Qualidade)';
COMMENT ON COLUMN consultants.department IS 'Departamento do colaborador (ex: Vendas, Qualidade, Supervisão)';
COMMENT ON COLUMN consultants.product IS 'Produto/marca atendido pela HAG (ex: Unicesumar, Uniasselvi, Uniftec)';
