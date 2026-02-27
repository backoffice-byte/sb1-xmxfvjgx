/*
  # Adicionar Tabela de Formulários de Monitoria

  ## Mudanças
  1. Novas Tabelas
    - `monitoring_forms`: Armazena os formulários de monitoria por produto/instituição
  
  2. Segurança
    - RLS habilitado
    - Políticas de leitura para todos autenticados
    - Políticas de escrita para qualidade e admin
*/

-- Criar tabela de formulários
CREATE TABLE IF NOT EXISTS monitoring_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  institution text NOT NULL,
  form_name text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE monitoring_forms ENABLE ROW LEVEL SECURITY;

-- Políticas de leitura (todos autenticados)
CREATE POLICY "monitoring_forms_select" ON monitoring_forms FOR SELECT TO authenticated USING (true);

-- Políticas de escrita (apenas qualidade e admin)
CREATE POLICY "monitoring_forms_insert" ON monitoring_forms FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')));

CREATE POLICY "monitoring_forms_update" ON monitoring_forms FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')));

CREATE POLICY "monitoring_forms_delete" ON monitoring_forms FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('administrador', 'qualidade')));

-- Adicionar índices
CREATE INDEX IF NOT EXISTS idx_monitoring_forms_product ON monitoring_forms(product);
CREATE INDEX IF NOT EXISTS idx_monitoring_forms_is_active ON monitoring_forms(is_active);
