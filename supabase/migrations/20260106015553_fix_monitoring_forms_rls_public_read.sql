/*
  # Permitir Leitura Pública dos Formulários de Monitoria

  ## Mudanças
  1. Segurança
    - Remove política restrictiva de SELECT
    - Adiciona política permissiva para leitura pública de formulários ativos
*/

-- Remover política antiga
DROP POLICY IF EXISTS "monitoring_forms_select" ON monitoring_forms;

-- Nova política: permitir leitura para todos (autenticados ou não)
CREATE POLICY "monitoring_forms_select" 
ON monitoring_forms FOR SELECT 
USING (is_active = true);

-- Para categorias também
DROP POLICY IF EXISTS "monitoring_categories_select" ON monitoring_categories;
CREATE POLICY "monitoring_categories_select" 
ON monitoring_categories FOR SELECT 
USING (true);

-- Para itens também
DROP POLICY IF EXISTS "monitoring_items_select" ON monitoring_items;
CREATE POLICY "monitoring_items_select" 
ON monitoring_items FOR SELECT 
USING (true);
