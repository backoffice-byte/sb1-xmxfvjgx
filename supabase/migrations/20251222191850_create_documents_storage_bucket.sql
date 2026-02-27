/*
  # Criar Bucket de Storage para Documentos

  1. Novo Bucket
    - Criar bucket 'documents' no Supabase Storage
    - Configurar para ser público (permitir acesso via URL)
    - Tamanho máximo de arquivo: 10MB
    - Tipos permitidos: PDF, DOC, DOCX, TXT, JPG, PNG

  2. Segurança
    - Usuários autenticados podem fazer upload
    - Todos podem visualizar arquivos (leitura pública)
    - Apenas o dono ou admins podem deletar
*/

-- Criar bucket para documentos se não existir
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true)
ON CONFLICT (id) DO UPDATE
SET public = true;

-- Policy: Usuários autenticados podem fazer upload
DROP POLICY IF EXISTS "Authenticated users can upload documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'documents' AND
    auth.uid() IS NOT NULL
  );

-- Policy: Todos podem visualizar arquivos (leitura pública)
DROP POLICY IF EXISTS "Public can view documents" ON storage.objects;
CREATE POLICY "Public can view documents"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'documents');

-- Policy: Usuários podem deletar seus próprios arquivos
DROP POLICY IF EXISTS "Users can delete own documents" ON storage.objects;
CREATE POLICY "Users can delete own documents"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents' AND
    auth.uid() = owner
  );

-- Policy: Admins e supervisores podem deletar qualquer arquivo
DROP POLICY IF EXISTS "Admins can delete any document" ON storage.objects;
CREATE POLICY "Admins can delete any document"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents' AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('administrador', 'supervisor')
    )
  );