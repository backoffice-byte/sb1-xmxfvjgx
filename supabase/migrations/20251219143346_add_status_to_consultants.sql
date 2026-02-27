/*
  # Adicionar coluna status à tabela consultants
  
  ## Mudanças
  1. Adiciona coluna `status` do tipo `user_status` à tabela `consultants`
  2. Define o valor padrão como 'ativo'
  3. Sincroniza o status inicial com a tabela `profiles`
  
  ## Notas
  - Esta mudança resolve o erro de coluna não encontrada nas queries
  - O status pode ser gerenciado independentemente do status do profile
*/

-- Adicionar coluna status à tabela consultants se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'consultants' AND column_name = 'status'
  ) THEN
    ALTER TABLE consultants ADD COLUMN status user_status NOT NULL DEFAULT 'ativo';
  END IF;
END $$;

-- Sincronizar status inicial com profiles
UPDATE consultants c
SET status = p.status::user_status
FROM profiles p
WHERE c.profile_id = p.id AND c.status = 'ativo';
