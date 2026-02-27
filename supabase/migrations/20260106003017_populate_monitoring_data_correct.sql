/*
  # Popular Sistema de Monitoria com Dados Reais

  Insere os 3 formulários completos com 100 pontos distribuídos conforme o Manual HAG.
*/

DO $$
DECLARE
  v_form_uni_grad uuid;
  v_form_uni_cont uuid;
  v_form_uniasselvi_grad uuid;
  
  v_cat_id uuid;
BEGIN
  -- Inserir formulários
  INSERT INTO monitoring_forms (product, institution, form_name, description, is_active)
  VALUES
    ('Graduação', 'Unicesumar', 'Manual de Monitoria - Unicesumar Graduação', 'Qualidade do Atendimento HAG', true);
  
  INSERT INTO monitoring_forms (product, institution, form_name, description, is_active)
  VALUES
    ('Continuada', 'Unicesumar', 'Manual de Monitoria - Unicesumar Continuada', 'Qualidade do Atendimento HAG', true);
  
  INSERT INTO monitoring_forms (product, institution, form_name, description, is_active)
  VALUES
    ('Graduação', 'Uniasselvi', 'Manual de Monitoria - Uniasselvi Graduação', 'Qualidade do Atendimento HAG', true);

  -- Obter IDs
  SELECT id INTO v_form_uni_grad FROM monitoring_forms WHERE product = 'Graduação' AND institution = 'Unicesumar';
  SELECT id INTO v_form_uni_cont FROM monitoring_forms WHERE product = 'Continuada' AND institution = 'Unicesumar';
  SELECT id INTO v_form_uniasselvi_grad FROM monitoring_forms WHERE product = 'Graduação' AND institution = 'Uniasselvi';

  -- ==================================
  -- UNICESUMAR GRADUAÇÃO - FALHAS NÃO CRÍTICAS
  -- ==================================
  
  -- Comunicação (24 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Comunicação', 'nao_critica', 1) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Padrão e personalização atendimento', 'Recepcionar o candidato pelo nome, realizando a saudação de acordo com o horário. Apresentar-se em nome da IES e confirmar curso e polo. Personalizar o atendimento verificando sobre o Ensino Médio e motivos. Manter comunicação profissional. Chamar o candidato pelo nome pelo menos uma vez.', 5, 'parcial', '{"0": "sem personalização", "3": "personalização esporádica", "5": "personalização consistente e adequado"}', 1),
    (v_cat_id, 'Empatia, cordialidade e expressões positivas', 'Demonstrar empatia, sem rudeza. Ser prestativo, usar palavras cordiais. Utilizar expressões de cortesia. Empregar expressões motivadoras que valorizem a escolha do candidato.', 5, 'parcial', '{"0": "comunicação neutra ou seca", "3": "cordial, mas limitado", "5": "empático e acolhedor"}', 2),
    (v_cat_id, 'Pausas e contextualização', 'Justificar pausas com cordialidade, manter o candidato informado sobre tempos de espera e não ultrapassar 10 minutos sem resposta.', 4, 'integral', NULL, 3),
    (v_cat_id, 'Assertividade da comunicação', 'Garantir comunicação clara, objetiva e sem ambiguidades. Utilizar perguntas de confirmação. Evitar informações vagas.', 5, 'parcial', '{"0": "comunicação confusa", "3": "razoável", "5": "objetiva e clara"}', 4),
    (v_cat_id, 'Erros de português', 'Evitar erros graves de gramática e ortografia. Evitar gerundismo excessivo, diminutivos e vícios de linguagem.', 5, 'parcial', '{"0": "um erro grave", "3": "erros de digitação", "5": "sem erros"}', 5);

  -- Processos e procedimentos (25 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Processos e procedimentos', 'nao_critica', 2) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Informações corretas', 'Não omitir ou repassar informações diferentes dos processos e procedimentos da instituição.', 10, 'integral', NULL, 1),
    (v_cat_id, 'Informações completas', 'Fornecer detalhes completos sobre: curso, polo, forma de ingresso, metodologia, valores, documentação, opções de pagamento e início das aulas. Não enviar apenas boleto sem interação.', 5, 'parcial', '{"0": "informações faltantes", "3": "quase completas", "5": "completo"}', 2),
    (v_cat_id, 'Qualidade no registro de atendimento', 'Registrar corretamente na ferramenta oficial: Omni, Portal Nead, Bitrix e planilhas. Usar etiquetas corretas. Anexar comprovante de pagamento. Registrar CPF na Omni.', 10, 'integral', NULL, 3);

  -- Condução do atendimento (45 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Condução do atendimento', 'nao_critica', 3) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Condução atendimento', 'Atendimento consultivo com começo, meio e fim. Recepcionar > parabenizar > sondar > apresentar valores > conduzir para fechamento > confirmar > enviar boleto/pix > ratificar > agradecer > enviar pesquisa.', 5, 'parcial', '{"0": "dispersa", "3": "conduz sem foco", "5": "conduz com clareza"}', 1),
    (v_cat_id, 'Sondagem', 'Coletar informações para personalizar o atendimento. Após negativa, sondar o motivo. Sondar propostas da concorrência quando mencionadas.', 10, 'parcial', '{"0": "ausente", "5": "genérica", "10": "específica e estratégica"}', 2),
    (v_cat_id, 'Argumentação', 'Explicar, convencer, sustentar propostas com lógica. Influenciar decisão com benefícios, dados e diferenciais. Contornar objeções de forma eficaz e respeitosa.', 15, 'parcial', '{"0": "não argumenta", "7": "argumentos comuns", "15": "argumentos personalizados"}', 3),
    (v_cat_id, 'Negociação', 'Buscar acordo em situações de resistência. Propor alternativas, adaptar soluções. Conduzir para fechamento imediato. Negociar com Eu Indico e Convênio em casos financeiros.', 15, 'parcial', '{"0": "não negocia", "7": "negociação simples", "15": "negociação estratégica"}', 4);

  -- Encerramento (6 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Encerramento do atendimento', 'nao_critica', 4) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Encerramento', 'Confirmar se o candidato ficou com dúvida. Agradecer em nome da IES. Convidar para avaliar o atendimento. Aguardar 5 minutos se não responder antes de enviar pesquisa.', 4, 'parcial', '{"0": "sem fechamento", "2": "encerra sem direcionamento", "4": "fechamento ativo"}', 1),
    (v_cat_id, 'Pesquisa de satisfação', 'Enviar para pesquisa.', 2, 'integral', NULL, 2);

  -- FALHAS CRÍTICAS
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'FALHAS CRÍTICAS', 'critica', 5) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Encerramento ou abandono de CHAT', 'Encerrar sessão antes de iniciar ou durante o atendimento. Abandono sem contextualização ou por mais de 15 minutos.', 0, 'integral', NULL, 1),
    (v_cat_id, 'Destrato ao candidato ou falta de postura', 'Discussão, palavras de baixo calão, ironia, grosseria, intimidade excessiva.', 0, 'integral', NULL, 2),
    (v_cat_id, 'Falar negativamente da Instituição', 'Falar negativamente da instituição, colegas ou outras áreas. Instigar candidato a abrir reclamação.', 0, 'integral', NULL, 3),
    (v_cat_id, 'Ausência de registro em sistemas', 'Não realizar nenhum registro no Portal Nead ou Bitrix.', 0, 'integral', NULL, 4),
    (v_cat_id, 'Uso pessoal da ferramenta de trabalho', 'Usar qualquer instrumento de trabalho para fins pessoais.', 0, 'integral', NULL, 5),
    (v_cat_id, 'Transferência indevida', 'Transferir para mesma célula ou célula errada sem justificativa.', 0, 'integral', NULL, 6),
    (v_cat_id, 'Atendimento especialista', 'Repassar informações incorretas de outras células em vez de transferir.', 0, 'integral', NULL, 7),
    (v_cat_id, 'Informações sigilosas', 'Repassar informações estratégicas ou sigilosas. Informar futuras campanhas impedindo fechamento.', 0, 'integral', NULL, 8),
    (v_cat_id, 'Ausência de tentativa de negociação', 'Atendimento totalmente informativo sem demonstrar interesse em fechar.', 0, 'integral', NULL, 9),
    (v_cat_id, 'Venda indevida', 'Marcar como venda um atendimento sem esforço de venda real.', 0, 'integral', NULL, 10);

  -- ==================================
  -- UNICESUMAR CONTINUADA (copiar estrutura com peso 6 na condução)
  -- ==================================
  
  -- Comunicação
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Comunicação', 'nao_critica', 1) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Comunicação' LIMIT 1);

  -- Processos
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Processos e procedimentos', 'nao_critica', 2) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Processos e procedimentos' LIMIT 1);

  -- Condução (peso 6 no primeiro item)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Condução do atendimento', 'nao_critica', 3) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Condução atendimento', 'Atendimento consultivo com começo, meio e fim.', 6, 'parcial', '{"0": "dispersa", "3": "conduz sem foco", "5": "conduz com clareza"}', 1),
    (v_cat_id, 'Sondagem', 'Coletar informações para personalizar o atendimento.', 10, 'parcial', '{"0": "ausente", "5": "genérica", "10": "específica e estratégica"}', 2),
    (v_cat_id, 'Argumentação', 'Explicar, convencer, sustentar propostas com lógica.', 15, 'parcial', '{"0": "não argumenta", "7": "argumentos comuns", "15": "argumentos personalizados"}', 3),
    (v_cat_id, 'Negociação', 'Buscar acordo em situações de resistência.', 15, 'parcial', '{"0": "não negocia", "7": "negociação simples", "15": "negociação estratégica"}', 4);

  -- Encerramento
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Encerramento do atendimento', 'nao_critica', 4) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Encerramento do atendimento' LIMIT 1);

  -- Críticas
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'FALHAS CRÍTICAS', 'critica', 5) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'FALHAS CRÍTICAS' LIMIT 1);

  -- ==================================
  -- UNIASSELVI GRADUAÇÃO (mesma estrutura que Continuada)
  -- ==================================
  
  -- Comunicação
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Comunicação', 'nao_critica', 1) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Comunicação' LIMIT 1);

  -- Processos
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Processos e procedimentos', 'nao_critica', 2) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Processos e procedimentos' LIMIT 1);

  -- Condução
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Condução do atendimento', 'nao_critica', 3) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Condução atendimento', 'Atendimento consultivo com começo, meio e fim.', 6, 'parcial', '{"0": "dispersa", "3": "conduz sem foco", "5": "conduz com clareza"}', 1),
    (v_cat_id, 'Sondagem', 'Coletar informações para personalizar o atendimento.', 10, 'parcial', '{"0": "ausente", "5": "genérica", "10": "específica e estratégica"}', 2),
    (v_cat_id, 'Argumentação', 'Explicar, convencer, sustentar propostas com lógica.', 15, 'parcial', '{"0": "não argumenta", "7": "argumentos comuns", "15": "argumentos personalizados"}', 3),
    (v_cat_id, 'Negociação', 'Buscar acordo em situações de resistência.', 15, 'parcial', '{"0": "não negocia", "7": "negociação simples", "15": "negociação estratégica"}', 4);

  -- Encerramento
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Encerramento do atendimento', 'nao_critica', 4) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Encerramento do atendimento' LIMIT 1);

  -- Críticas
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'FALHAS CRÍTICAS', 'critica', 5) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) SELECT
    v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'FALHAS CRÍTICAS' LIMIT 1);

END $$;
