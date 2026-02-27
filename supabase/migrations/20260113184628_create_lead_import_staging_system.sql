/*
  # Sistema de Staging para Importação de Leads

  ## Descrição
  Cria tabela de staging para processamento de leads antes do envio ao Bitrix24.
  Permite controle total do fluxo de importação com validação, normalização e confirmação manual.

  ## Nova Tabela
  - `lead_import_staging`
    - Armazena leads temporariamente durante o processo de importação
    - Permite rastreamento de status (novo, duplicado, bloqueado, validado)
    - Mantém dados originais e normalizados
    - Registra resultados de validação contra Bitrix

  ## Campos Principais
  - `id` - UUID único
  - `import_session_id` - Agrupa leads da mesma importação
  - `original_data` - Dados brutos do arquivo
  - `normalized_phone` - Telefone normalizado (DDD + 9 dígitos)
  - `normalized_name` - Nome padronizado
  - `status` - Status do lead (novo, duplicate_internal, duplicate_bitrix, blocked, validated, sent, error)
  - `validation_result` - Resultado da validação contra Bitrix
  - `block_reason` - Motivo de bloqueio (se aplicável)
  - `bitrix_contact_id` - ID no Bitrix após envio
  - `bitrix_deal_id` - ID do negócio no Bitrix

  ## Segurança
  - RLS habilitado
  - Apenas usuários autenticados podem acessar
  - Administradores e supervisores têm acesso completo

  ## Índices
  - `import_session_id` para agrupamento rápido
  - `normalized_phone` para detecção de duplicados
  - `status` para filtragem
*/

-- Criar tabela de staging
CREATE TABLE IF NOT EXISTS lead_import_staging (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_session_id uuid NOT NULL,
  
  -- Dados originais
  original_data jsonb NOT NULL,
  
  -- Dados normalizados
  normalized_phone text,
  normalized_email text,
  normalized_name text,
  normalized_cpf text,
  
  -- Status e validação
  status text NOT NULL DEFAULT 'pending',
  validation_result jsonb,
  block_reason text,
  duplicate_of uuid REFERENCES lead_import_staging(id),
  
  -- Integração Bitrix
  bitrix_contact_id text,
  bitrix_deal_id text,
  bitrix_sync_at timestamptz,
  
  -- Metadados
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  processed_at timestamptz,
  sent_at timestamptz,
  
  -- Restrições
  CONSTRAINT valid_status CHECK (status IN (
    'pending',
    'processing',
    'duplicate_internal',
    'duplicate_bitrix',
    'blocked',
    'validated',
    'ready_to_send',
    'sent',
    'error'
  ))
);

-- Criar tabela de sessões de importação
CREATE TABLE IF NOT EXISTS lead_import_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  filename text NOT NULL,
  total_rows int NOT NULL DEFAULT 0,
  
  -- Contadores
  total_loaded int NOT NULL DEFAULT 0,
  duplicates_removed int NOT NULL DEFAULT 0,
  blocked int NOT NULL DEFAULT 0,
  validated int NOT NULL DEFAULT 0,
  sent int NOT NULL DEFAULT 0,
  errors int NOT NULL DEFAULT 0,
  
  -- Status da sessão
  status text NOT NULL DEFAULT 'uploaded',
  
  -- Timestamps
  uploaded_at timestamptz DEFAULT now(),
  processed_at timestamptz,
  confirmed_at timestamptz,
  completed_at timestamptz,
  
  -- Metadados
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  
  CONSTRAINT valid_session_status CHECK (status IN (
    'uploaded',
    'processing',
    'awaiting_confirmation',
    'confirmed',
    'sending',
    'completed',
    'cancelled',
    'error'
  ))
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_lead_staging_session 
  ON lead_import_staging(import_session_id);

CREATE INDEX IF NOT EXISTS idx_lead_staging_phone 
  ON lead_import_staging(normalized_phone);

CREATE INDEX IF NOT EXISTS idx_lead_staging_status 
  ON lead_import_staging(status);

CREATE INDEX IF NOT EXISTS idx_lead_staging_created_by 
  ON lead_import_staging(created_by);

CREATE INDEX IF NOT EXISTS idx_import_sessions_created_by 
  ON lead_import_sessions(created_by);

CREATE INDEX IF NOT EXISTS idx_import_sessions_status 
  ON lead_import_sessions(status);

-- Habilitar RLS
ALTER TABLE lead_import_staging ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_import_sessions ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para lead_import_staging
CREATE POLICY "Authenticated users can view own staging leads"
  ON lead_import_staging FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid() OR
    (SELECT (auth.jwt()->>'role') IN ('administrador', 'supervisor', 'qualidade'))
  );

CREATE POLICY "Authenticated users can insert staging leads"
  ON lead_import_staging FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Authenticated users can update own staging leads"
  ON lead_import_staging FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Authenticated users can delete own staging leads"
  ON lead_import_staging FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- Políticas RLS para lead_import_sessions
CREATE POLICY "Authenticated users can view own import sessions"
  ON lead_import_sessions FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid() OR
    (SELECT (auth.jwt()->>'role') IN ('administrador', 'supervisor', 'qualidade'))
  );

CREATE POLICY "Authenticated users can insert import sessions"
  ON lead_import_sessions FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Authenticated users can update own import sessions"
  ON lead_import_sessions FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Authenticated users can delete own import sessions"
  ON lead_import_sessions FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- Função para limpar sessões antigas (30 dias)
CREATE OR REPLACE FUNCTION cleanup_old_import_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM lead_import_staging
  WHERE import_session_id IN (
    SELECT id FROM lead_import_sessions
    WHERE created_at < NOW() - INTERVAL '30 days'
  );
  
  DELETE FROM lead_import_sessions
  WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$;
