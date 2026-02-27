/*
  # Adicionar suporte a módulos hierárquicos e renomear Mentorias para Qualidade

  1. Alterações
    - Adicionar coluna `parent_module_id` à tabela `system_modules` para permitir hierarquia de módulos
    - Renomear módulo "Mentorias" para "Qualidade"
    - Mover módulo "Ocorrências" para ser filho de "Qualidade"
    - Adicionar constraint de foreign key para parent_module_id

  2. Segurança
    - Manter RLS existente
*/

-- Adicionar coluna parent_module_id à tabela system_modules
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'system_modules' AND column_name = 'parent_module_id'
  ) THEN
    ALTER TABLE system_modules ADD COLUMN parent_module_id uuid REFERENCES system_modules(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Renomear módulo "Mentorias" para "Qualidade"
UPDATE system_modules
SET 
  module_name = 'Qualidade',
  module_key = 'qualidade',
  description = 'Gestão de qualidade, mentorias e ocorrências'
WHERE module_key = 'mentorias';

-- Mover Ocorrências para dentro de Qualidade
UPDATE system_modules
SET 
  parent_module_id = (SELECT id FROM system_modules WHERE module_key = 'qualidade'),
  display_order = 1
WHERE module_key = 'ocorrencias';

-- Adicionar módulo de Mentorias como submenu de Qualidade
UPDATE system_modules
SET 
  parent_module_id = (SELECT id FROM system_modules WHERE module_key = 'qualidade'),
  display_order = 2,
  module_key = 'qualidade-mentorias',
  module_name = 'Mentorias'
WHERE module_path = '/mentorias' AND parent_module_id IS NULL;