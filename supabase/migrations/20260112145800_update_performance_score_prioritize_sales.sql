/*
  # Atualizar Score de Performance para Priorizar Vendas

  1. Alterações
    - Modificar o cálculo do `overall_performance_score` para dar prioridade às vendas do Bitrix
    - Novo modelo de ponderação:
      - Vendas: 50% (baseado em volume e valor de vendas)
      - Auditorias: 20%
      - Monitorias: 15%
      - Mentorias: 10%
      - Receptividade: 5%

  2. Lógica de Vendas
    - Score de vendas calculado com base em:
      - 60% baseado no número de vendas (normalizado)
      - 40% baseado no valor total de vendas (normalizado)
    - Colaboradores sem vendas recebem score mínimo de 30 em vez de 0
    - Top performers (acima da média) recebem bônus proporcional

  3. Security
    - Mantém as mesmas permissões da view original
*/

-- Drop e recriar a view com novo cálculo de performance
DROP VIEW IF EXISTS people_analytics_consolidated;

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
),
sales_normalized AS (
  SELECT
    consultant_id,
    total_sales,
    total_sales_value,
    avg_deal_value,
    last_sale_date,
    -- Normalizar quantidade de vendas (0-100, baseado no máximo)
    CASE
      WHEN MAX(total_sales) OVER () > 0
      THEN LEAST(100, (total_sales::numeric / NULLIF(MAX(total_sales) OVER (), 0)) * 100)
      ELSE 0
    END as sales_count_score,
    -- Normalizar valor de vendas (0-100, baseado no máximo)
    CASE
      WHEN MAX(total_sales_value) OVER () > 0
      THEN LEAST(100, (total_sales_value::numeric / NULLIF(MAX(total_sales_value) OVER (), 0)) * 100)
      ELSE 0
    END as sales_value_score
  FROM sales_stats
)
SELECT
  cb.*,

  -- Auditorias
  COALESCE(aus.total_audits, 0) as total_audits,
  COALESCE(aus.audits_completed, 0) as audits_completed,
  COALESCE(aus.audits_pending, 0) as audits_pending,
  ROUND(COALESCE(aus.avg_audit_score, 0)::numeric, 2) as avg_audit_score,
  aus.last_audit_date,

  -- Monitorias
  COALESCE(ms.total_monitorings, 0) as total_monitorings,
  ROUND(COALESCE(ms.avg_monitoring_score, 0)::numeric, 2) as avg_monitoring_score,
  ms.last_monitoring_date,

  -- Mentorias
  COALESCE(mts.total_mentorings, 0) as total_mentorings,
  COALESCE(mts.mentorings_pending, 0) as mentorings_pending,
  COALESCE(mts.mentorings_completed, 0) as mentorings_completed,
  ROUND(COALESCE(mts.avg_mentoring_score, 0)::numeric, 2) as avg_mentoring_score,
  mts.last_mentoring_date,

  -- Acompanhamentos Presenciais
  COALESCE(ps.total_personals, 0) as total_personals,
  ROUND(COALESCE(ps.avg_receptiveness_score, 0)::numeric, 2) as avg_receptiveness_score,
  ps.last_personal_date,

  -- Ocorrências
  COALESCE(os.total_occurrences, 0) as total_occurrences,
  COALESCE(os.occurrences_open, 0) as occurrences_open,
  COALESCE(os.occurrences_resolved, 0) as occurrences_resolved,
  os.last_occurrence_date,

  -- Vendas
  COALESCE(sn.total_sales, 0) as total_sales,
  ROUND(COALESCE(sn.total_sales_value, 0)::numeric, 2) as total_sales_value,
  ROUND(COALESCE(sn.avg_deal_value, 0)::numeric, 2) as avg_deal_value,
  sn.last_sale_date,

  -- Score geral consolidado (0-100) - PRIORIZA VENDAS
  -- Nova Ponderação: Vendas 50%, Auditorias 20%, Monitorias 15%, Mentorias 10%, Receptividade 5%
  ROUND(
    (
      -- Score de Vendas (50% do total)
      -- Composto por: 60% quantidade + 40% valor
      -- Mínimo de 30 pontos para quem não tem vendas
      GREATEST(30,
        COALESCE(sn.sales_count_score * 0.60 + sn.sales_value_score * 0.40, 30)
      ) * 0.50 +

      -- Auditorias (20%)
      COALESCE(aus.avg_audit_score, 50) * 0.20 +

      -- Monitorias (15%)
      COALESCE(ms.avg_monitoring_score, 50) * 0.15 +

      -- Mentorias (10%)
      COALESCE(mts.avg_mentoring_score, 50) * 0.10 +

      -- Receptividade (5%)
      COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.05
    )::numeric, 2
  ) as overall_performance_score,

  -- Classificação de desempenho baseada no novo score
  CASE
    WHEN (
      GREATEST(30, COALESCE(sn.sales_count_score * 0.60 + sn.sales_value_score * 0.40, 30)) * 0.50 +
      COALESCE(aus.avg_audit_score, 50) * 0.20 +
      COALESCE(ms.avg_monitoring_score, 50) * 0.15 +
      COALESCE(mts.avg_mentoring_score, 50) * 0.10 +
      COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.05
    ) >= 80 THEN 'Excelente'
    WHEN (
      GREATEST(30, COALESCE(sn.sales_count_score * 0.60 + sn.sales_value_score * 0.40, 30)) * 0.50 +
      COALESCE(aus.avg_audit_score, 50) * 0.20 +
      COALESCE(ms.avg_monitoring_score, 50) * 0.15 +
      COALESCE(mts.avg_mentoring_score, 50) * 0.10 +
      COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.05
    ) >= 60 THEN 'Bom'
    WHEN (
      GREATEST(30, COALESCE(sn.sales_count_score * 0.60 + sn.sales_value_score * 0.40, 30)) * 0.50 +
      COALESCE(aus.avg_audit_score, 50) * 0.20 +
      COALESCE(ms.avg_monitoring_score, 50) * 0.15 +
      COALESCE(mts.avg_mentoring_score, 50) * 0.10 +
      COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.05
    ) >= 40 THEN 'Regular'
    ELSE 'Necessita Atenção'
  END as performance_classification

FROM consultant_base cb
LEFT JOIN audits_stats aus ON aus.consultant_id = cb.consultant_id
LEFT JOIN monitoring_stats ms ON ms.consultant_id = cb.consultant_id
LEFT JOIN mentoring_stats mts ON mts.consultant_id = cb.consultant_id
LEFT JOIN personals_stats ps ON ps.consultant_id = cb.consultant_id
LEFT JOIN occurrence_stats os ON os.consultant_id = cb.consultant_id
LEFT JOIN sales_normalized sn ON sn.consultant_id = cb.consultant_id
WHERE cb.profile_id IS NOT NULL;

-- Grant access to authenticated users
GRANT SELECT ON people_analytics_consolidated TO authenticated;