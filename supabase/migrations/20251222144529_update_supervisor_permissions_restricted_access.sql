/*
  # Atualizar Permissões do Perfil Supervisor

  ## Descrição
  Restringe o acesso do perfil Supervisor apenas aos módulos essenciais para sua função:
  - Painel (visão geral)
  - Feedbacks (gestão de qualidade)
  - Solicitações (gerenciamento de demandas)
  - Calendário (acompanhamento de eventos)

  ## Mudanças
  1. Remove todas as permissões atuais do supervisor
  2. Adiciona permissões apenas para os 4 módulos especificados
  3. Mantém a estrutura flexível para ajustes via interface administrativa

  ## Segurança
  - Administradores podem modificar essas permissões via interface
  - Validação ocorre no frontend (menu) e backend (rotas)
*/

-- Remover todas as permissões atuais do perfil supervisor
DELETE FROM role_permissions WHERE role = 'supervisor';

-- Adicionar permissões específicas para o perfil Supervisor
-- Apenas: Painel, Feedbacks, Solicitações e Calendário
INSERT INTO role_permissions (role, module_id, can_access)
SELECT 'supervisor', id, true
FROM system_modules
WHERE module_key IN ('painel', 'feedbacks', 'solicitacoes', 'calendario')
ON CONFLICT (role, module_id) DO UPDATE SET can_access = true;
