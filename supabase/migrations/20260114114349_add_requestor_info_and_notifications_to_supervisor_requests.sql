/*
  # Adicionar Informações do Solicitante e Sistema de Notificações

  1. Alterações na Tabela `supervisor_requests`
    - Adiciona `requestor_name` - Nome completo de quem está fazendo a solicitação
    - Adiciona `requestor_department` - Departamento/setor do solicitante
    - Adiciona `responded_by` - ID do usuário que respondeu (aceitou/rejeitou)
    - Adiciona `responded_by_name` - Nome de quem respondeu
    - Adiciona `response_notes` - Notas/comentários da resposta
    - Adiciona `responded_at` - Data e hora da resposta

  2. Nova Tabela `notifications`
    - `id` (uuid, primary key)
    - `user_id` (uuid, referência para profiles) - Usuário que receberá a notificação
    - `title` (text) - Título da notificação
    - `message` (text) - Mensagem da notificação
    - `type` (text) - Tipo: 'info', 'success', 'warning', 'error'
    - `read` (boolean) - Se foi lida ou não
    - `related_table` (text) - Tabela relacionada (ex: 'supervisor_requests')
    - `related_id` (uuid) - ID do registro relacionado
    - `created_at` (timestamptz)

  3. Função e Trigger
    - Criar função para notificar o solicitante quando status mudar
    - Criar trigger para chamar a função automaticamente

  4. Segurança
    - Habilitar RLS na tabela `notifications`
    - Usuários podem ver apenas suas próprias notificações
    - Usuários podem marcar suas notificações como lidas
    - Administradores podem criar notificações para qualquer usuário
*/

-- Adicionar novos campos à tabela supervisor_requests
ALTER TABLE supervisor_requests
  ADD COLUMN IF NOT EXISTS requestor_name text,
  ADD COLUMN IF NOT EXISTS requestor_department text,
  ADD COLUMN IF NOT EXISTS responded_by uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS responded_by_name text,
  ADD COLUMN IF NOT EXISTS response_notes text,
  ADD COLUMN IF NOT EXISTS responded_at timestamptz;

-- Criar índices para os novos campos
CREATE INDEX IF NOT EXISTS idx_supervisor_requests_responded_by ON supervisor_requests(responded_by);

-- Criar tabela de notificações
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  read boolean NOT NULL DEFAULT false,
  related_table text,
  related_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Habilitar RLS na tabela notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para notifications
CREATE POLICY "Usuários podem ver suas próprias notificações"
  ON notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Usuários podem atualizar suas próprias notificações"
  ON notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Administradores podem criar notificações"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

CREATE POLICY "Sistema pode criar notificações"
  ON notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Índices para notificações
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Função para notificar mudança de status em solicitações
CREATE OR REPLACE FUNCTION notify_request_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_notification_title text;
  v_notification_message text;
  v_notification_type text;
BEGIN
  -- Verificar se o status mudou
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Definir título e mensagem baseado no novo status
    CASE NEW.status
      WHEN 'em_analise' THEN
        v_notification_title := 'Solicitação em Análise';
        v_notification_message := 'Sua solicitação "' || NEW.title || '" está sendo analisada.';
        v_notification_type := 'info';
      WHEN 'aprovada' THEN
        v_notification_title := 'Solicitação Aprovada';
        v_notification_message := 'Sua solicitação "' || NEW.title || '" foi aprovada!';
        v_notification_type := 'success';
      WHEN 'rejeitada' THEN
        v_notification_title := 'Solicitação Rejeitada';
        v_notification_message := 'Sua solicitação "' || NEW.title || '" foi rejeitada.';
        v_notification_type := 'error';
      WHEN 'concluida' THEN
        v_notification_title := 'Solicitação Concluída';
        v_notification_message := 'Sua solicitação "' || NEW.title || '" foi concluída!';
        v_notification_type := 'success';
      ELSE
        v_notification_title := 'Status da Solicitação Atualizado';
        v_notification_message := 'O status da sua solicitação "' || NEW.title || '" foi atualizado.';
        v_notification_type := 'info';
    END CASE;

    -- Adicionar notas da resposta à mensagem, se houver
    IF NEW.response_notes IS NOT NULL AND NEW.response_notes != '' THEN
      v_notification_message := v_notification_message || ' Notas: ' || NEW.response_notes;
    END IF;

    -- Criar notificação para o solicitante
    INSERT INTO notifications (user_id, title, message, type, related_table, related_id)
    VALUES (
      NEW.supervisor_id,
      v_notification_title,
      v_notification_message,
      v_notification_type,
      'supervisor_requests',
      NEW.id
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Criar trigger para notificações automáticas
DROP TRIGGER IF EXISTS trigger_notify_request_status_change ON supervisor_requests;
CREATE TRIGGER trigger_notify_request_status_change
  AFTER UPDATE ON supervisor_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_request_status_change();