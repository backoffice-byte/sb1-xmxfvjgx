/*
  # Adicionar Políticas de DELETE para Tabelas de Onboarding

  ## Problema
  As tabelas de onboarding não possuem políticas RLS para DELETE, impedindo
  supervisores e administradores de excluir registros através da interface.

  ## Solução
  Adicionar políticas de DELETE para:
  1. onboarding_processes - Supervisores e admins podem deletar processos
  2. onboarding_checklist_items - Supervisores e admins podem deletar itens do checklist
  3. onboarding_team_forms - Supervisores e admins podem deletar formulários
  4. onboarding_supervisor_feedbacks - Supervisores e admins podem deletar feedbacks

  ## Segurança
  - Políticas restritas apenas a supervisores e administradores
  - Verificação via função get_my_role()
*/

-- Política DELETE para onboarding_processes
CREATE POLICY "Supervisores e admins podem deletar processos"
  ON onboarding_processes FOR DELETE
  TO authenticated
  USING (
    get_my_role() = ANY(ARRAY['supervisor'::user_role, 'administrador'::user_role])
  );

-- Política DELETE para onboarding_checklist_items
CREATE POLICY "Supervisores e admins podem deletar itens do checklist"
  ON onboarding_checklist_items FOR DELETE
  TO authenticated
  USING (
    get_my_role() = ANY(ARRAY['supervisor'::user_role, 'administrador'::user_role])
  );

-- Política DELETE para onboarding_team_forms
CREATE POLICY "Supervisores e admins podem deletar formulários"
  ON onboarding_team_forms FOR DELETE
  TO authenticated
  USING (
    get_my_role() = ANY(ARRAY['supervisor'::user_role, 'administrador'::user_role])
  );

-- Política DELETE para onboarding_supervisor_feedbacks
CREATE POLICY "Supervisores e admins podem deletar feedbacks"
  ON onboarding_supervisor_feedbacks FOR DELETE
  TO authenticated
  USING (
    get_my_role() = ANY(ARRAY['supervisor'::user_role, 'administrador'::user_role])
  );
