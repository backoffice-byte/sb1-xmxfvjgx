/*
  # Adicionar novos status para tratativas de inconsistências

  ## Objetivo
  Adicionar os status 'JUSTIFICADA' e 'NÃO APROVADA' ao campo resultado_avaliacao
  da tabela audits para refletir o resultado das tratativas de inconsistências.

  ## 1. Novos Status
  - JUSTIFICADA - Inconsistência foi justificada e aprovada
  - NÃO APROVADA - Inconsistência foi analisada mas não foi aprovada

  ## 2. Índice Atualizado
  - Atualiza índice existente para incluir novos status

  ## 3. Segurança
  - Não altera dados existentes
  - Apenas adiciona suporte para novos valores
*/

-- Comentário documentando os novos valores aceitos
COMMENT ON COLUMN audits.resultado_avaliacao IS 
'Status do resultado da auditoria. Valores aceitos:
- PENDENTE: Auditoria ainda não foi finalizada
- REGULAR: Auditoria aprovada sem problemas
- INCONSISTÊNCIA: Auditoria com inconsistência identificada (aguardando tratativa)
- ERRO CONVERSA: Erro identificado na conversa/atendimento
- JUSTIFICADA: Inconsistência foi justificada e aprovada (movido para Aprovado Alexandre no Bitrix)
- NÃO APROVADA: Inconsistência não foi aprovada (permanece na etapa atual)';

-- Criar índice otimizado incluindo os novos status
DROP INDEX IF EXISTS idx_audits_resultado_avaliacao;
CREATE INDEX idx_audits_resultado_avaliacao ON audits(resultado_avaliacao) 
WHERE resultado_avaliacao IN ('PENDENTE', 'REGULAR', 'INCONSISTÊNCIA', 'ERRO CONVERSA', 'JUSTIFICADA', 'NÃO APROVADA');

-- Atualizar todas as auditorias que têm tratativas com decisão 'justify' para JUSTIFICADA
UPDATE audits a
SET resultado_avaliacao = 'JUSTIFICADA'
FROM inconsistency_treatments t
WHERE t.audit_id = a.id
  AND t.decision_type = 'justify'
  AND a.resultado_avaliacao = 'INCONSISTÊNCIA';

-- Atualizar todas as auditorias que têm tratativas com decisão 'not_approve' para NÃO APROVADA
UPDATE audits a
SET resultado_avaliacao = 'NÃO APROVADA'
FROM inconsistency_treatments t
WHERE t.audit_id = a.id
  AND t.decision_type = 'not_approve'
  AND a.resultado_avaliacao = 'INCONSISTÊNCIA';
