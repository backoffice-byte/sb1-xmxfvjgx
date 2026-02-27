/*
  # Adicionar políticas RLS para tabela audits
  
  1. Segurança
    - Enable RLS na tabela audits
    - Auditores e administradores podem ler e atualizar auditorias
    - Consultores podem ver suas próprias auditorias
    - Apenas administradores podem deletar auditorias
*/

-- Habilitar RLS
ALTER TABLE audits ENABLE ROW LEVEL SECURITY;

-- Políticas de leitura
CREATE POLICY "Auditores e admins podem ler auditorias"
  ON audits
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador', 'supervisor')
    )
  );

CREATE POLICY "Consultores podem ver próprias auditorias"
  ON audits
  FOR SELECT
  TO authenticated
  USING (
    consultor IN (
      SELECT profiles.full_name
      FROM profiles
      WHERE profiles.id = auth.uid()
    )
  );

-- Políticas de atualização
CREATE POLICY "Auditores e admins podem atualizar auditorias"
  ON audits
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador')
    )
  );

-- Políticas de inserção
CREATE POLICY "Auditores e admins podem criar auditorias"
  ON audits
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('qualidade', 'administrador')
    )
  );

-- Políticas de deleção
CREATE POLICY "Admins podem deletar auditorias"
  ON audits
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'administrador'
    )
  );
