/*
  # Adicionar campos para integração com Bitrix24 na auditoria
  
  1. Mudanças
    - Adiciona campos para integração com Bitrix24
    - Adiciona campos de candidato e negócio
    - Adiciona resultado de avaliação e motivo
    - Mantém compatibilidade com dados existentes
  
  2. Campos adicionados
    - nome_negocio: Nome do aluno/negócio
    - nome_candidato: Nome do candidato
    - codigo_aluno: Código do aluno
    - consultor: Nome do consultor
    - curso: Nome do curso
    - bitrix_deal_id: ID do negócio no Bitrix24
    - bitrix_deal_link: Link para o negócio no Bitrix24
    - link_conversa: Link para a conversa
    - data_mudanca_etapa: Data da mudança de etapa
    - data_importacao: Data de importação do registro
    - resultado_avaliacao: Status da avaliação (PENDENTE, EM CONFERÊNCIA, REGULAR, INCONSISTÊNCIA)
    - motivo_inconsistencia: Motivo da inconsistência ou avaliação
    - auditor: Email do auditor
*/

-- Adicionar novos campos à tabela audits
DO $$ 
BEGIN
  -- Campos de negócio e candidato
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'nome_negocio') THEN
    ALTER TABLE audits ADD COLUMN nome_negocio text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'nome_candidato') THEN
    ALTER TABLE audits ADD COLUMN nome_candidato text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'codigo_aluno') THEN
    ALTER TABLE audits ADD COLUMN codigo_aluno text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'consultor') THEN
    ALTER TABLE audits ADD COLUMN consultor text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'curso') THEN
    ALTER TABLE audits ADD COLUMN curso text;
  END IF;
  
  -- Campos Bitrix24
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'bitrix_deal_id') THEN
    ALTER TABLE audits ADD COLUMN bitrix_deal_id text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'bitrix_deal_link') THEN
    ALTER TABLE audits ADD COLUMN bitrix_deal_link text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'link_conversa') THEN
    ALTER TABLE audits ADD COLUMN link_conversa text;
  END IF;
  
  -- Campos de datas
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'data_mudanca_etapa') THEN
    ALTER TABLE audits ADD COLUMN data_mudanca_etapa timestamptz;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'data_importacao') THEN
    ALTER TABLE audits ADD COLUMN data_importacao timestamptz DEFAULT now();
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'data_auditoria') THEN
    ALTER TABLE audits ADD COLUMN data_auditoria timestamptz;
  END IF;
  
  -- Campos de avaliação
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'resultado_avaliacao') THEN
    ALTER TABLE audits ADD COLUMN resultado_avaliacao text DEFAULT 'PENDENTE';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'motivo_inconsistencia') THEN
    ALTER TABLE audits ADD COLUMN motivo_inconsistencia text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audits' AND column_name = 'auditor') THEN
    ALTER TABLE audits ADD COLUMN auditor text;
  END IF;
END $$;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_audits_resultado_avaliacao ON audits(resultado_avaliacao);
CREATE INDEX IF NOT EXISTS idx_audits_consultor ON audits(consultor);
CREATE INDEX IF NOT EXISTS idx_audits_bitrix_deal_id ON audits(bitrix_deal_id);
CREATE INDEX IF NOT EXISTS idx_audits_data_importacao ON audits(data_importacao DESC);
