/*
  # Adicionar submenu Supervisão à Auditoria
  
  1. Mudanças
    - Adiciona novo submódulo "Supervisão" dentro do menu Auditoria
    - Configurado como item 2 na ordem de exibição
  
  2. Permissões
    - Herda permissões do módulo pai (Auditoria)
    - Disponível para todos os perfis que têm acesso a Auditoria
*/

-- Criar submódulo Supervisão dentro de Auditoria
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, is_active, description, parent_module_id)
VALUES
  ('auditoria-supervisao', 'Supervisão', '/auditoria/supervisao', 'Users', 'navegacao', 2, true, 'Gestão e supervisão de equipes e auditorias', 
   (SELECT id FROM system_modules WHERE module_key = 'auditoria'))
ON CONFLICT (module_key) DO UPDATE
SET 
  module_name = EXCLUDED.module_name,
  module_path = EXCLUDED.module_path,
  module_icon = EXCLUDED.module_icon,
  display_order = EXCLUDED.display_order,
  description = EXCLUDED.description;

-- Atualizar a ordem dos outros submódulos
UPDATE system_modules
SET display_order = 3
WHERE module_key = 'auditoria-historico';

UPDATE system_modules
SET display_order = 4
WHERE module_key = 'auditoria-dashboard';

-- Copiar permissões do módulo pai (Auditoria) para o novo submódulo
INSERT INTO role_permissions (role, module_id, can_access)
SELECT rp.role, sm.id, rp.can_access
FROM role_permissions rp
CROSS JOIN system_modules sm
WHERE rp.module_id = (SELECT id FROM system_modules WHERE module_key = 'auditoria')
AND sm.module_key = 'auditoria-supervisao'
ON CONFLICT (role, module_id) DO NOTHING;
