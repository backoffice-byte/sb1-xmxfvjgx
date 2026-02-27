-- Script SQL para popular o banco com dados de exemplo
-- Execute este script após criar o banco de dados

-- IMPORTANTE: Substitua os IDs de auth.users pelos IDs reais dos usuários criados no seu sistema

-- ==============================================
-- EXEMPLO DE CRIAÇÃO DE USUÁRIOS
-- ==============================================
-- 1. Crie usuários através da interface de signup ou Supabase Dashboard
-- 2. Anote os UUIDs gerados
-- 3. Use esses UUIDs nas queries abaixo

-- ==============================================
-- PROFILES DE EXEMPLO
-- ==============================================
-- Assumindo que você criou usuários com os seguintes emails:
-- admin@edumanage.com (Administrador)
-- supervisor@edumanage.com (Supervisor)
-- avaliador@edumanage.com (Avaliador)
-- consultor1@edumanage.com (Consultor)
-- consultor2@edumanage.com (Consultor)
-- consultor3@edumanage.com (Consultor)

-- Atualizar perfis (substitua os IDs pelos reais)
-- UPDATE profiles SET role = 'administrador', full_name = 'Admin Sistema' WHERE email = 'admin@edumanage.com';
-- UPDATE profiles SET role = 'supervisor', full_name = 'Maria Supervisora' WHERE email = 'supervisor@edumanage.com';
-- UPDATE profiles SET role = 'avaliador', full_name = 'João Avaliador' WHERE email = 'avaliador@edumanage.com';
-- UPDATE profiles SET role = 'consultor', full_name = 'Pedro Consultor' WHERE email = 'consultor1@edumanage.com';
-- UPDATE profiles SET role = 'consultor', full_name = 'Ana Consultora' WHERE email = 'consultor2@edumanage.com';
-- UPDATE profiles SET role = 'consultor', full_name = 'Carlos Consultor' WHERE email = 'consultor3@edumanage.com';

-- ==============================================
-- CONSULTORES DE EXEMPLO
-- ==============================================
-- Substitua os profile_ids e supervisor_id pelos UUIDs reais

/*
INSERT INTO consultants (profile_id, supervisor_id, team_name, hire_date, current_quality_score, total_enrollments, conversion_rate, average_service_time)
VALUES
  ('UUID_CONSULTOR_1', 'UUID_SUPERVISOR', 'Vendas A', '2024-01-15', 8.5, 45, 22.5, 180),
  ('UUID_CONSULTOR_2', 'UUID_SUPERVISOR', 'Vendas A', '2024-02-01', 9.2, 67, 28.3, 165),
  ('UUID_CONSULTOR_3', 'UUID_SUPERVISOR', 'Vendas B', '2024-03-10', 7.8, 34, 18.7, 195);
*/

-- ==============================================
-- AUDITORIAS DE QUALIDADE DE EXEMPLO
-- ==============================================

/*
INSERT INTO quality_audits (consultant_id, auditor_id, audit_date, score, status, call_reference, duration_minutes, notes)
VALUES
  ('UUID_CONSULTANT_1', 'UUID_AVALIADOR', CURRENT_DATE - INTERVAL '5 days', 8.5, 'concluido', 'CALL-2024-001', 25, 'Boa abordagem, precisa melhorar na conclusão'),
  ('UUID_CONSULTANT_1', 'UUID_AVALIADOR', CURRENT_DATE - INTERVAL '3 days', 9.0, 'concluido', 'CALL-2024-002', 22, 'Excelente atendimento, todas as etapas cumpridas'),
  ('UUID_CONSULTANT_2', 'UUID_AVALIADOR', CURRENT_DATE - INTERVAL '4 days', 9.5, 'concluido', 'CALL-2024-003', 20, 'Atendimento exemplar, referência para a equipe'),
  ('UUID_CONSULTANT_3', 'UUID_AVALIADOR', CURRENT_DATE - INTERVAL '2 days', 7.5, 'concluido', 'CALL-2024-004', 30, 'Precisa trabalhar objeções e argumentação');
*/

-- ==============================================
-- FEEDBACKS DE QUALIDADE
-- ==============================================

/*
INSERT INTO quality_feedbacks (audit_id, category, title, description, is_positive, priority, requires_action)
VALUES
  ('UUID_AUDIT_1', 'tecnica', 'Conhecimento de produto', 'Demonstrou domínio técnico sobre o produto apresentado', true, 1, false),
  ('UUID_AUDIT_1', 'comportamental', 'Conclusão da venda', 'Faltou assertividade no fechamento. Precisa trabalhar técnicas de conclusão.', false, 4, true),
  ('UUID_AUDIT_2', 'comunicacao', 'Clareza na comunicação', 'Comunicação clara e objetiva durante todo o atendimento', true, 1, false),
  ('UUID_AUDIT_3', 'comportamental', 'Tratamento de objeções', 'Dificuldade em lidar com objeções sobre preço', false, 5, true);
*/

-- ==============================================
-- MENTORIAS
-- ==============================================

/*
INSERT INTO mentoring_sessions (consultant_id, mentor_id, session_date, type, title, description, duration_minutes, status, quality_score_before, quality_score_after)
VALUES
  ('UUID_CONSULTANT_1', 'UUID_SUPERVISOR', CURRENT_DATE - INTERVAL '7 days', 'individual', 'Técnicas de Fechamento', 'Mentoria focada em melhorar técnicas de conclusão de venda', 60, 'concluida', 7.8, 8.5),
  ('UUID_CONSULTANT_3', 'UUID_SUPERVISOR', CURRENT_DATE - INTERVAL '5 days', 'corretiva', 'Tratamento de Objeções', 'Ação corretiva para melhorar argumentação em objeções de preço', 45, 'concluida', 7.2, 7.8),
  ('UUID_CONSULTANT_2', 'UUID_SUPERVISOR', CURRENT_DATE + INTERVAL '2 days', 'acompanhamento', 'Acompanhamento de Evolução', 'Sessão de acompanhamento do desenvolvimento', 30, 'pendente', 9.0, NULL);
*/

-- ==============================================
-- TREINAMENTOS
-- ==============================================

/*
INSERT INTO trainings (title, description, category, instructor_name, duration_hours, training_date, is_mandatory, created_by)
VALUES
  ('Técnicas de Vendas Consultivas', 'Treinamento completo sobre vendas consultivas e relacionamento com cliente', 'tecnica_vendas', 'Ricardo Mendes', 4, CURRENT_DATE + INTERVAL '15 days', true, 'UUID_ADMIN'),
  ('Novos Produtos 2024', 'Apresentação e capacitação nos novos produtos do portfólio', 'produto', 'Ana Paula', 3, CURRENT_DATE + INTERVAL '10 days', true, 'UUID_ADMIN'),
  ('Atendimento ao Cliente', 'Boas práticas de atendimento e experiência do cliente', 'atendimento', 'Carlos Silva', 2, CURRENT_DATE - INTERVAL '30 days', false, 'UUID_ADMIN'),
  ('Compliance e LGPD', 'Treinamento sobre compliance e proteção de dados', 'compliance', 'Juliana Costa', 2, CURRENT_DATE - INTERVAL '20 days', true, 'UUID_ADMIN');
*/

-- ==============================================
-- PARTICIPAÇÕES EM TREINAMENTOS
-- ==============================================

/*
INSERT INTO training_participations (training_id, consultant_id, attended, attendance_percentage, survey_completed, survey_score, quality_score_before, quality_score_after)
VALUES
  ('UUID_TRAINING_3', 'UUID_CONSULTANT_1', true, 100, true, 9.5, 7.5, 8.5),
  ('UUID_TRAINING_3', 'UUID_CONSULTANT_2', true, 100, true, 9.0, 8.8, 9.2),
  ('UUID_TRAINING_3', 'UUID_CONSULTANT_3', false, 0, false, NULL, 7.2, NULL),
  ('UUID_TRAINING_4', 'UUID_CONSULTANT_1', true, 100, true, 8.5, 8.5, 8.5),
  ('UUID_TRAINING_4', 'UUID_CONSULTANT_2', true, 100, false, NULL, 9.2, 9.2);
*/

-- ==============================================
-- METAS
-- ==============================================

/*
INSERT INTO goals (consultant_id, type, period, metric_name, target_value, start_date, end_date, description, created_by)
VALUES
  ('UUID_CONSULTANT_1', 'individual', 'mensal', 'Matrículas', 15, DATE_TRUNC('month', CURRENT_DATE), DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day', 'Meta de matrículas do mês', 'UUID_SUPERVISOR'),
  ('UUID_CONSULTANT_2', 'individual', 'mensal', 'Matrículas', 20, DATE_TRUNC('month', CURRENT_DATE), DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day', 'Meta de matrículas do mês', 'UUID_SUPERVISOR'),
  ('UUID_CONSULTANT_3', 'individual', 'mensal', 'Matrículas', 12, DATE_TRUNC('month', CURRENT_DATE), DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day', 'Meta de matrículas do mês', 'UUID_SUPERVISOR'),
  (NULL, 'equipe', 'mensal', 'Matrículas Totais', 50, DATE_TRUNC('month', CURRENT_DATE), DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day', 'Meta coletiva da equipe', 'UUID_SUPERVISOR');
*/

-- ==============================================
-- PROGRESSO DE METAS
-- ==============================================

/*
INSERT INTO goal_progress (goal_id, progress_date, current_value, percentage_achieved, notes)
VALUES
  ('UUID_GOAL_1', CURRENT_DATE - INTERVAL '5 days', 8, 53.33, 'Progresso dentro do esperado'),
  ('UUID_GOAL_1', CURRENT_DATE, 11, 73.33, 'Boa evolução nesta semana'),
  ('UUID_GOAL_2', CURRENT_DATE - INTERVAL '5 days', 14, 70.00, 'Acima da média'),
  ('UUID_GOAL_2', CURRENT_DATE, 17, 85.00, 'Excelente performance'),
  ('UUID_GOAL_3', CURRENT_DATE - INTERVAL '5 days', 5, 41.67, 'Abaixo do esperado'),
  ('UUID_GOAL_3', CURRENT_DATE, 7, 58.33, 'Recuperando o ritmo');
*/

-- ==============================================
-- MÉTRICAS DE PERFORMANCE
-- ==============================================

/*
INSERT INTO performance_metrics (consultant_id, metric_date, calls_made, calls_answered, enrollments, conversion_rate, average_ticket, revenue_generated, quality_score, attendance_score)
VALUES
  ('UUID_CONSULTANT_1', CURRENT_DATE - INTERVAL '1 day', 45, 32, 3, 6.67, 2500.00, 7500.00, 8.5, 95.00),
  ('UUID_CONSULTANT_1', CURRENT_DATE - INTERVAL '2 days', 50, 35, 4, 8.00, 2800.00, 11200.00, 8.7, 100.00),
  ('UUID_CONSULTANT_2', CURRENT_DATE - INTERVAL '1 day', 52, 40, 5, 9.62, 3200.00, 16000.00, 9.2, 100.00),
  ('UUID_CONSULTANT_2', CURRENT_DATE - INTERVAL '2 days', 48, 38, 4, 8.33, 3000.00, 12000.00, 9.0, 100.00),
  ('UUID_CONSULTANT_3', CURRENT_DATE - INTERVAL '1 day', 38, 28, 2, 5.26, 2200.00, 4400.00, 7.8, 90.00),
  ('UUID_CONSULTANT_3', CURRENT_DATE - INTERVAL '2 days', 42, 30, 2, 4.76, 2400.00, 4800.00, 7.5, 95.00);
*/

-- ==============================================
-- RECONHECIMENTOS
-- ==============================================

/*
INSERT INTO recognitions (consultant_id, type, title, description, metric_value, recognition_date, created_by, is_public)
VALUES
  ('UUID_CONSULTANT_2', 'destaque_semana', 'Destaque da Semana', 'Melhor performance em conversão e qualidade', 9.2, CURRENT_DATE - INTERVAL '2 days', 'UUID_SUPERVISOR', true),
  ('UUID_CONSULTANT_2', 'meta_superada', 'Meta Superada', 'Atingiu 120% da meta mensal com 10 dias de antecedência', 120.00, CURRENT_DATE - INTERVAL '5 days', 'UUID_SUPERVISOR', true),
  ('UUID_CONSULTANT_1', 'evolucao_rapida', 'Evolução Rápida', 'Evolução significativa em qualidade após mentoria', 8.5, CURRENT_DATE - INTERVAL '7 days', 'UUID_SUPERVISOR', true);
*/

-- ==============================================
-- QUERIES ÚTEIS PARA VERIFICAÇÃO
-- ==============================================

-- Ver todos os consultores com suas métricas atuais
/*
SELECT
  p.full_name,
  c.team_name,
  c.current_quality_score,
  c.total_enrollments,
  c.conversion_rate
FROM consultants c
JOIN profiles p ON c.profile_id = p.id
WHERE p.status = 'ativo'
ORDER BY c.current_quality_score DESC;
*/

-- Ver última auditoria de cada consultor
/*
SELECT
  p.full_name as consultor,
  qa.audit_date,
  qa.score,
  qa.status
FROM quality_audits qa
JOIN consultants c ON qa.consultant_id = c.id
JOIN profiles p ON c.profile_id = p.id
WHERE qa.id IN (
  SELECT id FROM quality_audits qa2
  WHERE qa2.consultant_id = qa.consultant_id
  ORDER BY audit_date DESC
  LIMIT 1
)
ORDER BY qa.audit_date DESC;
*/

-- Ver progresso de metas do mês atual
/*
SELECT
  p.full_name as consultor,
  g.metric_name,
  g.target_value as meta,
  gp.current_value as atual,
  gp.percentage_achieved as percentual,
  (g.target_value - gp.current_value) as gap
FROM goals g
JOIN consultants c ON g.consultant_id = c.id
JOIN profiles p ON c.profile_id = p.id
LEFT JOIN LATERAL (
  SELECT current_value, percentage_achieved
  FROM goal_progress
  WHERE goal_id = g.id
  ORDER BY progress_date DESC
  LIMIT 1
) gp ON true
WHERE g.type = 'individual'
  AND g.start_date <= CURRENT_DATE
  AND g.end_date >= CURRENT_DATE
ORDER BY gp.percentage_achieved DESC;
*/

-- Ver reconhecimentos do mês
/*
SELECT
  p.full_name as consultor,
  r.type,
  r.title,
  r.recognition_date
FROM recognitions r
JOIN consultants c ON r.consultant_id = c.id
JOIN profiles p ON c.profile_id = p.id
WHERE r.recognition_date >= DATE_TRUNC('month', CURRENT_DATE)
  AND r.is_public = true
ORDER BY r.recognition_date DESC;
*/
