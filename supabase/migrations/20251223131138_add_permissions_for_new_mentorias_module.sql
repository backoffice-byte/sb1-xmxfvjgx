/*
  # Adicionar permissões para o novo módulo Mentorias

  1. Alterações
    - Adicionar permissões para administrador, qualidade e supervisor acessarem o módulo "Mentorias" (filho de Qualidade)

  2. Segurança
    - Manter RLS existente
*/

-- Adicionar permissões para o módulo Mentorias (submódulo de Qualidade)
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'administrador', id, true
FROM system_modules
WHERE module_key = 'qualidade-mentorias' AND parent_module_id IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'qualidade', id, true
FROM system_modules
WHERE module_key = 'qualidade-mentorias' AND parent_module_id IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key = 'qualidade-mentorias' AND parent_module_id IS NOT NULL
ON CONFLICT DO NOTHING;