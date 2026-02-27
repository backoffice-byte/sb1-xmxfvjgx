/*
  # Criar menu suspenso para Auditoria
  
  1. Mudanças
    - Atualiza módulo Auditoria para ser um pai (placeholder)
    - Cria submódulos para Auditoria:
      - Auditorias Pendentes
      - Histórico de Auditorias
      - Dashboard de Auditoria
  
  2. Permissões
    - Copia permissões do módulo pai para os submódulos
*/

-- Atualizar módulo Auditoria para ser um placeholder (não ter path direto)
UPDATE system_modules
SET module_path = '/auditoria-placeholder',
    description = 'Sistema de auditoria de qualidade e conformidade'
WHERE module_key = 'auditoria';

-- Criar submódulos de Auditoria
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, is_active, description, parent_module_id)
VALUES
  -- Auditorias Pendentes
  ('auditoria-pendentes', 'Auditorias Pendentes', '/auditoria', 'ClipboardCheck', 'navegacao', 1, true, 'Listagem e gestão de auditorias pendentes', 
   (SELECT id FROM system_modules WHERE module_key = 'auditoria')),
  
  -- Histórico de Auditorias
  ('auditoria-historico', 'Histórico', '/auditoria/historico', 'FileText', 'navegacao', 2, true, 'Histórico completo de auditorias realizadas', 
   (SELECT id FROM system_modules WHERE module_key = 'auditoria')),
  
  -- Dashboard de Auditoria
  ('auditoria-dashboard', 'Dashboard de Auditoria', '/auditoria/dashboard', 'TrendingUp', 'navegacao', 3, true, 'Dashboard com indicadores e métricas de auditoria', 
   (SELECT id FROM system_modules WHERE module_key = 'auditoria'))
ON CONFLICT (module_key) DO NOTHING;

-- Copiar permissões do módulo pai (Auditoria) para os submódulos
INSERT INTO role_permissions (role, module_id, can_access)
SELECT rp.role, sm.id, rp.can_access
FROM role_permissions rp
CROSS JOIN system_modules sm
WHERE rp.module_id = (SELECT id FROM system_modules WHERE module_key = 'auditoria')
AND sm.module_key IN ('auditoria-pendentes', 'auditoria-historico', 'auditoria-dashboard')
ON CONFLICT DO NOTHING;
