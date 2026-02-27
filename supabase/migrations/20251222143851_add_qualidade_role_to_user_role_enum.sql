/*
  # Adicionar perfil Qualidade

  ## Descrição
  Adiciona o novo perfil 'qualidade' ao tipo user_role do banco de dados.
  Este perfil terá permissões restritas a módulos específicos de qualidade.

  ## Mudanças
  1. Adiciona 'qualidade' ao enum user_role
*/

-- Adicionar novo perfil 'qualidade' ao tipo user_role
DO $$ 
BEGIN
  -- Verificar se o valor já existe antes de adicionar
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'qualidade' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
  ) THEN
    ALTER TYPE user_role ADD VALUE 'qualidade';
  END IF;
END $$;
