/*
  # Mover Vendas para submenu de Qualidade
  
  ## Descrição
  Move o módulo "Vendas" para ser um item do submenu de "Qualidade".
  
  ## Mudanças
  
  1. Atualizar módulo Vendas
    - Define parent_module_id para apontar ao módulo "qualidade"
    - Ajusta display_order para aparecer após outros submódulos
    - Atualiza module_key para seguir padrão de submódulos
*/

-- Mover Vendas para dentro do submenu de Qualidade
UPDATE system_modules
SET 
  parent_module_id = (SELECT id FROM system_modules WHERE module_key = 'qualidade'),
  display_order = 3,
  module_key = 'qualidade-vendas'
WHERE module_key IN ('vendas', 'qualidade-vendas');

-- Atualizar permissões para usar o novo module_key
UPDATE role_permissions
SET module_id = (SELECT id FROM system_modules WHERE module_key = 'qualidade-vendas')
WHERE module_id IN (
  SELECT id FROM system_modules WHERE module_key = 'qualidade-vendas'
);
