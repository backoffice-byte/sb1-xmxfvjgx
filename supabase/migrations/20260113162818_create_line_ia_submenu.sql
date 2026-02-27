/*
  # Criar Submenu para Line.IA

  1. Novos Módulos
    - `line_ia_import` - Importar Leads (página principal)
    - `line_ia_historico` - Histórico de Importações
    - `line_ia_bloqueados` - Leads Bloqueados
    - `line_ia_dashboard` - Dashboard e Estatísticas

  2. Permissões
    - Adicionar permissões de acesso para todos os papéis
    - Administrador, Supervisor e Qualidade têm acesso aos módulos

  3. Observações
    - Os módulos serão filhos do módulo Line.IA existente
    - Ordem de exibição definida para organização lógica
*/

-- Buscar o ID do módulo Line.IA e criar submenus
DO $$
DECLARE
  line_ia_parent_id uuid;
BEGIN
  -- Obter o ID do módulo Line.IA
  SELECT id INTO line_ia_parent_id
  FROM system_modules
  WHERE module_key = 'line_ia';

  -- Criar submenu: Importar Leads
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
    'line_ia_import',
    'Importar Leads',
    '/line-ia',
    'Upload',
    'navegacao',
    1,
    true,
    'Importação de leads do Excel/CSV para Bitrix24',
    line_ia_parent_id
  ) ON CONFLICT (module_key) DO UPDATE SET
    module_name = EXCLUDED.module_name,
    module_path = EXCLUDED.module_path,
    module_icon = EXCLUDED.module_icon,
    display_order = EXCLUDED.display_order,
    description = EXCLUDED.description,
    parent_module_id = EXCLUDED.parent_module_id;

  -- Criar submenu: Histórico de Importações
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
    'line_ia_historico',
    'Histórico',
    '/line-ia/historico',
    'History',
    'navegacao',
    2,
    true,
    'Histórico completo de importações realizadas',
    line_ia_parent_id
  ) ON CONFLICT (module_key) DO UPDATE SET
    module_name = EXCLUDED.module_name,
    module_path = EXCLUDED.module_path,
    module_icon = EXCLUDED.module_icon,
    display_order = EXCLUDED.display_order,
    description = EXCLUDED.description,
    parent_module_id = EXCLUDED.parent_module_id;

  -- Criar submenu: Leads Bloqueados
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
    'line_ia_bloqueados',
    'Leads Bloqueados',
    '/line-ia/bloqueados',
    'ShieldAlert',
    'navegacao',
    3,
    true,
    'Gestão de leads bloqueados e duplicados',
    line_ia_parent_id
  ) ON CONFLICT (module_key) DO UPDATE SET
    module_name = EXCLUDED.module_name,
    module_path = EXCLUDED.module_path,
    module_icon = EXCLUDED.module_icon,
    display_order = EXCLUDED.display_order,
    description = EXCLUDED.description,
    parent_module_id = EXCLUDED.parent_module_id;

  -- Criar submenu: Dashboard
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
    'line_ia_dashboard',
    'Dashboard',
    '/line-ia/dashboard',
    'BarChart3',
    'navegacao',
    4,
    true,
    'Estatísticas e métricas de importações',
    line_ia_parent_id
  ) ON CONFLICT (module_key) DO UPDATE SET
    module_name = EXCLUDED.module_name,
    module_path = EXCLUDED.module_path,
    module_icon = EXCLUDED.module_icon,
    display_order = EXCLUDED.display_order,
    description = EXCLUDED.description,
    parent_module_id = EXCLUDED.parent_module_id;

END $$;

-- Adicionar permissões para os novos módulos
DO $$
DECLARE
  import_module_id uuid;
  historico_module_id uuid;
  bloqueados_module_id uuid;
  dashboard_module_id uuid;
BEGIN
  -- Obter IDs dos novos módulos
  SELECT id INTO import_module_id FROM system_modules WHERE module_key = 'line_ia_import';
  SELECT id INTO historico_module_id FROM system_modules WHERE module_key = 'line_ia_historico';
  SELECT id INTO bloqueados_module_id FROM system_modules WHERE module_key = 'line_ia_bloqueados';
  SELECT id INTO dashboard_module_id FROM system_modules WHERE module_key = 'line_ia_dashboard';

  -- Permissões para Administrador
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES
    ('administrador', import_module_id, true),
    ('administrador', historico_module_id, true),
    ('administrador', bloqueados_module_id, true),
    ('administrador', dashboard_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

  -- Permissões para Supervisor
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES
    ('supervisor', import_module_id, true),
    ('supervisor', historico_module_id, true),
    ('supervisor', bloqueados_module_id, true),
    ('supervisor', dashboard_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

  -- Permissões para Qualidade
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES
    ('qualidade', import_module_id, true),
    ('qualidade', historico_module_id, true),
    ('qualidade', bloqueados_module_id, true),
    ('qualidade', dashboard_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

  -- Permissões para Avaliador
  INSERT INTO role_permissions (role, module_id, can_access)
  VALUES
    ('avaliador', import_module_id, true),
    ('avaliador', historico_module_id, true),
    ('avaliador', bloqueados_module_id, true),
    ('avaliador', dashboard_module_id, true)
  ON CONFLICT (role, module_id) DO UPDATE SET
    can_access = EXCLUDED.can_access;

END $$;
