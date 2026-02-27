/*
  # Adicionar permissão de supervisor para Mentorias

  1. Alterações
    - Adicionar permissão para supervisor acessar o submódulo "Mentorias" dentro de "Qualidade"

  2. Segurança
    - Manter RLS existente
*/

-- Adicionar permissão para supervisor acessar mentorias
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key = 'qualidade-mentorias'
ON CONFLICT DO NOTHING;