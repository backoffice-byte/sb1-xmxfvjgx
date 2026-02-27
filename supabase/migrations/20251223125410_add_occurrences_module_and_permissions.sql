/*
  # Add Occurrences Module and Permissions

  1. New Module
    - Add 'ocorrencias' module to system_modules
  
  2. Permissions
    - Grant access to supervisors, administradores, and qualidade roles
*/

DO $$
DECLARE
  v_module_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM system_modules WHERE module_key = 'ocorrencias'
  ) THEN
    INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, is_active, description)
    VALUES (
      'ocorrencias',
      'Ocorrências',
      '/ocorrencias',
      'AlertTriangle',
      'navegacao',
      9,
      true,
      'Gerenciamento de ocorrências recebidas da sede'
    )
    RETURNING id INTO v_module_id;

    INSERT INTO role_permissions (role, module_id, can_access)
    VALUES
      ('supervisor', v_module_id, true),
      ('administrador', v_module_id, true),
      ('qualidade', v_module_id, true);
  END IF;
END $$;