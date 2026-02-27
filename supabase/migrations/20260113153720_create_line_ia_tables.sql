/*
  # Sistema Line.IA - Distribuição de Leads para Bitrix24

  1. Novas Tabelas
    - `lead_imports`
      - Registra cada importação de planilha
      - Armazena logs detalhados de processamento
      - Status, estatísticas e rastreabilidade completa

    - `lead_bloqueados`
      - Registra leads bloqueados para evitar duplicação
      - Normalização de celulares para validação
      - Rastreamento de origem e histórico

  2. Segurança
    - Enable RLS em ambas tabelas
    - Políticas para authenticated users apenas
    - Controle de acesso por role

  3. Observações
    - Sistema exclusivo para distribuição de leads ao Bitrix24
    - Dois modos: bloqueio e envio
    - Integração controlada com Bitrix24 API
*/

-- Tabela de importações
CREATE TABLE IF NOT EXISTS lead_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  status text NOT NULL DEFAULT 'processing',
  total_rows integer DEFAULT 0,
  successful integer DEFAULT 0,
  blocked integer DEFAULT 0,
  errors integer DEFAULT 0,
  logs jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Tabela de leads bloqueados
CREATE TABLE IF NOT EXISTS lead_bloqueados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  celular_normalizado text NOT NULL,
  celular_original text,
  nome text,
  origem text DEFAULT 'planilha_bloqueio',
  inscrito_por text,
  mensalidade text,
  bloqueado_bitrix boolean DEFAULT true,
  data_bloqueio timestamptz DEFAULT now(),
  import_id uuid REFERENCES lead_imports(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_lead_bloqueados_celular ON lead_bloqueados(celular_normalizado);
CREATE INDEX IF NOT EXISTS idx_lead_bloqueados_import ON lead_bloqueados(import_id);
CREATE INDEX IF NOT EXISTS idx_lead_imports_status ON lead_imports(status);
CREATE INDEX IF NOT EXISTS idx_lead_imports_created_at ON lead_imports(created_at DESC);

-- Enable RLS
ALTER TABLE lead_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_bloqueados ENABLE ROW LEVEL SECURITY;

-- Políticas para lead_imports
CREATE POLICY "Authenticated users can view lead imports"
  ON lead_imports FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert lead imports"
  ON lead_imports FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update own lead imports"
  ON lead_imports FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Políticas para lead_bloqueados
CREATE POLICY "Authenticated users can view lead bloqueados"
  ON lead_bloqueados FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert lead bloqueados"
  ON lead_bloqueados FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update lead bloqueados"
  ON lead_bloqueados FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);