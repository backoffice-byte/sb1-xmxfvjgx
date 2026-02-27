/*
  # Permitir leitura anônima dos pipelines do Bitrix
  
  1. Mudanças
    - Adiciona política para permitir que usuários não autenticados leiam pipelines
    - Necessário para o ProductContext carregar produtos antes da autenticação
  
  2. Segurança
    - Os pipelines são dados de configuração não sensíveis
    - Apenas leitura é permitida para usuários anônimos
    - Operações de escrita continuam restritas a administradores
*/

-- Remover política antiga que só permitia leitura autenticada
DROP POLICY IF EXISTS "Authenticated users can read pipelines" ON bitrix_pipelines;

-- Criar nova política que permite leitura para todos (incluindo anônimos)
CREATE POLICY "Anyone can read pipelines"
  ON bitrix_pipelines
  FOR SELECT
  TO anon, authenticated
  USING (true);
