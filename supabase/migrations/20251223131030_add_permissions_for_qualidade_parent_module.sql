/*
  # Adicionar permissões para o módulo pai Qualidade

  1. Alterações
    - Adicionar permissões para administrador, supervisor e qualidade acessarem o módulo "Qualidade" (pai)
    - Isso permite que eles vejam o dropdown e acessem os submódulos

  2. Segurança
    - Manter RLS existente
*/

-- Adicionar permissões para o módulo pai "Qualidade"
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'administrador', id, true
FROM system_modules
WHERE module_key = 'qualidade'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'qualidade', id, true
FROM system_modules
WHERE module_key = 'qualidade'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key = 'qualidade'
ON CONFLICT DO NOTHING;