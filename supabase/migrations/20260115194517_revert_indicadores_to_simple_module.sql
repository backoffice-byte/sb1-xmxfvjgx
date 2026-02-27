/*
  # Revert Indicadores.io to Simple Module

  1. Changes
    - Remove submenu items (Dashboard, Métricas, Áreas, etc.)
    - Restore indicadores module to original simple path
    - Clean up permissions for removed submenu items

  2. Actions
    - Delete submenu module entries
    - Update parent module path back to /indicadores
    - Remove associated permissions
*/

-- Delete submenu items
DELETE FROM system_modules
WHERE module_key IN (
  'indicadores_dashboard',
  'indicadores_metricas',
  'indicadores_areas',
  'indicadores_planos',
  'indicadores_auditorias',
  'indicadores_colaboradores'
);

-- Restore Indicadores module to original simple path
UPDATE system_modules
SET module_path = '/indicadores',
    description = 'Dashboards e indicadores de performance'
WHERE module_key = 'indicadores';
