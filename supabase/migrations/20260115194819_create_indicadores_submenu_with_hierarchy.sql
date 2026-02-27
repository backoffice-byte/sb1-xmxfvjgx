/*
  # Create Indicadores.io Submenu

  1. Updates
    - Update indicadores module to be a parent (placeholder path)
    - Add submenu items with parent_module_id reference:
      - Dashboard
      - Métricas
      - Áreas
      - Planos de Ação
      - Auditorias
      - Colaboradores

  2. Permissions
    - Copy permissions from parent module to all submenu items
*/

-- Update Indicadores module to be a placeholder
UPDATE system_modules
SET module_path = '/indicadores-placeholder',
    description = 'Dashboards e indicadores de performance do sistema'
WHERE module_key = 'indicadores';

-- Create submenu items for Indicadores.io
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, is_active, description, parent_module_id)
VALUES
  ('indicadores_dashboard', 'Dashboard', '/indicadores', 'LayoutDashboard', 'navegacao', 1, true, 'Visão geral dos indicadores',
   (SELECT id FROM system_modules WHERE module_key = 'indicadores')),
  
  ('indicadores_metricas', 'Métricas', '/indicadores/metricas', 'Target', 'navegacao', 2, true, 'Métricas de performance',
   (SELECT id FROM system_modules WHERE module_key = 'indicadores')),
  
  ('indicadores_areas', 'Áreas', '/indicadores/areas', 'FileText', 'navegacao', 3, true, 'Indicadores por área',
   (SELECT id FROM system_modules WHERE module_key = 'indicadores')),
  
  ('indicadores_planos', 'Planos de Ação', '/indicadores/planos', 'FileText', 'navegacao', 4, true, 'Planos de ação em andamento',
   (SELECT id FROM system_modules WHERE module_key = 'indicadores')),
  
  ('indicadores_auditorias', 'Auditorias', '/indicadores/auditorias', 'ClipboardCheck', 'navegacao', 5, true, 'Auditorias de indicadores',
   (SELECT id FROM system_modules WHERE module_key = 'indicadores')),
  
  ('indicadores_colaboradores', 'Colaboradores', '/indicadores/colaboradores', 'Users', 'navegacao', 6, true, 'Performance dos colaboradores',
   (SELECT id FROM system_modules WHERE module_key = 'indicadores'))
ON CONFLICT (module_key) DO NOTHING;

-- Copy permissions from parent module (Indicadores) to all submenu items
INSERT INTO role_permissions (role, module_id, can_access)
SELECT rp.role, sm.id, rp.can_access
FROM role_permissions rp
CROSS JOIN system_modules sm
WHERE rp.module_id = (SELECT id FROM system_modules WHERE module_key = 'indicadores')
AND sm.module_key IN ('indicadores_dashboard', 'indicadores_metricas', 'indicadores_areas', 'indicadores_planos', 'indicadores_auditorias', 'indicadores_colaboradores')
ON CONFLICT DO NOTHING;
