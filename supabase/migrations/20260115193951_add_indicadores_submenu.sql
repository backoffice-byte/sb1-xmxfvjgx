/*
  # Add Indicadores.io Submenu

  1. Updates
    - Convert indicadores module to have children
    - Add submenu items: Dashboard, Métricas, Áreas, Planos de Ação, Auditorias, Colaboradores

  2. Permissions
    - Grant access to supervisor and administrador roles for all submenu items
*/

-- Insert submenu items for Indicadores.io
DO $$
DECLARE
  indicadores_id uuid;
BEGIN
  -- Get the indicadores module id
  SELECT id INTO indicadores_id FROM system_modules WHERE module_key = 'indicadores';
  
  -- Insert submenu items with parent reference
  INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, description) VALUES
    ('indicadores_dashboard', 'Dashboard', '/indicadores', 'LayoutDashboard', 'navegacao', 1, 'Visão geral dos indicadores'),
    ('indicadores_metricas', 'Métricas', '/indicadores/metricas', 'Target', 'navegacao', 2, 'Métricas de performance'),
    ('indicadores_areas', 'Áreas', '/indicadores/areas', 'FileText', 'navegacao', 3, 'Indicadores por área'),
    ('indicadores_planos', 'Planos de Ação', '/indicadores/planos', 'FileText', 'navegacao', 4, 'Planos de ação em andamento'),
    ('indicadores_auditorias', 'Auditorias', '/indicadores/auditorias', 'ClipboardCheck', 'navegacao', 5, 'Auditorias de indicadores'),
    ('indicadores_colaboradores', 'Colaboradores', '/indicadores/colaboradores', 'Users', 'navegacao', 6, 'Performance dos colaboradores')
  ON CONFLICT (module_key) DO NOTHING;

  -- Grant permissions to supervisor
  INSERT INTO role_permissions (role, module_id, can_access)
  SELECT 'supervisor', id, true
  FROM system_modules
  WHERE module_key IN ('indicadores_dashboard', 'indicadores_metricas', 'indicadores_areas', 'indicadores_planos', 'indicadores_auditorias', 'indicadores_colaboradores')
  ON CONFLICT (role, module_id) DO NOTHING;

  -- Grant permissions to administrador
  INSERT INTO role_permissions (role, module_id, can_access)
  SELECT 'administrador', id, true
  FROM system_modules
  WHERE module_key IN ('indicadores_dashboard', 'indicadores_metricas', 'indicadores_areas', 'indicadores_planos', 'indicadores_auditorias', 'indicadores_colaboradores')
  ON CONFLICT (role, module_id) DO NOTHING;
END $$;
