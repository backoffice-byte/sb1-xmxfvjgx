/*
  # Remover Tabelas Antigas de Monitoria

  Remove todas as tabelas antigas de monitoria para recomeçar com a estrutura correta.
*/

-- Dropar tabelas de monitoria antigas
DROP TABLE IF EXISTS monitoring_scores CASCADE;
DROP TABLE IF EXISTS monitoring_evaluations CASCADE;
DROP TABLE IF EXISTS monitoring_items CASCADE;
DROP TABLE IF EXISTS monitoring_categories CASCADE;
DROP TABLE IF EXISTS monitoring_forms CASCADE;
DROP TABLE IF EXISTS quality_automatic_messages CASCADE;
DROP TABLE IF EXISTS quality_recognitions CASCADE;
DROP TABLE IF EXISTS quality_goals CASCADE;

-- Dropar views e funções antigas
DROP VIEW IF EXISTS quality_dashboard CASCADE;
DROP VIEW IF EXISTS quality_ranking CASCADE;
DROP FUNCTION IF EXISTS update_evaluation_feedback() CASCADE;
DROP FUNCTION IF EXISTS get_automatic_feedback(numeric, boolean, text, text) CASCADE;
DROP FUNCTION IF EXISTS check_recognition_eligibility(uuid) CASCADE;
