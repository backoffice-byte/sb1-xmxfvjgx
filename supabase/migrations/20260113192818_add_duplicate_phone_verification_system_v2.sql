/*
  # Sistema de Verificação de Duplicidade de Telefone

  1. Alterações na Tabela leads_criados
    - Adiciona campos normalizados (telefone, email, nome, CPF)
    - Permite rastreamento completo dos leads enviados ao Bitrix
  
  2. Nova Tabela: lead_verification_log
    - Registra todas as verificações de duplicidade
    - Armazena telefone original, normalizado, resultado e timestamp
    - Rastreabilidade completa de todas as consultas
  
  3. Função: check_phone_duplicate
    - Verifica se telefone já existe no sistema
    - Consulta leads_criados (histórico) e lead_import_staging (processamento atual)
    - Retorna informações detalhadas sobre duplicidade
  
  4. Índices
    - Otimiza busca por telefone normalizado
    - Melhora performance das verificações
  
  5. Segurança (RLS)
    - Políticas para usuários autenticados
    - Controle de acesso aos logs de verificação
*/

-- Adicionar campos normalizados à tabela leads_criados
ALTER TABLE leads_criados 
  ADD COLUMN IF NOT EXISTS telefone_normalizado text,
  ADD COLUMN IF NOT EXISTS email_normalizado text,
  ADD COLUMN IF NOT EXISTS nome_normalizado text,
  ADD COLUMN IF NOT EXISTS cpf_normalizado text,
  ADD COLUMN IF NOT EXISTS dados_contato jsonb;

-- Criar índice para busca rápida por telefone normalizado
CREATE INDEX IF NOT EXISTS idx_leads_criados_telefone_normalizado 
  ON leads_criados(telefone_normalizado) 
  WHERE telefone_normalizado IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_lead_import_staging_normalized_phone 
  ON lead_import_staging(normalized_phone) 
  WHERE normalized_phone IS NOT NULL;

-- Tabela de log de verificações de duplicidade
CREATE TABLE IF NOT EXISTS lead_verification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telefone_original text NOT NULL,
  telefone_normalizado text NOT NULL,
  resultado text NOT NULL CHECK (resultado IN ('novo', 'duplicado')),
  duplicado_de_tabela text,
  duplicado_de_id uuid,
  verificado_por uuid REFERENCES profiles(id),
  import_session_id uuid REFERENCES lead_import_sessions(id),
  created_at timestamptz DEFAULT now()
);

-- Índices na tabela de log
CREATE INDEX IF NOT EXISTS idx_verification_log_telefone 
  ON lead_verification_log(telefone_normalizado);

CREATE INDEX IF NOT EXISTS idx_verification_log_session 
  ON lead_verification_log(import_session_id);

CREATE INDEX IF NOT EXISTS idx_verification_log_created_at 
  ON lead_verification_log(created_at DESC);

-- Habilitar RLS na tabela de log
ALTER TABLE lead_verification_log ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para lead_verification_log
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'lead_verification_log' 
    AND policyname = 'Usuários autenticados podem visualizar logs de verificação'
  ) THEN
    CREATE POLICY "Usuários autenticados podem visualizar logs de verificação"
      ON lead_verification_log FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'lead_verification_log' 
    AND policyname = 'Usuários autenticados podem inserir logs de verificação'
  ) THEN
    CREATE POLICY "Usuários autenticados podem inserir logs de verificação"
      ON lead_verification_log FOR INSERT
      TO authenticated
      WITH CHECK (verificado_por = (auth.jwt()->>'sub')::uuid);
  END IF;
END $$;

-- Remover função antiga se existir
DROP FUNCTION IF EXISTS check_phone_duplicate(text, uuid);
DROP FUNCTION IF EXISTS check_phones_batch(text[], uuid);

-- Função para verificar duplicidade de telefone
CREATE FUNCTION check_phone_duplicate(
  p_telefone_normalizado text,
  p_import_session_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exists_in_leads boolean;
  v_exists_in_staging boolean;
  v_lead_id uuid;
  v_staging_id uuid;
  v_result jsonb;
  v_user_id uuid;
BEGIN
  -- Obter ID do usuário atual
  v_user_id := (auth.jwt()->>'sub')::uuid;
  
  -- Verificar se já existe em leads_criados (histórico)
  SELECT EXISTS(
    SELECT 1 
    FROM leads_criados 
    WHERE telefone_normalizado = p_telefone_normalizado
  ) INTO v_exists_in_leads;
  
  -- Se encontrou em leads_criados, pegar o ID
  IF v_exists_in_leads THEN
    SELECT id INTO v_lead_id
    FROM leads_criados 
    WHERE telefone_normalizado = p_telefone_normalizado
    LIMIT 1;
  END IF;
  
  -- Verificar se já existe em lead_import_staging (exceto da sessão atual)
  SELECT EXISTS(
    SELECT 1 
    FROM lead_import_staging 
    WHERE normalized_phone = p_telefone_normalizado
      AND status IN ('validated', 'sent')
      AND (p_import_session_id IS NULL OR import_session_id != p_import_session_id)
  ) INTO v_exists_in_staging;
  
  -- Se encontrou em staging, pegar o ID
  IF v_exists_in_staging THEN
    SELECT id INTO v_staging_id
    FROM lead_import_staging 
    WHERE normalized_phone = p_telefone_normalizado
      AND status IN ('validated', 'sent')
      AND (p_import_session_id IS NULL OR import_session_id != p_import_session_id)
    LIMIT 1;
  END IF;
  
  -- Montar resultado
  v_result := jsonb_build_object(
    'is_duplicate', v_exists_in_leads OR v_exists_in_staging,
    'found_in_leads_criados', v_exists_in_leads,
    'found_in_staging', v_exists_in_staging,
    'lead_id', v_lead_id,
    'staging_id', v_staging_id,
    'duplicate_reason', 
      CASE 
        WHEN v_exists_in_leads THEN 'Telefone já enviado ao Bitrix anteriormente'
        WHEN v_exists_in_staging THEN 'Telefone já processado em outra importação'
        ELSE NULL
      END
  );
  
  -- Registrar log da verificação
  INSERT INTO lead_verification_log (
    telefone_original,
    telefone_normalizado,
    resultado,
    duplicado_de_tabela,
    duplicado_de_id,
    verificado_por,
    import_session_id
  ) VALUES (
    p_telefone_normalizado,
    p_telefone_normalizado,
    CASE WHEN v_exists_in_leads OR v_exists_in_staging THEN 'duplicado' ELSE 'novo' END,
    CASE 
      WHEN v_exists_in_leads THEN 'leads_criados'
      WHEN v_exists_in_staging THEN 'lead_import_staging'
      ELSE NULL
    END,
    COALESCE(v_lead_id, v_staging_id),
    v_user_id,
    p_import_session_id
  );
  
  RETURN v_result;
END;
$$;

-- Função para verificar múltiplos telefones de uma vez (batch)
CREATE FUNCTION check_phones_batch(
  p_telefones text[],
  p_import_session_id uuid DEFAULT NULL
)
RETURNS TABLE (
  telefone text,
  is_duplicate boolean,
  duplicate_reason text,
  found_in_leads_criados boolean,
  found_in_staging boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    unnest.telefone,
    (check_phone_duplicate(unnest.telefone, p_import_session_id)->>'is_duplicate')::boolean,
    check_phone_duplicate(unnest.telefone, p_import_session_id)->>'duplicate_reason',
    (check_phone_duplicate(unnest.telefone, p_import_session_id)->>'found_in_leads_criados')::boolean,
    (check_phone_duplicate(unnest.telefone, p_import_session_id)->>'found_in_staging')::boolean
  FROM unnest(p_telefones) AS unnest(telefone);
END;
$$;

-- Comentários para documentação
COMMENT ON FUNCTION check_phone_duplicate IS 
  'Verifica se um telefone normalizado já existe no sistema (leads_criados ou lead_import_staging). Retorna informações detalhadas sobre duplicidade e registra log.';

COMMENT ON FUNCTION check_phones_batch IS 
  'Verifica múltiplos telefones de uma vez. Útil para validação em lote durante importação.';

COMMENT ON TABLE lead_verification_log IS 
  'Registra todas as verificações de duplicidade de telefone realizadas no sistema. Permite auditoria completa.';
