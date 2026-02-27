/*
  # Criar tabela de Leads Criados - Auditoria Bitrix24

  1. Nova Tabela
    - `leads_criados` - Armazena todos os leads criados no pipeline Unicesumar Graduação
    - Campos de auditoria completos incluindo:
      - Dados do deal (ID, título, pipeline)
      - Datas de criação e distribuição
      - Responsáveis (inicial e final)
      - Origem do lead (CRM ou FORA do CRM)
      - Flags de desvio de governança
      - Histórico de transferências
      - Status de ganho

  2. Segurança
    - Enable RLS na tabela
    - Adicionar políticas para usuários autenticados

  3. Índices
    - Criar índices para melhor performance em queries
*/

-- Criar tabela leads_criados
CREATE TABLE IF NOT EXISTS leads_criados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Dados do Deal
  bitrix_deal_id text NOT NULL UNIQUE,
  titulo_negocio text NOT NULL,
  pipeline_id text NOT NULL DEFAULT '16',
  pipeline_nome text NOT NULL DEFAULT 'Unicesumar Graduação',
  
  -- Datas (UTC e Brasil)
  data_criacao_deal_utc timestamptz,
  data_criacao_deal_br timestamptz,
  data_distribuicao_utc timestamptz,
  data_distribuicao_br timestamptz,
  data_ganho_utc timestamptz,
  data_ganho_br timestamptz,
  
  -- Criação
  criado_por_id text DEFAULT '',
  criado_por_nome text DEFAULT '',
  origem_do_lead text DEFAULT '',
  
  -- Responsáveis
  responsavel_inicial_id text DEFAULT '',
  responsavel_inicial_nome text DEFAULT '',
  responsavel_final_id text DEFAULT '',
  responsavel_final_nome text DEFAULT '',
  
  -- Etapas
  etapa_inicial text DEFAULT '',
  etapa_atual text DEFAULT '',
  pipeline_origem text DEFAULT '',
  etapa_no_momento text DEFAULT '',
  
  -- Flags de Desvio
  flag_ganho boolean DEFAULT false,
  flag_desvio_responsavel boolean DEFAULT false,
  flag_desvio_etapa boolean DEFAULT false,
  flag_moved_pipeline boolean DEFAULT false,
  
  -- Status
  status_governanca text DEFAULT 'OK',
  
  -- Transferências (JSON)
  transferencias jsonb DEFAULT '[]'::jsonb,
  total_transferencias integer DEFAULT 0,
  
  -- Metadados
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE leads_criados ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Authenticated users can read leads_criados"
  ON leads_criados
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert leads_criados"
  ON leads_criados
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update leads_criados"
  ON leads_criados
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete leads_criados"
  ON leads_criados
  FOR DELETE
  TO authenticated
  USING (true);

-- Índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_leads_criados_bitrix_deal_id ON leads_criados(bitrix_deal_id);
CREATE INDEX IF NOT EXISTS idx_leads_criados_data_criacao ON leads_criados(data_criacao_deal_br);
CREATE INDEX IF NOT EXISTS idx_leads_criados_origem ON leads_criados(origem_do_lead);
CREATE INDEX IF NOT EXISTS idx_leads_criados_status ON leads_criados(status_governanca);
CREATE INDEX IF NOT EXISTS idx_leads_criados_responsavel_final ON leads_criados(responsavel_final_nome);

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_leads_criados_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_leads_criados_updated_at
  BEFORE UPDATE ON leads_criados
  FOR EACH ROW
  EXECUTE FUNCTION update_leads_criados_updated_at();
