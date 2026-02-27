/*
  # Sistema de Permissões - Tabelas e Dados

  ## Descrição
  Cria as tabelas do sistema de permissões e popula com módulos e permissões iniciais.

  ## Mudanças

  1. Nova Tabela: `system_modules`
    - Catálogo de todos os módulos disponíveis no sistema
    - Campos: id, module_key, module_name, module_path, module_icon, category, display_order, is_active, description

  2. Nova Tabela: `role_permissions`
    - Mapeamento de permissões entre perfis e módulos
    - Campos: id, role, module_id, can_access
    - Constraint único: (role, module_id)

  3. Segurança
    - RLS habilitado em ambas as tabelas
    - Usuários podem ver módulos ativos e suas próprias permissões
    - Apenas administradores podem gerenciar permissões

  4. Dados Iniciais
    - Todos os módulos do sistema
    - Permissões padrão para todos os perfis existentes
*/

-- Tabela de módulos do sistema
CREATE TABLE IF NOT EXISTS system_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_key text UNIQUE NOT NULL,
  module_name text NOT NULL,
  module_path text NOT NULL,
  module_icon text NOT NULL,
  category text NOT NULL CHECK (category IN ('navegacao', 'sistema')),
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Tabela de permissões por perfil
CREATE TABLE IF NOT EXISTS role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role user_role NOT NULL,
  module_id uuid REFERENCES system_modules(id) ON DELETE CASCADE NOT NULL,
  can_access boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(role, module_id)
);

-- Habilitar RLS
ALTER TABLE system_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- Políticas para system_modules
CREATE POLICY "Usuários autenticados podem visualizar módulos ativos"
  ON system_modules FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Apenas administradores podem gerenciar módulos"
  ON system_modules FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

-- Políticas para role_permissions
CREATE POLICY "Usuários podem visualizar permissões do seu perfil"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (
    role = (
      SELECT profiles.role FROM profiles
      WHERE profiles.id = auth.uid()
    )
  );

CREATE POLICY "Apenas administradores podem gerenciar permissões"
  ON role_permissions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

-- Inserir módulos do sistema
INSERT INTO system_modules (module_key, module_name, module_path, module_icon, category, display_order, description) VALUES
  ('painel', 'Painel', '/', 'LayoutDashboard', 'navegacao', 1, 'Dashboard com visão geral do sistema'),
  ('colaboradores', 'Colaboradores', '/colaboradores', 'Users', 'navegacao', 2, 'Gestão de colaboradores e consultores'),
  ('producao', 'Produção', '/producao', 'TrendingUp', 'navegacao', 3, 'Acompanhamento de produtividade e metas'),
  ('feedbacks', 'Feedbacks', '/feedbacks', 'MessageSquare', 'navegacao', 4, 'Feedbacks de qualidade e avaliações'),
  ('treinamentos', 'Treinamentos', '/treinamentos', 'GraduationCap', 'navegacao', 5, 'Gerenciamento de treinamentos'),
  ('mentorias', 'Mentorias', '/mentorias', 'UserCog', 'navegacao', 6, 'Sessões de mentoria e acompanhamento'),
  ('integracao', 'Integração', '/integracao', 'Puzzle', 'navegacao', 7, 'Processo de onboarding'),
  ('auditoria', 'Auditoria', '/auditoria', 'ClipboardCheck', 'navegacao', 8, 'Auditorias de qualidade'),
  ('solicitacoes', 'Solicitações', '/solicitacoes', 'FileText', 'navegacao', 9, 'Solicitações de supervisores'),
  ('arquivos', 'Arquivos', '/arquivos', 'FolderOpen', 'navegacao', 10, 'Documentos e materiais'),
  ('calendario', 'Calendário', '/calendario', 'Calendar', 'navegacao', 11, 'Calendário de eventos'),
  ('notificacoes', 'Notificações', '/notificacoes', 'Bell', 'sistema', 1, 'Central de notificações'),
  ('configuracoes', 'Configurações', '/configuracoes', 'Settings', 'sistema', 2, 'Configurações do sistema')
ON CONFLICT (module_key) DO NOTHING;

-- Inserir permissões padrão para consultor
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'consultor', id, true
FROM system_modules
WHERE module_key IN ('painel', 'producao', 'feedbacks', 'treinamentos', 'mentorias', 'arquivos', 'calendario', 'notificacoes')
ON CONFLICT (role, module_id) DO NOTHING;

-- Inserir permissões padrão para avaliador
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'avaliador', id, true
FROM system_modules
WHERE module_key IN ('painel', 'feedbacks', 'arquivos', 'notificacoes')
ON CONFLICT (role, module_id) DO NOTHING;

-- Inserir permissões padrão para supervisor (todos exceto configurações)
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key != 'configuracoes'
ON CONFLICT (role, module_id) DO NOTHING;

-- Inserir permissões padrão para administrador (acesso total)
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'administrador', id, true
FROM system_modules
ON CONFLICT (role, module_id) DO NOTHING;

-- Inserir permissões padrão para qualidade (apenas feedbacks, treinamentos, mentorias)
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'qualidade', id, true
FROM system_modules
WHERE module_key IN ('feedbacks', 'treinamentos', 'mentorias')
ON CONFLICT (role, module_id) DO NOTHING;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role);
CREATE INDEX IF NOT EXISTS idx_role_permissions_module ON role_permissions(module_id);
CREATE INDEX IF NOT EXISTS idx_system_modules_key ON system_modules(module_key);
CREATE INDEX IF NOT EXISTS idx_system_modules_active ON system_modules(is_active);
