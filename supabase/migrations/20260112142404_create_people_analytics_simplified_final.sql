/*
  # Sistema de People Analytics - Gente e Cultura

  1. Views Criadas
    - `people_analytics_consolidated` - Consolida métricas essenciais de cada colaborador
    - `people_analytics_timeline` - Evolução temporal das métricas

  2. Métricas Incluídas
    - Auditorias de qualidade (scores, totais, última auditoria)
    - Monitorias (scores, totais, última monitoria)
    - Mentorias (pendentes, concluídas, scores)
    - Acompanhamentos presenciais (receptividade)
    - Ocorrências (abertas, resolvidas)
    - Vendas (total, valor médio, valor total)
    - Score geral de performance (0-100)

  3. Security
    - Views acessíveis por usuários autenticados
*/

-- View consolidada de People Analytics
CREATE OR REPLACE VIEW people_analytics_consolidated AS
WITH consultant_base AS (
  SELECT 
    c.id as consultant_id,
    c.profile_id,
    p.full_name as consultant_name,
    p.email,
    c.product,
    c.status,
    c.hire_date,
    c.supervisor_id,
    sup.full_name as supervisor_name,
    c.job_title,
    c.created_at as registration_date
  FROM consultants c
  LEFT JOIN profiles p ON p.id = c.profile_id
  LEFT JOIN profiles sup ON sup.id = c.supervisor_id
),
audits_stats AS (
  SELECT 
    consultant_id,
    COUNT(*) as total_audits,
    COUNT(*) FILTER (WHERE status = 'concluido') as audits_completed,
    COUNT(*) FILTER (WHERE status = 'pendente') as audits_pending,
    AVG(score) FILTER (WHERE score IS NOT NULL) as avg_audit_score,
    MAX(audit_date) as last_audit_date
  FROM quality_audits
  GROUP BY consultant_id
),
monitoring_stats AS (
  SELECT 
    me.consultant_id,
    COUNT(DISTINCT me.id) as total_monitorings,
    AVG((ms.score_given / NULLIF(ms.max_score, 0)) * 100) FILTER (WHERE ms.score_given IS NOT NULL AND ms.max_score > 0) as avg_monitoring_score,
    MAX(me.evaluation_date) as last_monitoring_date
  FROM monitoring_evaluations me
  LEFT JOIN monitoring_scores ms ON ms.evaluation_id = me.id
  GROUP BY me.consultant_id
),
mentoring_stats AS (
  SELECT 
    consultant_id,
    COUNT(*) as total_mentorings,
    COUNT(*) FILTER (WHERE status = 'pendente') as mentorings_pending,
    COUNT(*) FILTER (WHERE status = 'concluida') as mentorings_completed,
    AVG(score_total) FILTER (WHERE score_total IS NOT NULL) as avg_mentoring_score,
    MAX(session_date) as last_mentoring_date
  FROM mentoring_sessions
  GROUP BY consultant_id
),
personals_stats AS (
  SELECT 
    consultant_id,
    COUNT(*) as total_personals,
    AVG(
      CASE receptiveness_level
        WHEN 'excelente' THEN 5
        WHEN 'boa' THEN 4
        WHEN 'regular' THEN 3
        WHEN 'baixa' THEN 2
        WHEN 'resistente' THEN 1
        ELSE NULL
      END
    ) as avg_receptiveness_score,
    MAX(personal_date) as last_personal_date
  FROM personals
  GROUP BY consultant_id
),
occurrence_stats AS (
  SELECT 
    consultant_id,
    COUNT(*) as total_occurrences,
    COUNT(*) FILTER (WHERE status = 'aberta') as occurrences_open,
    COUNT(*) FILTER (WHERE status = 'resolvida') as occurrences_resolved,
    MAX(occurrence_date) as last_occurrence_date
  FROM occurrences
  GROUP BY consultant_id
),
sales_stats AS (
  SELECT 
    consultant_id,
    COUNT(*) as total_sales,
    SUM(value) as total_sales_value,
    AVG(value) as avg_deal_value,
    MAX(date_won) as last_sale_date
  FROM deal_wins
  WHERE consultant_id IS NOT NULL
  GROUP BY consultant_id
)
SELECT 
  cb.*,
  
  -- Auditorias
  COALESCE(aus.total_audits, 0) as total_audits,
  COALESCE(aus.audits_completed, 0) as audits_completed,
  COALESCE(aus.audits_pending, 0) as audits_pending,
  ROUND(COALESCE(aus.avg_audit_score, 0), 2) as avg_audit_score,
  aus.last_audit_date,
  
  -- Monitorias
  COALESCE(ms.total_monitorings, 0) as total_monitorings,
  ROUND(COALESCE(ms.avg_monitoring_score, 0), 2) as avg_monitoring_score,
  ms.last_monitoring_date,
  
  -- Mentorias
  COALESCE(mts.total_mentorings, 0) as total_mentorings,
  COALESCE(mts.mentorings_pending, 0) as mentorings_pending,
  COALESCE(mts.mentorings_completed, 0) as mentorings_completed,
  ROUND(COALESCE(mts.avg_mentoring_score, 0), 2) as avg_mentoring_score,
  mts.last_mentoring_date,
  
  -- Acompanhamentos Presenciais
  COALESCE(ps.total_personals, 0) as total_personals,
  ROUND(COALESCE(ps.avg_receptiveness_score, 0), 2) as avg_receptiveness_score,
  ps.last_personal_date,
  
  -- Ocorrências
  COALESCE(os.total_occurrences, 0) as total_occurrences,
  COALESCE(os.occurrences_open, 0) as occurrences_open,
  COALESCE(os.occurrences_resolved, 0) as occurrences_resolved,
  os.last_occurrence_date,
  
  -- Vendas
  COALESCE(ss.total_sales, 0) as total_sales,
  ROUND(COALESCE(ss.total_sales_value, 0), 2) as total_sales_value,
  ROUND(COALESCE(ss.avg_deal_value, 0), 2) as avg_deal_value,
  ss.last_sale_date,
  
  -- Score geral consolidado (0-100)
  -- Ponderação: Auditorias 30%, Monitorias 30%, Mentorias 25%, Receptividade 15%
  ROUND(
    (
      COALESCE(aus.avg_audit_score, 50) * 0.30 +
      COALESCE(ms.avg_monitoring_score, 50) * 0.30 +
      COALESCE(mts.avg_mentoring_score, 50) * 0.25 +
      COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.15
    ), 2
  ) as overall_performance_score,
  
  -- Classificação de desempenho
  CASE
    WHEN COALESCE(aus.avg_audit_score, 50) * 0.30 + COALESCE(ms.avg_monitoring_score, 50) * 0.30 + COALESCE(mts.avg_mentoring_score, 50) * 0.25 + COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.15 >= 80 THEN 'Excelente'
    WHEN COALESCE(aus.avg_audit_score, 50) * 0.30 + COALESCE(ms.avg_monitoring_score, 50) * 0.30 + COALESCE(mts.avg_mentoring_score, 50) * 0.25 + COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.15 >= 60 THEN 'Bom'
    WHEN COALESCE(aus.avg_audit_score, 50) * 0.30 + COALESCE(ms.avg_monitoring_score, 50) * 0.30 + COALESCE(mts.avg_mentoring_score, 50) * 0.25 + COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.15 >= 40 THEN 'Regular'
    ELSE 'Necessita Atenção'
  END as performance_classification
  
FROM consultant_base cb
LEFT JOIN audits_stats aus ON aus.consultant_id = cb.consultant_id
LEFT JOIN monitoring_stats ms ON ms.consultant_id = cb.consultant_id
LEFT JOIN mentoring_stats mts ON mts.consultant_id = cb.consultant_id
LEFT JOIN personals_stats ps ON ps.consultant_id = cb.consultant_id
LEFT JOIN occurrence_stats os ON os.consultant_id = cb.consultant_id
LEFT JOIN sales_stats ss ON ss.consultant_id = cb.consultant_id
WHERE cb.profile_id IS NOT NULL;

-- Grant access to authenticated users
GRANT SELECT ON people_analytics_consolidated TO authenticated;

-- View para evolução temporal de métricas (últimos 12 meses)
CREATE OR REPLACE VIEW people_analytics_timeline AS
SELECT 
  c.id as consultant_id,
  p.full_name as consultant_name,
  c.product,
  DATE_TRUNC('month', qa.audit_date) as month,
  'audit' as metric_type,
  COUNT(qa.id) as count,
  AVG(qa.score) as avg_score
FROM consultants c
LEFT JOIN profiles p ON p.id = c.profile_id
LEFT JOIN quality_audits qa ON qa.consultant_id = c.id
WHERE qa.audit_date IS NOT NULL AND c.profile_id IS NOT NULL
  AND qa.audit_date >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY c.id, p.full_name, c.product, DATE_TRUNC('month', qa.audit_date)

UNION ALL

SELECT 
  c.id as consultant_id,
  p.full_name as consultant_name,
  c.product,
  DATE_TRUNC('month', me.evaluation_date) as month,
  'monitoring' as metric_type,
  COUNT(me.id) as count,
  AVG((ms.score_given / NULLIF(ms.max_score, 0)) * 100) as avg_score
FROM consultants c
LEFT JOIN profiles p ON p.id = c.profile_id
LEFT JOIN monitoring_evaluations me ON me.consultant_id = c.id
LEFT JOIN monitoring_scores ms ON ms.evaluation_id = me.id
WHERE me.evaluation_date IS NOT NULL AND c.profile_id IS NOT NULL
  AND me.evaluation_date >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY c.id, p.full_name, c.product, DATE_TRUNC('month', me.evaluation_date)

UNION ALL

SELECT 
  c.id as consultant_id,
  p.full_name as consultant_name,
  c.product,
  DATE_TRUNC('month', mt.session_date) as month,
  'mentoring' as metric_type,
  COUNT(mt.id) as count,
  AVG(mt.score_total) as avg_score
FROM consultants c
LEFT JOIN profiles p ON p.id = c.profile_id
LEFT JOIN mentoring_sessions mt ON mt.consultant_id = c.id
WHERE mt.session_date IS NOT NULL AND c.profile_id IS NOT NULL
  AND mt.session_date >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY c.id, p.full_name, c.product, DATE_TRUNC('month', mt.session_date);

-- Grant access
GRANT SELECT ON people_analytics_timeline TO authenticated;
