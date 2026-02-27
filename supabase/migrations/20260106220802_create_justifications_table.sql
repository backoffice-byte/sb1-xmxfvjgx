/*
  # Sistema de Justificativas de Auditoria

  1. Nova Tabela
    - `justifications`
      - `id` (uuid, primary key) - ID único da justificativa
      - `bitrix_deal_id` (text, not null) - ID do deal no Bitrix24
      - `bitrix_stage_history_id` (text, unique) - ID do histórico de etapa (evita duplicação)
      - `student_name` (text, not null) - Nome do aluno
      - `consultant_name` (text, not null) - Nome do consultor
      - `approved_by_name` (text, not null) - Nome de quem aprovou
      - `approved_by_bitrix_id` (text, not null) - ID do usuário no Bitrix que aprovou
      - `justification_comment` (text) - Comentário da justificativa
      - `approved_at` (timestamptz, not null) - Data/hora da aprovação
      - `approved_at_formatted` (text, not null) - Data/hora formatada (DD/MM/YYYY hh:mm AM/PM)
      - `from_stage` (text, not null) - Etapa de origem (ex: Inconsistência)
      - `to_stage` (text, not null) - Etapa de destino (ex: Aprovado Alexandre)
      - `sync_date` (timestamptz, default now()) - Data da sincronização
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Segurança
    - Enable RLS
    - Políticas para leitura por usuários autenticados
    - Políticas para escrita/atualização apenas por administradores e qualidade
    
  3. Índices
    - Índice em bitrix_deal_id para buscas rápidas
    - Índice em bitrix_stage_history_id para evitar duplicação
    - Índice em approved_at para ordenação
*/

-- Criar tabela de justificativas
CREATE TABLE IF NOT EXISTS justifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bitrix_deal_id text NOT NULL,
  bitrix_stage_history_id text UNIQUE NOT NULL,
  student_name text NOT NULL,
  consultant_name text NOT NULL,
  approved_by_name text NOT NULL,
  approved_by_bitrix_id text NOT NULL,
  justification_comment text,
  approved_at timestamptz NOT NULL,
  approved_at_formatted text NOT NULL,
  from_stage text NOT NULL DEFAULT 'Inconsistência',
  to_stage text NOT NULL DEFAULT 'Aprovado Alexandre',
  sync_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_justifications_bitrix_deal_id ON justifications(bitrix_deal_id);
CREATE INDEX IF NOT EXISTS idx_justifications_stage_history_id ON justifications(bitrix_stage_history_id);
CREATE INDEX IF NOT EXISTS idx_justifications_approved_at ON justifications(approved_at DESC);
CREATE INDEX IF NOT EXISTS idx_justifications_consultant ON justifications(consultant_name);

-- Enable RLS
ALTER TABLE justifications ENABLE ROW LEVEL SECURITY;

-- Política de SELECT: usuários autenticados podem visualizar
CREATE POLICY "Authenticated users can view justifications"
  ON justifications
  FOR SELECT
  TO authenticated
  USING (true);

-- Política de INSERT: apenas administradores e qualidade podem inserir
CREATE POLICY "Admins and quality can insert justifications"
  ON justifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'qualidade')
    )
  );

-- Política de UPDATE: apenas administradores e qualidade podem atualizar
CREATE POLICY "Admins and quality can update justifications"
  ON justifications
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'qualidade')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'qualidade')
    )
  );

-- Política de DELETE: apenas administradores podem deletar
CREATE POLICY "Only admins can delete justifications"
  ON justifications
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_justifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_justifications_updated_at
  BEFORE UPDATE ON justifications
  FOR EACH ROW
  EXECUTE FUNCTION update_justifications_updated_at();
