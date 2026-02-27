/*
  # Sistema de Acompanhamento de Produção e Metas Individuais

  ## Descrição
  Esta migração adiciona o sistema completo de acompanhamento de produção diária
  e metas individuais de matrículas, permitindo análise de performance por quadrantes.

  ## Alterações

  ### 1. Atualização na tabela consultants
    - Adiciona coluna `individual_goal` (numeric) - Meta diária individual de matrículas
    - Atualiza valores válidos para o campo `product` com novos departamentos/produtos

  ### 2. Nova tabela: daily_enrollments
    - `id` (uuid, primary key) - Identificador único do registro
    - `consultant_id` (uuid, foreign key) - Referência ao consultor
    - `date` (date) - Data da produção
    - `enrollments_count` (integer) - Número de matrículas realizadas no dia
    - `created_at` (timestamptz) - Data de criação do registro
    - `updated_at` (timestamptz) - Data de última atualização
    - Índice único em (consultant_id, date) para evitar duplicatas

  ## Segurança (RLS)
    - Todas as políticas seguem o padrão do sistema
    - Consultores podem ver apenas seus próprios registros
    - Supervisores e administradores têm acesso completo

  ## Notas Importantes
  - A meta individual permite calcular o atingimento diário
  - Os quadrantes de performance são calculados com base na média diária:
    - Q1: média ≥ 4.0 matrículas/dia
    - Q2: 3.0 a 3.99 matrículas/dia
    - Q3: 2.0 a 2.99 matrículas/dia
    - Q4: < 2.0 matrículas/dia
  - Departamentos/produtos atualizados para refletir estrutura real da HAG
*/

-- Adicionar campo de meta individual aos consultores
ALTER TABLE consultants 
ADD COLUMN IF NOT EXISTS individual_goal numeric(5,2) DEFAULT 3.0;

-- Atualizar comentário da coluna product
COMMENT ON COLUMN consultants.product IS 'Departamento/Produto atendido: Unicesumar Graduação, Unicesumar Continuada, Uninasselvi Graduação, Uninasselvi Omnichat, Integrado, UniBF, Fasul';

-- Atualizar comentário da coluna individual_goal
COMMENT ON COLUMN consultants.individual_goal IS 'Meta diária individual de matrículas (padrão: 3.0)';

-- Criar tabela de produção diária
CREATE TABLE IF NOT EXISTS daily_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL REFERENCES consultants(id) ON DELETE CASCADE,
  date date NOT NULL,
  enrollments_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT positive_enrollments CHECK (enrollments_count >= 0),
  CONSTRAINT unique_consultant_date UNIQUE (consultant_id, date)
);

-- Criar índices para otimizar consultas
CREATE INDEX IF NOT EXISTS idx_daily_enrollments_consultant 
  ON daily_enrollments(consultant_id);

CREATE INDEX IF NOT EXISTS idx_daily_enrollments_date 
  ON daily_enrollments(date);

CREATE INDEX IF NOT EXISTS idx_daily_enrollments_consultant_date 
  ON daily_enrollments(consultant_id, date DESC);

-- Habilitar RLS
ALTER TABLE daily_enrollments ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para daily_enrollments

-- Consultores podem ver apenas seus próprios registros
CREATE POLICY "Consultores podem ver própria produção"
  ON daily_enrollments
  FOR SELECT
  TO authenticated
  USING (
    consultant_id IN (
      SELECT id FROM consultants 
      WHERE profile_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('supervisor', 'administrador', 'avaliador')
    )
  );

-- Consultores podem inserir apenas seus próprios registros
CREATE POLICY "Consultores podem inserir própria produção"
  ON daily_enrollments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    consultant_id IN (
      SELECT id FROM consultants 
      WHERE profile_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('supervisor', 'administrador')
    )
  );

-- Consultores podem atualizar apenas seus próprios registros
CREATE POLICY "Consultores podem atualizar própria produção"
  ON daily_enrollments
  FOR UPDATE
  TO authenticated
  USING (
    consultant_id IN (
      SELECT id FROM consultants 
      WHERE profile_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('supervisor', 'administrador')
    )
  )
  WITH CHECK (
    consultant_id IN (
      SELECT id FROM consultants 
      WHERE profile_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('supervisor', 'administrador')
    )
  );

-- Apenas supervisores e administradores podem deletar
CREATE POLICY "Supervisores podem deletar produção"
  ON daily_enrollments
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('supervisor', 'administrador')
    )
  );

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_daily_enrollments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at
DROP TRIGGER IF EXISTS update_daily_enrollments_updated_at_trigger ON daily_enrollments;
CREATE TRIGGER update_daily_enrollments_updated_at_trigger
  BEFORE UPDATE ON daily_enrollments
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_enrollments_updated_at();
