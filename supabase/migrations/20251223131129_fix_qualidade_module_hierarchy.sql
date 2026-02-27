/*
  # Corrigir hierarquia do módulo Qualidade

  1. Alterações
    - Corrigir o módulo que foi incorretamente atualizado
    - Criar estrutura correta: Qualidade (pai) -> Mentorias e Ocorrências (filhos)
    - Remover auto-referência incorreta

  2. Estrutura Final
    - Qualidade (módulo pai sem rota própria, apenas dropdown)
    - ├── Mentorias (/mentorias)
    - └── Ocorrências (/ocorrencias)
*/

-- Primeiro, vamos corrigir o módulo que está com parent_module_id apontando para si mesmo
UPDATE system_modules
SET 
  parent_module_id = NULL,
  module_key = 'qualidade',
  module_name = 'Qualidade',
  module_path = '/qualidade-placeholder'
WHERE id = '6eb68489-9bea-416d-b24a-ae7bb617a5c6';

-- Agora vamos criar o submódulo Mentorias como filho de Qualidade
INSERT INTO system_modules (
  module_key,
  module_name,
  module_path,
  module_icon,
  category,
  display_order,
  is_active,
  description,
  parent_module_id
)
VALUES (
  'qualidade-mentorias',
  'Mentorias',
  '/mentorias',
  'UserCog',
  'navegacao',
  1,
  true,
  'Sessões de mentoria e acompanhamento',
  '6eb68489-9bea-416d-b24a-ae7bb617a5c6'
)
ON CONFLICT (module_key) DO UPDATE
SET 
  parent_module_id = '6eb68489-9bea-416d-b24a-ae7bb617a5c6',
  display_order = 1;

-- Garantir que Ocorrências está como filho de Qualidade
UPDATE system_modules
SET 
  parent_module_id = '6eb68489-9bea-416d-b24a-ae7bb617a5c6',
  display_order = 2
WHERE module_key = 'ocorrencias';