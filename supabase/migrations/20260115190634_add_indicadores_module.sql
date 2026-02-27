/*
  # Add Indicadores.io Module

  1. New Module
    - Add "Indicadores.io" module to the navigation menu
    - Available for supervisor and administrador roles
    - Uses BarChart3 icon
    - Category: navegacao
    - Order: 5

  2. Permissions
    - Grant access to supervisor role
    - Grant access to administrador role
*/

-- Insert the Indicadores.io module
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, description)
VALUES ('indicadores', 'Indicadores.io', '/indicadores', 'BarChart3', 'navegacao', 5, 'Dashboards e indicadores de performance')
ON CONFLICT (module_key) DO NOTHING;

-- Grant permissions to supervisor role
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key = 'indicadores'
ON CONFLICT (role, module_id) DO NOTHING;

-- Grant permissions to administrador role
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'administrador', id, true
FROM system_modules
WHERE module_key = 'indicadores'
ON CONFLICT (role, module_id) DO NOTHING;
