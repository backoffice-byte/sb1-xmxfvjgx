/*
  # Tabela de Solicitações do Supervisor

  1. Nova Tabela
    - `supervisor_requests`
      - `id` (uuid, chave primária)
      - `supervisor_id` (uuid, referência para profiles)
      - `request_type` (text: 'mentoria', 'treinamento', 'sugestao', 'observacao')
      - `title` (text, título da solicitação)
      - `description` (text, descrição detalhada)
      - `priority` (text: 'baixa', 'media', 'alta')
      - `status` (text: 'pendente', 'em_analise', 'aprovada', 'rejeitada', 'concluida')
      - `target_area` (text, área/setor alvo - opcional)
      - `created_at` (timestamptz, data de criação)
      - `updated_at` (timestamptz, última atualização)
      
  2. Segurança
    - Habilitar RLS na tabela `supervisor_requests`
    - Supervisores e administradores podem criar solicitações
    - Supervisores podem ver suas próprias solicitações
    - Administradores podem ver todas as solicitações
    - Supervisores podem atualizar suas próprias solicitações pendentes
    - Administradores podem atualizar o status de qualquer solicitação
*/

CREATE TABLE IF NOT EXISTS supervisor_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supervisor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (request_type IN ('mentoria', 'treinamento', 'sugestao', 'observacao')),
  title text NOT NULL,
  description text NOT NULL,
  priority text NOT NULL DEFAULT 'media' CHECK (priority IN ('baixa', 'media', 'alta')),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_analise', 'aprovada', 'rejeitada', 'concluida')),
  target_area text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE supervisor_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Supervisores e admins podem criar solicitações"
  ON supervisor_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('supervisor', 'administrador')
    )
  );

CREATE POLICY "Supervisores podem ver suas próprias solicitações"
  ON supervisor_requests
  FOR SELECT
  TO authenticated
  USING (
    supervisor_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

CREATE POLICY "Supervisores podem atualizar suas próprias solicitações pendentes"
  ON supervisor_requests
  FOR UPDATE
  TO authenticated
  USING (
    (supervisor_id = auth.uid() AND status = 'pendente')
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  )
  WITH CHECK (
    (supervisor_id = auth.uid() AND status = 'pendente')
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

CREATE POLICY "Supervisores podem deletar suas próprias solicitações pendentes"
  ON supervisor_requests
  FOR DELETE
  TO authenticated
  USING (
    (supervisor_id = auth.uid() AND status = 'pendente')
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

CREATE INDEX IF NOT EXISTS idx_supervisor_requests_supervisor_id ON supervisor_requests(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_requests_status ON supervisor_requests(status);
CREATE INDEX IF NOT EXISTS idx_supervisor_requests_request_type ON supervisor_requests(request_type);
CREATE INDEX IF NOT EXISTS idx_supervisor_requests_created_at ON supervisor_requests(created_at DESC);
