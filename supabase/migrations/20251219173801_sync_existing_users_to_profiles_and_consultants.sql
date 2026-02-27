/*
  # Sincronizar usuários existentes com profiles e consultants

  1. Migração de Dados
    - Cria profiles para todos os usuários em auth.users que não têm profile
    - Cria consultants para todos os profiles que não têm consultant
  
  2. Observações
    - Mantém dados existentes intactos
    - Usa dados do raw_user_meta_data quando disponível
    - Define valores padrão apropriados
    - Mapeia roles inválidos para 'consultor'
*/

-- Criar profiles para usuários que não têm
INSERT INTO profiles (id, email, full_name, role, phone, created_at, updated_at)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)) as full_name,
  CASE 
    WHEN u.raw_user_meta_data->>'role' IN ('consultor', 'supervisor', 'administrador') 
    THEN (u.raw_user_meta_data->>'role')::user_role
    ELSE 'consultor'::user_role
  END as role,
  u.raw_user_meta_data->>'phone' as phone,
  u.created_at,
  NOW()
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- Criar consultants para profiles que não têm
INSERT INTO consultants (profile_id, hire_date, status, product)
SELECT 
  p.id,
  CURRENT_DATE as hire_date,
  'ativo' as status,
  NULL as product
FROM profiles p
LEFT JOIN consultants c ON c.profile_id = p.id
WHERE c.id IS NULL;
