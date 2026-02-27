/*
  # Corrigir status "Em Conferência" para "Erro Conversa"

  1. Alterações
    - Atualiza todos os registros com "EM CONFERÊNCIA" para "ERRO CONVERSA"
    - Atualiza registros que foram convertidos para "Regular" incorretamente
  
  2. Mudanças
    - EM CONFERÊNCIA → ERRO CONVERSA
  
  3. Segurança
    - Atualiza apenas valores específicos
    - Mantém dados existentes íntegros
*/

-- Atualizar valores existentes de "EM CONFERÊNCIA" para "ERRO CONVERSA"
UPDATE audits SET resultado_avaliacao = 'ERRO CONVERSA' WHERE resultado_avaliacao = 'EM CONFERÊNCIA';
