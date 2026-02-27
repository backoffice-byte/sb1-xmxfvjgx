/*
  # Adicionar módulo Gente e Cultura

  1. Novo Módulo
    - Adiciona o módulo "Gente e Cultura" na navegação
    - Disponível para supervisores e administradores

  2. Permissões
    - Cria permissões para supervisor e administrador
*/

-- Inserir o módulo Gente e Cultura
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, is_active, description, created_at, updated_at)
VALUES 
  ('gente_e_cultura', 'Gente e Cultura', '/gente-e-cultura', 'Users', 'navegacao', 2, true, 'Analytics e gestão de pessoas', NOW(), NOW())
ON CONFLICT (module_key) DO UPDATE
SET 
  module_name = EXCLUDED.module_name,
  module_path = EXCLUDED.module_path,
  module_icon = EXCLUDED.module_icon,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Adicionar permissões para administrador
INSERT INTO role_permissions (role, module_id, can_access, created_at, updated_at)
SELECT 
  'administrador'::user_role, 
  id, 
  true, 
  NOW(), 
  NOW()
FROM system_modules
WHERE module_key = 'gente_e_cultura'
ON CONFLICT (role, module_id) DO UPDATE
SET 
  can_access = EXCLUDED.can_access,
  updated_at = NOW();

-- Adicionar permissões para supervisor
INSERT INTO role_permissions (role, module_id, can_access, created_at, updated_at)
SELECT 
  'supervisor'::user_role, 
  id, 
  true, 
  NOW(), 
  NOW()
FROM system_modules
WHERE module_key = 'gente_e_cultura'
ON CONFLICT (role, module_id) DO UPDATE
SET 
  can_access = EXCLUDED.can_access,
  updated_at = NOW();
