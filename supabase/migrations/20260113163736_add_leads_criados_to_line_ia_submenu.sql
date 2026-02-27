/*
  # Adicionar "Leads Criados" ao submenu Line.IA

  1. Novo Módulo
    - `line_ia_leads_criados` - Leads Criados
    - Exibe todos os leads que foram criados com sucesso no Bitrix24

  2. Permissões
    - Adicionar permissões de acesso para todos os papéis

  3. Observações
    - Será filho do módulo Line.IA existente
    - Display order 5 para aparecer após Dashboard
*/

-- Criar submenu: Leads Criados
DO $$
DECLARE
  line_ia_parent_id uuid;
  leads_criados_module_id uuid;
BEGIN
  -- Obter o ID do módulo Line.IA
  SELECT id INTO line_ia_parent_id
  FROM system_modules
  WHERE module_key = 'line_ia';

  -- Criar submenu: Leads Criados
  INSERT INTO system_modules (
    module_key,
    module_name,
    module_path,
    module_icon,
    category,
    display_order,
    is_active,
    description,
    parent_module_id
  ) VALUES (
    'line_ia_leads_criados',
    'Leads Criados',
    '/line-ia/leads-criados',
    'CheckCircle',
    'navegacao',
    5,
    true,
    'Visualização de todos os leads criados com sucesso no Bitrix24',
    line_ia_parent_id
  ) ON CONFLICT (module_key) DO UPDATE SET
    module_name = EXCLUDED.module_name,
    module_path = EXCLUDED.module_path,
    module_icon = EXCLUDED.module_icon,
    display_order = EXCLUDED.display_order,
    description = EXCLUDED.description,
    parent_module_id = EXCLUDED.parent_module_id
  RETURNING id INTO leads_criados_module_id;

  -- Se não foi inserido (por causa do conflict), obter o ID
  IF leads_criados_module_id IS NULL THEN
    SELECT id INTO leads_criados_module_id 
    FROM system_modules 
    WHERE module_key = 'line_ia_leads_criados';
  END IF;

  -- Permissões para Administrador
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('administrador', leads_criados_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

  -- Permissões para Supervisor
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('supervisor', leads_criados_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

  -- Permissões para Qualidade
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('qualidade', leads_criados_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

  -- Permissões para Avaliador
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES ('avaliador', leads_criados_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

END $$;
