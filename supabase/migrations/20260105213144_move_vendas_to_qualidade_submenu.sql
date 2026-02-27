/*
  # Mover Vendas para submenu de Qualidade

  1. Mudanças
    - Inserir/atualizar módulo "Vendas" como filho de "Qualidade"
    - Configurar permissões para acesso ao módulo de Vendas
    
  2. Detalhes
    - Módulo: "Vendas" (/vendas)
    - Ícone: TrendingUp
    - Parent: Qualidade
    - Permissões: administrador, supervisor, qualidade
*/

-- Inserir ou atualizar o módulo Vendas como submenu de Qualidade
INSERT INTO system_modules (
  module_key,
  module_name,
  module_path,
  module_icon,
  parent_module_id,
  category,
  display_order
)
SELECT
  'vendas',
  'Vendas',
  '/vendas',
  'TrendingUp',
  (SELECT id FROM system_modules WHERE module_key = 'qualidade'),
  'navegacao',
  1
WHERE NOT EXISTS (
  SELECT 1 FROM system_modules WHERE module_key = 'vendas'
)
ON CONFLICT (module_key) DO UPDATE SET
  parent_module_id = (SELECT id FROM system_modules WHERE module_key = 'qualidade'),
  display_order = 1;

-- Se o módulo já existir, atualizá-lo
UPDATE system_modules
SET 
  parent_module_id = (SELECT id FROM system_modules WHERE module_key = 'qualidade'),
  display_order = 1
WHERE module_key = 'vendas';

-- Adicionar permissões usando module_id
DO $$
DECLARE
  v_vendas_module_id uuid;
BEGIN
  -- Obter o ID do módulo vendas
  SELECT id INTO v_vendas_module_id
  FROM system_modules
  WHERE module_key = 'vendas';

  -- Adicionar permissões para administrador
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('administrador', v_vendas_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET can_access = true;

  -- Adicionar permissões para supervisor
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('supervisor', v_vendas_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET can_access = true;

  -- Adicionar permissões para qualidade
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('qualidade', v_vendas_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET can_access = true;
END $$;
