/*
  # Melhorar Sincronização do Sistema Centralizado de Colaboradores

  ## Objetivo
  Garantir que TODAS as alterações em colaboradores sejam refletidas
  em tempo real em TODOS os módulos do sistema, sem duplicações ou
  divergências de dados.

  ## 1. Triggers de Notificação
  - Notifica todas as aplicações conectadas quando há mudanças
  - Garante atualização em tempo real
  - Inclui profiles, consultants e suas relações

  ## 2. Função de Sincronização
  - Força refresh de dados em cache
  - Garante consistência entre tabelas
  - Atualiza automaticamente relacionamentos

  ## 3. Índices Adicionais
  - Melhora performance de consultas frequentes
  - Otimiza filtros por nome, email, equipe
  - Acelera buscas por status e produto

  ## 4. Comentários e Documentação
  - Marca tabelas base com avisos de uso correto
  - Indica que devem usar view/função centralizada
  - Previne consultas diretas não autorizadas
*/

-- =====================================================
-- 1. TRIGGERS DE NOTIFICAÇÃO EM TEMPO REAL
-- =====================================================

-- Função para notificar mudanças em colaboradores
CREATE OR REPLACE FUNCTION notify_collaborator_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM pg_notify(
    'collaborators_changed',
    json_build_object(
      'operation', TG_OP,
      'table', TG_TABLE_NAME,
      'id', COALESCE(NEW.id, OLD.id),
      'timestamp', now()
    )::text
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Aplicar trigger na tabela profiles
DROP TRIGGER IF EXISTS profiles_notify_changes ON profiles;
CREATE TRIGGER profiles_notify_changes
  AFTER INSERT OR UPDATE OR DELETE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_collaborator_changes();

-- Aplicar trigger na tabela consultants
DROP TRIGGER IF EXISTS consultants_notify_changes ON consultants;
CREATE TRIGGER consultants_notify_changes
  AFTER INSERT OR UPDATE OR DELETE ON consultants
  FOR EACH ROW
  EXECUTE FUNCTION notify_collaborator_changes();

-- =====================================================
-- 2. FUNÇÃO DE SINCRONIZAÇÃO E VALIDAÇÃO
-- =====================================================

-- Função para garantir sincronização entre profiles e consultants
CREATE OR REPLACE FUNCTION sync_collaborator_data()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'profiles' AND TG_OP IN ('UPDATE', 'INSERT') THEN
    UPDATE consultants
    SET updated_at = now()
    WHERE profile_id = NEW.id;
  END IF;

  IF TG_TABLE_NAME = 'consultants' AND TG_OP IN ('UPDATE', 'INSERT') THEN
    IF NEW.profile_id IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = NEW.profile_id 
        AND status IN ('ativo', 'afastado')
      ) THEN
        RAISE EXCEPTION 'Profile associado não existe ou está inativo';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Aplicar trigger de sincronização
DROP TRIGGER IF EXISTS sync_profiles_consultants ON profiles;
CREATE TRIGGER sync_profiles_consultants
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION sync_collaborator_data();

DROP TRIGGER IF EXISTS sync_consultants_profiles ON consultants;
CREATE TRIGGER sync_consultants_profiles
  BEFORE INSERT OR UPDATE ON consultants
  FOR EACH ROW
  EXECUTE FUNCTION sync_collaborator_data();

-- =====================================================
-- 3. ÍNDICES ADICIONAIS PARA PERFORMANCE
-- =====================================================

-- Índices para buscas por nome (case-insensitive)
CREATE INDEX IF NOT EXISTS idx_profiles_full_name_lower 
  ON profiles(LOWER(full_name));

CREATE INDEX IF NOT EXISTS idx_profiles_email_lower 
  ON profiles(LOWER(email));

-- Índices compostos para filtros frequentes
CREATE INDEX IF NOT EXISTS idx_profiles_role_status 
  ON profiles(role, status) 
  WHERE status IN ('ativo', 'afastado');

CREATE INDEX IF NOT EXISTS idx_consultants_product_status 
  ON consultants(product, status) 
  WHERE status = 'ativo';

CREATE INDEX IF NOT EXISTS idx_consultants_department_status 
  ON consultants(department, status) 
  WHERE status = 'ativo';

-- Índice para busca por supervisor e equipe
CREATE INDEX IF NOT EXISTS idx_consultants_supervisor_team 
  ON consultants(supervisor_id, team_name) 
  WHERE supervisor_id IS NOT NULL;

-- Índice para busca por bitrix_id
CREATE INDEX IF NOT EXISTS idx_consultants_bitrix_id 
  ON consultants(bitrix_id) 
  WHERE bitrix_id IS NOT NULL;

-- =====================================================
-- 4. COMENTÁRIOS E DOCUMENTAÇÃO
-- =====================================================

COMMENT ON TABLE profiles IS 
'⚠️ ATENÇÃO: NÃO consulte esta tabela diretamente!
Use a VIEW v_collaborators ou a FUNÇÃO get_visible_collaborators() 
para garantir consistência e respeitar permissões de acesso.';

COMMENT ON TABLE consultants IS 
'⚠️ ATENÇÃO: NÃO consulte esta tabela diretamente!
Use a VIEW v_collaborators ou a FUNÇÃO get_visible_collaborators()
para garantir sincronização e visibilidade correta por perfil.';

COMMENT ON VIEW v_collaborators IS 
'✅ FONTE OFICIAL: View centralizada de colaboradores.
Esta é a ÚNICA fonte de dados de colaboradores que deve ser usada.
Une profiles + consultants com todas as relações necessárias.
Respeita status e hierarquia automaticamente.';

COMMENT ON FUNCTION get_visible_collaborators IS 
'✅ FUNÇÃO RECOMENDADA: Use esta função para obter colaboradores.
Respeita automaticamente as permissões do usuário:
- Admin/Qualidade: vê todos
- Supervisor: vê apenas sua equipe
- Consultor: vê apenas a si mesmo
Retorna dados da view v_collaborators com filtros aplicados.';

COMMENT ON FUNCTION notify_collaborator_changes IS 
'Sistema de notificação em tempo real.
Dispara evento no canal "collaborators_changed" sempre que
houver INSERT, UPDATE ou DELETE em profiles ou consultants.
Garante que aplicações conectadas sejam notificadas instantaneamente.';

-- =====================================================
-- 5. GARANTIR PERMISSÕES
-- =====================================================

GRANT SELECT ON v_collaborators TO authenticated;
GRANT EXECUTE ON FUNCTION get_visible_collaborators TO authenticated;
GRANT EXECUTE ON FUNCTION notify_collaborator_changes TO authenticated;
GRANT EXECUTE ON FUNCTION sync_collaborator_data TO authenticated;

-- =====================================================
-- 6. ANÁLISE E ESTATÍSTICAS
-- =====================================================

ANALYZE profiles;
ANALYZE consultants;
