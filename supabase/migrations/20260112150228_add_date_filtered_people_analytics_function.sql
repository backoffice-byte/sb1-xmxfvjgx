/*
  # Adicionar Função para Filtrar People Analytics por Período

  1. Nova Função
    - `get_people_analytics_by_period` - Retorna analytics filtradas por mês e ano
    - Aceita parâmetros: filter_month (1-12 ou NULL para todos), filter_year (YYYY ou NULL para todos)
    - Filtra auditorias, monitorias, mentorias, personals, ocorrências e vendas por período

  2. Lógica
    - Se filter_month e filter_year são NULL, retorna dados de todos os períodos
    - Se apenas filter_year é fornecido, retorna dados do ano inteiro
    - Se ambos são fornecidos, retorna dados do mês/ano específico

  3. Security
    - Função executada com permissões de authenticated
*/

CREATE OR REPLACE FUNCTION get_people_analytics_by_period(
  filter_month INT DEFAULT NULL,
  filter_year INT DEFAULT NULL
)
RETURNS TABLE (
  consultant_id UUID,
  profile_id UUID,
  consultant_name TEXT,
  email TEXT,
  product TEXT,
  status TEXT,
  hire_date DATE,
  supervisor_id UUID,
  supervisor_name TEXT,
  job_title TEXT,
  registration_date TIMESTAMPTZ,
  total_audits BIGINT,
  audits_completed BIGINT,
  audits_pending BIGINT,
  avg_audit_score NUMERIC,
  last_audit_date DATE,
  total_monitorings BIGINT,
  avg_monitoring_score NUMERIC,
  last_monitoring_date TIMESTAMPTZ,
  total_mentorings BIGINT,
  mentorings_pending BIGINT,
  mentorings_completed BIGINT,
  avg_mentoring_score NUMERIC,
  last_mentoring_date DATE,
  total_personals BIGINT,
  avg_receptiveness_score NUMERIC,
  last_personal_date DATE,
  total_occurrences BIGINT,
  occurrences_open BIGINT,
  occurrences_resolved BIGINT,
  last_occurrence_date DATE,
  total_sales BIGINT,
  total_sales_value NUMERIC,
  avg_deal_value NUMERIC,
  last_sale_date DATE,
  overall_performance_score NUMERIC,
  performance_classification TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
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
      qa.consultant_id,
      COUNT(*) as total_audits,
      COUNT(*) FILTER (WHERE qa.status = 'concluido') as audits_completed,
      COUNT(*) FILTER (WHERE qa.status = 'pendente') as audits_pending,
      AVG(qa.score) FILTER (WHERE qa.score IS NOT NULL) as avg_audit_score,
      MAX(qa.audit_date) as last_audit_date
    FROM quality_audits qa
    WHERE (filter_month IS NULL OR EXTRACT(MONTH FROM qa.audit_date) = filter_month)
      AND (filter_year IS NULL OR EXTRACT(YEAR FROM qa.audit_date) = filter_year)
    GROUP BY qa.consultant_id
  ),
  monitoring_stats AS (
    SELECT
      me.consultant_id,
      COUNT(DISTINCT me.id) as total_monitorings,
      AVG((ms.score_given / NULLIF(ms.max_score, 0)) * 100) FILTER (WHERE ms.score_given IS NOT NULL AND ms.max_score > 0) as avg_monitoring_score,
      MAX(me.evaluation_date) as last_monitoring_date
    FROM monitoring_evaluations me
    LEFT JOIN monitoring_scores ms ON ms.evaluation_id = me.id
    WHERE (filter_month IS NULL OR EXTRACT(MONTH FROM me.evaluation_date) = filter_month)
      AND (filter_year IS NULL OR EXTRACT(YEAR FROM me.evaluation_date) = filter_year)
    GROUP BY me.consultant_id
  ),
  mentoring_stats AS (
    SELECT
      mt.consultant_id,
      COUNT(*) as total_mentorings,
      COUNT(*) FILTER (WHERE mt.status = 'pendente') as mentorings_pending,
      COUNT(*) FILTER (WHERE mt.status = 'concluida') as mentorings_completed,
      AVG(mt.score_total) FILTER (WHERE mt.score_total IS NOT NULL) as avg_mentoring_score,
      MAX(mt.session_date) as last_mentoring_date
    FROM mentoring_sessions mt
    WHERE (filter_month IS NULL OR EXTRACT(MONTH FROM mt.session_date) = filter_month)
      AND (filter_year IS NULL OR EXTRACT(YEAR FROM mt.session_date) = filter_year)
    GROUP BY mt.consultant_id
  ),
  personals_stats AS (
    SELECT
      p.consultant_id,
      COUNT(*) as total_personals,
      AVG(
        CASE p.receptiveness_level
          WHEN 'excelente' THEN 5
          WHEN 'boa' THEN 4
          WHEN 'regular' THEN 3
          WHEN 'baixa' THEN 2
          WHEN 'resistente' THEN 1
          ELSE NULL
        END
      ) as avg_receptiveness_score,
      MAX(p.personal_date) as last_personal_date
    FROM personals p
    WHERE (filter_month IS NULL OR EXTRACT(MONTH FROM p.personal_date) = filter_month)
      AND (filter_year IS NULL OR EXTRACT(YEAR FROM p.personal_date) = filter_year)
    GROUP BY p.consultant_id
  ),
  occurrence_stats AS (
    SELECT
      o.consultant_id,
      COUNT(*) as total_occurrences,
      COUNT(*) FILTER (WHERE o.status = 'aberta') as occurrences_open,
      COUNT(*) FILTER (WHERE o.status = 'resolvida') as occurrences_resolved,
      MAX(o.occurrence_date) as last_occurrence_date
    FROM occurrences o
    WHERE (filter_month IS NULL OR EXTRACT(MONTH FROM o.occurrence_date) = filter_month)
      AND (filter_year IS NULL OR EXTRACT(YEAR FROM o.occurrence_date) = filter_year)
    GROUP BY o.consultant_id
  ),
  sales_stats AS (
    SELECT
      dw.consultant_id,
      COUNT(*) as total_sales,
      SUM(dw.value) as total_sales_value,
      AVG(dw.value) as avg_deal_value,
      MAX(dw.date_won) as last_sale_date
    FROM deal_wins dw
    WHERE dw.consultant_id IS NOT NULL
      AND (filter_month IS NULL OR EXTRACT(MONTH FROM dw.date_won) = filter_month)
      AND (filter_year IS NULL OR EXTRACT(YEAR FROM dw.date_won) = filter_year)
    GROUP BY dw.consultant_id
  ),
  sales_normalized AS (
    SELECT
      ss.consultant_id,
      ss.total_sales,
      ss.total_sales_value,
      ss.avg_deal_value,
      ss.last_sale_date,
      CASE
        WHEN MAX(ss.total_sales) OVER () > 0
        THEN LEAST(100, (ss.total_sales::numeric / NULLIF(MAX(ss.total_sales) OVER (), 0)) * 100)
        ELSE 0
      END as sales_count_score,
      CASE
        WHEN MAX(ss.total_sales_value) OVER () > 0
        THEN LEAST(100, (ss.total_sales_value::numeric / NULLIF(MAX(ss.total_sales_value) OVER (), 0)) * 100)
        ELSE 0
      END as sales_value_score
    FROM sales_stats ss
  )
  SELECT
    cb.consultant_id,
    cb.profile_id,
    cb.consultant_name,
    cb.email,
    cb.product,
    cb.status,
    cb.hire_date,
    cb.supervisor_id,
    cb.supervisor_name,
    cb.job_title,
    cb.registration_date,
    COALESCE(aus.total_audits, 0) as total_audits,
    COALESCE(aus.audits_completed, 0) as audits_completed,
    COALESCE(aus.audits_pending, 0) as audits_pending,
    ROUND(COALESCE(aus.avg_audit_score, 0)::numeric, 2) as avg_audit_score,
    aus.last_audit_date,
    COALESCE(ms.total_monitorings, 0) as total_monitorings,
    ROUND(COALESCE(ms.avg_monitoring_score, 0)::numeric, 2) as avg_monitoring_score,
    ms.last_monitoring_date,
    COALESCE(mts.total_mentorings, 0) as total_mentorings,
    COALESCE(mts.mentorings_pending, 0) as mentorings_pending,
    COALESCE(mts.mentorings_completed, 0) as mentorings_completed,
    ROUND(COALESCE(mts.avg_mentoring_score, 0)::numeric, 2) as avg_mentoring_score,
    mts.last_mentoring_date,
    COALESCE(ps.total_personals, 0) as total_personals,
    ROUND(COALESCE(ps.avg_receptiveness_score, 0)::numeric, 2) as avg_receptiveness_score,
    ps.last_personal_date,
    COALESCE(os.total_occurrences, 0) as total_occurrences,
    COALESCE(os.occurrences_open, 0) as occurrences_open,
    COALESCE(os.occurrences_resolved, 0) as occurrences_resolved,
    os.last_occurrence_date,
    COALESCE(sn.total_sales, 0) as total_sales,
    ROUND(COALESCE(sn.total_sales_value, 0)::numeric, 2) as total_sales_value,
    ROUND(COALESCE(sn.avg_deal_value, 0)::numeric, 2) as avg_deal_value,
    sn.last_sale_date,
    ROUND(
      (
        GREATEST(30,
          COALESCE(sn.sales_count_score * 0.60 + sn.sales_value_score * 0.40, 30)
        ) * 0.50 +
        COALESCE(aus.avg_audit_score, 50) * 0.20 +
        COALESCE(ms.avg_monitoring_score, 50) * 0.15 +
        COALESCE(mts.avg_mentoring_score, 50) * 0.10 +
        COALESCE(ps.avg_receptiveness_score * 20, 60) * 0.05
      )::numeric, 2
    ) as overall_performance_score,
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
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_people_analytics_by_period(INT, INT) TO authenticated;