/*
  # Remover módulo Vendas

  1. Mudanças
    - Remover permissões do módulo Vendas
    - Remover módulo Vendas do sistema
    
  2. Detalhes
    - Remove todas as permissões associadas ao módulo
    - Remove o módulo da tabela system_modules
*/

-- Remover permissões do módulo Vendas
DELETE FROM role_permissions 
WHERE module_id IN (
  SELECT id FROM system_modules WHERE module_key = 'vendas'
);

-- Remover o módulo Vendas
DELETE FROM system_modules 
WHERE module_key = 'vendas';
