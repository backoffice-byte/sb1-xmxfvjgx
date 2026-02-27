/*
  # Sincronização de Departamentos/Produtos no Sistema

  ## Descrição
  Esta migração padroniza os valores de departamento/produto em todas as tabelas do sistema,
  garantindo consistência e integridade dos dados.

  ## Departamentos/Produtos Oficiais
  Os seguintes departamentos/produtos são oficialmente reconhecidos no sistema:
  1. Unicesumar Graduação
  2. Unicesumar Continuada
  3. Uninasselvi Graduação
  4. Uninasselvi Omnichat
  5. Integrado
  6. UniBF
  7. Fasul

  ## Alterações

  ### 1. Tabela consultants
    - Adiciona constraint de validação para o campo `product`
    - Atualiza valores antigos para os novos nomes padronizados
    - Remove constraint antiga se existir

  ### 2. Tabela trainings
    - Adiciona constraint de validação para o campo `product`
    - Atualiza valores antigos para os novos nomes padronizados
    - Remove constraint antiga se existir

  ### 3. Atualizações de Dados
    - Unicesumar → Unicesumar Graduação
    - Uniasselvi → Uninasselvi Graduação
    - Uniftec → UniBF
    - Geral → Integrado

  ## Notas Importantes
  - Valores NULL continuam permitidos onde aplicável
  - A constraint garante que apenas departamentos válidos sejam inseridos
  - Dados existentes são migrados automaticamente para os novos nomes
*/

-- Remover constraints antigas se existirem
ALTER TABLE consultants DROP CONSTRAINT IF EXISTS consultants_product_check;
ALTER TABLE trainings DROP CONSTRAINT IF EXISTS trainings_product_check;

-- Atualizar dados existentes na tabela consultants
UPDATE consultants 
SET product = CASE 
  WHEN product = 'Unicesumar' THEN 'Unicesumar Graduação'
  WHEN product = 'Uniasselvi' THEN 'Uninasselvi Graduação'
  WHEN product = 'Uniftec' THEN 'UniBF'
  WHEN product = 'Geral' THEN 'Integrado'
  ELSE product
END
WHERE product IS NOT NULL 
  AND product IN ('Unicesumar', 'Uniasselvi', 'Uniftec', 'Geral');

-- Atualizar dados existentes na tabela trainings
UPDATE trainings 
SET product = CASE 
  WHEN product = 'Unicesumar' THEN 'Unicesumar Graduação'
  WHEN product = 'Uniasselvi' THEN 'Uninasselvi Graduação'
  WHEN product = 'Uniftec' THEN 'UniBF'
  WHEN product = 'Geral' THEN 'Integrado'
  ELSE product
END
WHERE product IS NOT NULL 
  AND product IN ('Unicesumar', 'Uniasselvi', 'Uniftec', 'Geral');

-- Atualizar quaisquer outros valores não reconhecidos para NULL (serão definidos manualmente depois)
UPDATE consultants 
SET product = NULL
WHERE product IS NOT NULL 
  AND product NOT IN (
    'Unicesumar Graduação',
    'Unicesumar Continuada',
    'Uninasselvi Graduação',
    'Uninasselvi Omnichat',
    'Integrado',
    'UniBF',
    'Fasul'
  );

UPDATE trainings 
SET product = NULL
WHERE product IS NOT NULL 
  AND product NOT IN (
    'Unicesumar Graduação',
    'Unicesumar Continuada',
    'Uninasselvi Graduação',
    'Uninasselvi Omnichat',
    'Integrado',
    'UniBF',
    'Fasul'
  );

-- Adicionar constraint de validação para consultants
ALTER TABLE consultants 
ADD CONSTRAINT consultants_product_check 
CHECK (
  product IS NULL OR 
  product IN (
    'Unicesumar Graduação',
    'Unicesumar Continuada',
    'Uninasselvi Graduação',
    'Uninasselvi Omnichat',
    'Integrado',
    'UniBF',
    'Fasul'
  )
);

-- Adicionar constraint de validação para trainings
ALTER TABLE trainings 
ADD CONSTRAINT trainings_product_check 
CHECK (
  product IS NULL OR 
  product IN (
    'Unicesumar Graduação',
    'Unicesumar Continuada',
    'Uninasselvi Graduação',
    'Uninasselvi Omnichat',
    'Integrado',
    'UniBF',
    'Fasul'
  )
);

-- Atualizar comentários das colunas para documentação
COMMENT ON COLUMN consultants.product IS 
'Departamento/Produto atendido pelo consultor. Valores válidos: Unicesumar Graduação, Unicesumar Continuada, Uninasselvi Graduação, Uninasselvi Omnichat, Integrado, UniBF, Fasul';

COMMENT ON COLUMN trainings.product IS 
'Departamento/Produto ao qual o treinamento se aplica. NULL indica que o treinamento é para todos os produtos. Valores válidos: Unicesumar Graduação, Unicesumar Continuada, Uninasselvi Graduação, Uninasselvi Omnichat, Integrado, UniBF, Fasul';
