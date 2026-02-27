/*
  # Adicionar submenu Justificadas à Supervisão
  
  1. Mudanças
    - Adiciona novo submódulo "Justificadas" dentro do menu Auditoria/Supervisão
    - Configurado para exibir auditorias que foram aprovadas após inconsistência
    - Integrado com sincronização do Bitrix24
  
  2. Permissões
    - Herda permissões do módulo pai (Auditoria)
    - Disponível para todos os perfis que têm acesso a Auditoria
*/

-- Criar submódulo Justificadas dentro de Auditoria (mesmo nível de Supervisão)
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, is_active, description, parent_module_id)
VALUES
  ('auditoria-justificadas', 'Justificadas', '/auditoria/justificadas', 'CheckCircle', 'navegacao', 5, true, 'Auditorias aprovadas após inconsistência - sincronizadas do Bitrix24', 
   (SELECT id FROM system_modules WHERE module_key = 'auditoria'))
ON CONFLICT (module_key) DO UPDATE
SET 
  module_name = EXCLUDED.module_name,
  module_path = EXCLUDED.module_path,
  module_icon = EXCLUDED.module_icon,
  display_order = EXCLUDED.display_order,
  description = EXCLUDED.description;

-- Copiar permissões do módulo pai (Auditoria) para o novo submódulo
INSERT INTO role_permissions (role, module_id, can_access)
SELECT rp.role, sm.id, rp.can_access
FROM role_permissions rp
CROSS JOIN system_modules sm
WHERE rp.module_id = (SELECT id FROM system_modules WHERE module_key = 'auditoria')
AND sm.module_key = 'auditoria-justificadas'
ON CONFLICT (role, module_id) DO NOTHING;
