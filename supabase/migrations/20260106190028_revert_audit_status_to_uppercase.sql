/*
  # Reverter valores do campo resultado_avaliacao para formato original

  1. Alterações
    - Reverte valores de status para MAIÚSCULAS (formato original)
    - Restaura padrão como 'PENDENTE'
    - Mantém 4 status principais
  
  2. Mudanças
    - Pendente → PENDENTE
    - Regular → REGULAR
    - Inconsistência → INCONSISTÊNCIA
    - Erro Conversa → Remove (volta para formato original)
  
  3. Segurança
    - Atualiza apenas valores específicos
    - Mantém dados existentes íntegros
*/

-- Reverter valores para o formato original em MAIÚSCULAS
UPDATE audits SET resultado_avaliacao = 'PENDENTE' WHERE resultado_avaliacao = 'Pendente';
UPDATE audits SET resultado_avaliacao = 'REGULAR' WHERE resultado_avaliacao = 'Regular';
UPDATE audits SET resultado_avaliacao = 'INCONSISTÊNCIA' WHERE resultado_avaliacao = 'Inconsistência';
UPDATE audits SET resultado_avaliacao = 'ERRO CONVERSA' WHERE resultado_avaliacao = 'Erro Conversa';

-- Restaurar o valor padrão da coluna
ALTER TABLE audits ALTER COLUMN resultado_avaliacao SET DEFAULT 'PENDENTE';

-- Remover índice criado anteriormente
DROP INDEX IF EXISTS idx_audits_resultado_avaliacao_new;