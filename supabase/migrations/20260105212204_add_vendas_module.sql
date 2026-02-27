/*
  # Adicionar Módulo de Vendas
  
  ## Descrição
  Adiciona o módulo "Vendas" ao sistema de navegação.
  
  ## Mudanças
  
  1. Novo Módulo
    - Adiciona módulo "Vendas" à tabela `system_modules`
    - Ícone: TrendingUp
    - Categoria: navegacao
    - Caminho: /vendas
  
  2. Permissões
    - Supervisores: acesso completo
    - Administradores: acesso completo
    - Qualidade: sem acesso
    - Consultores: sem acesso
    - Avaliadores: sem acesso
*/

-- Inserir módulo de Vendas
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, description)
VALUES ('vendas', 'Vendas', '/vendas', 'TrendingUp', 'navegacao', 4, 'Acompanhamento de vendas e resultados')
ON CONFLICT (module_key) DO UPDATE
SET 
  module_name = EXCLUDED.module_name,
  module_path = EXCLUDED.module_path,
  module_icon = EXCLUDED.module_icon,
  category = EXCLUDED.category,
  display_order = EXCLUDED.display_order,
  description = EXCLUDED.description,
  is_active = true;

-- Atualizar display_order dos módulos seguintes
UPDATE system_modules
SET display_order = display_order + 1
WHERE category = 'navegacao' 
  AND display_order >= 4 
  AND module_key != 'vendas';

-- Permissões para supervisor
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key = 'vendas'
ON CONFLICT (role, module_id) DO UPDATE
SET can_access = true;

-- Permissões para administrador
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'administrador', id, true
FROM system_modules
WHERE module_key = 'vendas'
ON CONFLICT (role, module_id) DO UPDATE
SET can_access = true;
