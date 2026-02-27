/*
  # Adicionar módulo Line.IA

  ## Descrição
  Adiciona o novo módulo "Line.IA" ao sistema para assistente de inteligência artificial.

  ## Mudanças
  1. Novo Módulo: Line.IA
    - Assistente de IA para automação e suporte
    - Caminho: /line-ia
    - Ícone: Bot
    - Categoria: navegação
    - Display order: 12

  2. Permissões
    - Administrador: Acesso total
    - Supervisor: Acesso total
    - Qualidade: Acesso permitido
    - Consultor: Acesso permitido
    - Avaliador: Sem acesso
*/

-- Inserir módulo Line.IA
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, description) VALUES
  ('line_ia', 'Line.IA', '/line-ia', 'Bot', 'navegacao', 12, 'Assistente de inteligência artificial')
ON CONFLICT (module_key) DO NOTHING;

-- Permissões para administrador
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'administrador', id, true
FROM system_modules
WHERE module_key = 'line_ia'
ON CONFLICT (role, module_id) DO NOTHING;

-- Permissões para supervisor
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key = 'line_ia'
ON CONFLICT (role, module_id) DO NOTHING;

-- Permissões para qualidade
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'qualidade', id, true
FROM system_modules
WHERE module_key = 'line_ia'
ON CONFLICT (role, module_id) DO NOTHING;

-- Permissões para consultor
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'consultor', id, true
FROM system_modules
WHERE module_key = 'line_ia'
ON CONFLICT (role, module_id) DO NOTHING;