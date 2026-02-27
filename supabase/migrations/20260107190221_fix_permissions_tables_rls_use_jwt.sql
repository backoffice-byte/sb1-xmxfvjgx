/*
  # Corrigir RLS das Tabelas de Permissões para Usar JWT

  1. Problema
    - As políticas de system_modules e role_permissions consultam profiles
    - Isso causa recursão e erros de permissão
    
  2. Solução
    - Atualizar políticas para usar public.get_user_role()
    - Separar políticas por operação (SELECT, INSERT, UPDATE, DELETE)
    
  3. Segurança
    - Apenas admins podem modificar módulos e permissões
    - Usuários podem ver seus próprios módulos e permissões
*/

-- ============================================================================
-- SYSTEM_MODULES - Atualizar políticas para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "Usuários autenticados podem visualizar módulos ativos" ON public.system_modules;
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar módulos" ON public.system_modules;

-- Todos podem ver módulos ativos
CREATE POLICY "system_modules_select" ON public.system_modules
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Apenas admins podem inserir
CREATE POLICY "system_modules_insert" ON public.system_modules
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() = 'administrador'
  );

-- Apenas admins podem atualizar
CREATE POLICY "system_modules_update" ON public.system_modules
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  )
  WITH CHECK (
    public.get_user_role() = 'administrador'
  );

-- Apenas admins podem deletar
CREATE POLICY "system_modules_delete" ON public.system_modules
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );

-- ============================================================================
-- ROLE_PERMISSIONS - Atualizar políticas para usar JWT
-- ============================================================================
DROP POLICY IF EXISTS "Usuários podem visualizar permissões do seu perfil" ON public.role_permissions;
DROP POLICY IF EXISTS "Apenas administradores podem gerenciar permissões" ON public.role_permissions;

-- Usuários veem permissões do seu role
CREATE POLICY "role_permissions_select" ON public.role_permissions
  FOR SELECT TO authenticated
  USING (
    role::text = public.get_user_role()
  );

-- Apenas admins podem inserir permissões
CREATE POLICY "role_permissions_insert" ON public.role_permissions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_user_role() = 'administrador'
  );

-- Apenas admins podem atualizar permissões
CREATE POLICY "role_permissions_update" ON public.role_permissions
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  )
  WITH CHECK (
    public.get_user_role() = 'administrador'
  );

-- Apenas admins podem deletar permissões
CREATE POLICY "role_permissions_delete" ON public.role_permissions
  FOR DELETE TO authenticated
  USING (
    public.get_user_role() = 'administrador'
  );
