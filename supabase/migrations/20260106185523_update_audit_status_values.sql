/*
  # Padronizar valores do campo resultado_avaliacao

  1. Alterações
    - Atualiza valores de status em MAIÚSCULAS para formato com capitalização correta
    - Define novo padrão como 'Pendente'
    - Mantém apenas 4 status válidos: Pendente, Regular, Inconsistência, Erro Conversa
  
  2. Mudanças
    - PENDENTE → Pendente
    - REGULAR → Regular
    - INCONSISTÊNCIA → Inconsistência
    - EM CONFERÊNCIA → Regular
    - ERRO CONVERSA → Erro Conversa
  
  3. Segurança
    - Atualiza apenas valores específicos
    - Mantém dados existentes íntegros
*/

-- Atualizar valores existentes para o novo formato
UPDATE audits SET resultado_avaliacao = 'Pendente' WHERE resultado_avaliacao = 'PENDENTE';
UPDATE audits SET resultado_avaliacao = 'Regular' WHERE resultado_avaliacao = 'REGULAR';
UPDATE audits SET resultado_avaliacao = 'Inconsistência' WHERE resultado_avaliacao = 'INCONSISTÊNCIA';
UPDATE audits SET resultado_avaliacao = 'Regular' WHERE resultado_avaliacao = 'EM CONFERÊNCIA';
UPDATE audits SET resultado_avaliacao = 'Erro Conversa' WHERE resultado_avaliacao = 'ERRO CONVERSA';

-- Alterar o valor padrão da coluna
ALTER TABLE audits ALTER COLUMN resultado_avaliacao SET DEFAULT 'Pendente';

-- Criar índice para melhorar performance de consultas por status
CREATE INDEX IF NOT EXISTS idx_audits_resultado_avaliacao_new ON audits(resultado_avaliacao) WHERE resultado_avaliacao IN ('Pendente', 'Regular', 'Inconsistência', 'Erro Conversa');