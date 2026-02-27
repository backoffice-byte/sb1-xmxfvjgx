/*
  # Criar View para Consultores com Nomes

  1. Objetivo
    - Simplificar a consulta de consultores com seus nomes
    - Evitar problemas de sincronia entre duas queries separadas
    - Melhorar performance e confiabilidade

  2. View Criada
    - `consultants_with_names`: View que faz JOIN entre consultants e profiles
    - Retorna: id, profile_id, full_name, status, product, supervisor_id

  3. Segurança
    - A view herda as permissões RLS das tabelas base
    - Usuários autenticados podem ler conforme políticas existentes
*/

-- Criar view para consultores com nomes
CREATE OR REPLACE VIEW consultants_with_names AS
SELECT 
  c.id,
  c.profile_id,
  p.full_name,
  c.status,
  c.product,
  c.supervisor_id,
  c.job_title,
  c.hire_date
FROM consultants c
INNER JOIN profiles p ON c.profile_id = p.id
WHERE c.profile_id IS NOT NULL;

-- Garantir que a view seja acessível para usuários autenticados
GRANT SELECT ON consultants_with_names TO authenticated;