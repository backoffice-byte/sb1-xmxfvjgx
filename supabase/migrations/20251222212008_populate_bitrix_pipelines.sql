/*
  # Populate Bitrix Pipelines

  1. Purpose
    - Insert all Bitrix24 pipelines into the bitrix_pipelines table
    - These pipelines represent different product lines and are used for goal tracking
  
  2. Pipelines Added
    - AGREDU – Pós-Graduação
    - Fasul Graduação
    - Fasul Pós-Graduação
    - Unicesumar Profissionalizante
    - Fasul Profissionalizante
    - Unicesumar Técnico
    - Unicesumar Pós-Graduação
    - Unicesumar Graduação
    - Pré-Inscritos UniCesumar
    - UniBF Graduação
    - UniBF Pós-Graduação
    - UniBF Retenção
    - Uniasselvi Graduação
    - Uniasselvi Profissionalizante
    - Uniasselvi Técnico
    - Integrado EAD
    - Integrado Presencial
    - Integrado Semipresencial
    - Integrado Medicina
    - Faculcamps
    - Unifil

  3. Notes
    - All pipelines are set to active by default
    - Sort order is set incrementally (100, 200, 300, etc.)
    - id_bitrix is generated as a simple numeric string
    - Uses INSERT ... ON CONFLICT DO NOTHING to safely re-run the migration
*/

-- Insert all pipelines
INSERT INTO bitrix_pipelines (id_bitrix, name, entity_type_id, sort, is_default, is_active) VALUES
  ('1', 'AGREDU – Pós-Graduação', '2', 100, false, true),
  ('2', 'Fasul Graduação', '2', 200, false, true),
  ('3', 'Fasul Pós-Graduação', '2', 300, false, true),
  ('4', 'Unicesumar Profissionalizante', '2', 400, false, true),
  ('5', 'Fasul Profissionalizante', '2', 500, false, true),
  ('6', 'Unicesumar Técnico', '2', 600, false, true),
  ('7', 'Unicesumar Pós-Graduação', '2', 700, false, true),
  ('8', 'Unicesumar Graduação', '2', 800, false, true),
  ('9', 'Pré-Inscritos UniCesumar', '2', 900, false, true),
  ('10', 'UniBF Graduação', '2', 1000, false, true),
  ('11', 'UniBF Pós-Graduação', '2', 1100, false, true),
  ('12', 'UniBF Retenção', '2', 1200, false, true),
  ('13', 'Uniasselvi Graduação', '2', 1300, false, true),
  ('14', 'Uniasselvi Profissionalizante', '2', 1400, false, true),
  ('15', 'Uniasselvi Técnico', '2', 1500, false, true),
  ('16', 'Integrado EAD', '2', 1600, false, true),
  ('17', 'Integrado Presencial', '2', 1700, false, true),
  ('18', 'Integrado Semipresencial', '2', 1800, false, true),
  ('19', 'Integrado Medicina', '2', 1900, false, true),
  ('20', 'Faculcamps', '2', 2000, false, true),
  ('21', 'Unifil', '2', 2100, false, true)
ON CONFLICT (id_bitrix) DO NOTHING;