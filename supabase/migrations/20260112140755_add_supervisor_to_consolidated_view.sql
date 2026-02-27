/*
  # Adicionar supervisor_id à view consolidada

  1. Alteração
    - Adiciona campo supervisor_id à view collaborator_consolidated_stats
    - Permite filtrar colaboradores por supervisor

  2. Objetivo
    - Permitir que supervisores vejam apenas seus colaboradores
    - Manter a funcionalidade de filtro de supervisor em formulários
*/

-- Recriar view com campo supervisor_id
DROP VIEW IF EXISTS collaborator_consolidated_stats;

CREATE VIEW collaborator_consolidated_stats AS
SELECT 
  c.id as consultant_id,
  c.profile_id,
  c.supervisor_id,
  prof.full_name,
  prof.email,
  prof.phone,
  c.status,
  c.job_title,
  c.department,
  c.product,
  c.bitrix_id,
  c.hour_bank_balance,
  c.behavioral_description,
  c.profile_test_result,
  c.profile_test_date,
  
  -- Auditorias de Qualidade
  COUNT(DISTINCT qa.id) as total_quality_audits,
  ROUND(COALESCE(AVG(qa.score), 0)::numeric, 2) as avg_quality_score,
  MAX(qa.audit_date) as last_quality_audit_date,
  
  -- Monitorias
  COUNT(DISTINCT me.id) as total_monitoring_evaluations,
  ROUND(COALESCE(AVG(me.total_score), 0)::numeric, 2) as avg_monitoring_score,
  MAX(me.evaluation_date) as last_monitoring_date,
  
  -- Mentorias
  COUNT(DISTINCT ms.id) as total_mentoring_sessions,
  COUNT(DISTINCT CASE WHEN ms.status = 'concluida' THEN ms.id END) as mentoring_completed,
  MAX(ms.session_date) as last_mentoring_date,
  
  -- Ocorrências
  COUNT(DISTINCT o.id) as total_occurrences,
  COUNT(DISTINCT CASE WHEN o.status = 'open' THEN o.id END) as occurrences_open,
  COUNT(DISTINCT CASE WHEN o.status = 'resolved' THEN o.id END) as occurrences_resolved,
  
  -- Acompanhamentos (Personals)
  COUNT(DISTINCT p.id) as total_personals,
  
  -- Vendas (Deal Wins)
  COUNT(DISTINCT dw.id) as total_deals,
  COALESCE(SUM(dw.value), 0) as total_deal_value,
  
  -- Justificativas
  COUNT(DISTINCT j.id) as total_justifications,
  
  -- Tratativas de inconsistências
  COUNT(DISTINCT it.id) as total_inconsistency_treatments

FROM consultants c
LEFT JOIN profiles prof ON c.profile_id = prof.id
LEFT JOIN quality_audits qa ON c.id = qa.consultant_id
LEFT JOIN monitoring_evaluations me ON c.id = me.consultant_id
LEFT JOIN mentoring_sessions ms ON c.id = ms.consultant_id
LEFT JOIN occurrences o ON c.id = o.consultant_id
LEFT JOIN personals p ON c.id = p.consultant_id
LEFT JOIN deal_wins dw ON c.id = dw.consultant_id
LEFT JOIN justifications j ON prof.full_name = j.consultant_name
LEFT JOIN inconsistency_treatments it ON prof.full_name = it.consultant_name

GROUP BY 
  c.id, c.profile_id, c.supervisor_id, prof.full_name, prof.email, prof.phone, c.status, 
  c.job_title, c.department, c.product, c.bitrix_id, c.hour_bank_balance,
  c.behavioral_description, c.profile_test_result, c.profile_test_date;

-- Grant access to authenticated users
GRANT SELECT ON collaborator_consolidated_stats TO authenticated;

-- Add comment
COMMENT ON VIEW collaborator_consolidated_stats IS 'View consolidada com todas as estatísticas e informações dos colaboradores incluindo supervisor_id';
