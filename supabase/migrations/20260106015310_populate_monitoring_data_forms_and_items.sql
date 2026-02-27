/*
  # Popular Dados de Monitoria

  Insere categorias e itens dos 3 formulários completos conforme Manual HAG
*/

DO $$
DECLARE
  v_form_uni_grad uuid;
  v_form_uni_cont uuid;
  v_form_uniasselvi_grad uuid;
  v_cat_id uuid;
BEGIN
  -- Obter IDs dos formulários
  SELECT id INTO v_form_uni_grad FROM monitoring_forms WHERE product = 'Graduação' AND institution = 'Unicesumar';
  SELECT id INTO v_form_uni_cont FROM monitoring_forms WHERE product = 'Continuada' AND institution = 'Unicesumar';
  SELECT id INTO v_form_uniasselvi_grad FROM monitoring_forms WHERE product = 'Graduação' AND institution = 'Uniasselvi';

  -- ==================================
  -- UNICESUMAR GRADUAÇÃO
  -- ==================================
  
  -- Comunicação (24 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Comunicação', 'nao_critica', 1) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Padrão e personalização atendimento', 'Recepcionar o candidato pelo nome, realizando a saudação de acordo com o horário. Apresentar-se em nome da IES e confirmar curso e polo.', 5, 'parcial', '{"0": "sem personalização", "3": "personalização esporádica", "5": "personalização consistente"}', 1),
    (v_cat_id, 'Empatia, cordialidade e expressões positivas', 'Demonstrar empatia, sem rudeza. Ser prestativo, usar palavras cordiais. Utilizar expressões de cortesia.', 5, 'parcial', '{"0": "comunicação neutra", "3": "cordial limitado", "5": "empático e acolhedor"}', 2),
    (v_cat_id, 'Pausas e contextualização', 'Justificar pausas com cordialidade, manter o candidato informado sobre tempos de espera.', 4, 'integral', NULL, 3),
    (v_cat_id, 'Assertividade da comunicação', 'Garantir comunicação clara, objetiva e sem ambiguidades. Utilizar perguntas de confirmação.', 5, 'parcial', '{"0": "confusa", "3": "razoável", "5": "objetiva e clara"}', 4),
    (v_cat_id, 'Erros de português', 'Evitar erros graves de gramática e ortografia. Evitar gerundismo excessivo.', 5, 'parcial', '{"0": "erros graves", "3": "erros leves", "5": "sem erros"}', 5);

  -- Processos (25 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Processos e procedimentos', 'nao_critica', 2) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Informações corretas', 'Não omitir ou repassar informações diferentes dos processos da instituição.', 10, 'integral', NULL, 1),
    (v_cat_id, 'Informações completas', 'Fornecer detalhes completos: curso, polo, ingresso, metodologia, valores, documentação, pagamento, início.', 5, 'parcial', '{"0": "incompleto", "3": "quase completo", "5": "completo"}', 2),
    (v_cat_id, 'Qualidade no registro', 'Registrar corretamente em Omni, Portal Nead, Bitrix. Usar etiquetas corretas.', 10, 'integral', NULL, 3);

  -- Condução (45 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Condução do atendimento', 'nao_critica', 3) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Condução atendimento', 'Atendimento consultivo com começo, meio e fim.', 5, 'parcial', '{"0": "dispersa", "3": "sem foco", "5": "com clareza"}', 1),
    (v_cat_id, 'Sondagem', 'Coletar informações para personalizar. Sondar motivos de negativa.', 10, 'parcial', '{"0": "ausente", "5": "genérica", "10": "estratégica"}', 2),
    (v_cat_id, 'Argumentação', 'Explicar, convencer, sustentar propostas com lógica. Contornar objeções.', 15, 'parcial', '{"0": "não argumenta", "7": "comum", "15": "personalizado"}', 3),
    (v_cat_id, 'Negociação', 'Buscar acordo em resistência. Propor alternativas.', 15, 'parcial', '{"0": "não negocia", "7": "simples", "15": "estratégica"}', 4);

  -- Encerramento (6 pontos)
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'Encerramento do atendimento', 'nao_critica', 4) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Encerramento', 'Confirmar dúvidas. Agradecer. Convidar para avaliar.', 4, 'parcial', '{"0": "sem fechamento", "2": "sem direcionamento", "4": "ativo"}', 1),
    (v_cat_id, 'Pesquisa de satisfação', 'Enviar pesquisa.', 2, 'integral', NULL, 2);

  -- Críticas
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_grad, 'FALHAS CRÍTICAS', 'critica', 5) RETURNING id INTO v_cat_id;
  
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, display_order) VALUES
    (v_cat_id, 'Encerramento ou abandono', 'Encerrar antes de iniciar ou durante atendimento.', 0, 'integral', 1),
    (v_cat_id, 'Destrato ao candidato', 'Discussão, grosseria, ironia.', 0, 'integral', 2),
    (v_cat_id, 'Falar negativamente', 'Falar mal da instituição ou colegas.', 0, 'integral', 3),
    (v_cat_id, 'Ausência de registro', 'Não registrar em Portal Nead ou Bitrix.', 0, 'integral', 4),
    (v_cat_id, 'Uso pessoal', 'Usar ferramenta para fins pessoais.', 0, 'integral', 5),
    (v_cat_id, 'Transferência indevida', 'Transferir para célula errada.', 0, 'integral', 6),
    (v_cat_id, 'Informações incorretas', 'Repassar info errada de outra célula.', 0, 'integral', 7),
    (v_cat_id, 'Informações sigilosas', 'Repassar informações estratégicas.', 0, 'integral', 8),
    (v_cat_id, 'Sem negociação', 'Atendimento informativo sem interesse.', 0, 'integral', 9),
    (v_cat_id, 'Venda indevida', 'Marcar venda sem esforço real.', 0, 'integral', 10);

  -- ==================================
  -- CONTINUADA (copiar de Graduação com ajuste na condução)
  -- ==================================
  
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Comunicação', 'nao_critica', 1) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) 
  SELECT v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Comunicação');

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Processos e procedimentos', 'nao_critica', 2) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Processos e procedimentos');

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Condução do atendimento', 'nao_critica', 3) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Condução atendimento', 'Atendimento consultivo com começo, meio e fim.', 6, 'parcial', '{"0": "dispersa", "3": "sem foco", "5": "com clareza"}', 1),
    (v_cat_id, 'Sondagem', 'Coletar informações para personalizar.', 10, 'parcial', '{"0": "ausente", "5": "genérica", "10": "estratégica"}', 2),
    (v_cat_id, 'Argumentação', 'Explicar, convencer com lógica.', 15, 'parcial', '{"0": "não argumenta", "7": "comum", "15": "personalizado"}', 3),
    (v_cat_id, 'Negociação', 'Buscar acordo.', 15, 'parcial', '{"0": "não negocia", "7": "simples", "15": "estratégica"}', 4);

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'Encerramento do atendimento', 'nao_critica', 4) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Encerramento do atendimento');

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uni_cont, 'FALHAS CRÍTICAS', 'critica', 5) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'FALHAS CRÍTICAS');

  -- ==================================
  -- UNIASSELVI (igual Continuada)
  -- ==================================
  
  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Comunicação', 'nao_critica', 1) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Comunicação');

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Processos e procedimentos', 'nao_critica', 2) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Processos e procedimentos');

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Condução do atendimento', 'nao_critica', 3) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order) VALUES
    (v_cat_id, 'Condução atendimento', 'Atendimento consultivo com começo, meio e fim.', 6, 'parcial', '{"0": "dispersa", "3": "sem foco", "5": "com clareza"}', 1),
    (v_cat_id, 'Sondagem', 'Coletar informações para personalizar.', 10, 'parcial', '{"0": "ausente", "5": "genérica", "10": "estratégica"}', 2),
    (v_cat_id, 'Argumentação', 'Explicar, convencer com lógica.', 15, 'parcial', '{"0": "não argumenta", "7": "comum", "15": "personalizado"}', 3),
    (v_cat_id, 'Negociação', 'Buscar acordo.', 15, 'parcial', '{"0": "não negocia", "7": "simples", "15": "estratégica"}', 4);

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'Encerramento do atendimento', 'nao_critica', 4) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, partial_options, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, partial_options, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'Encerramento do atendimento');

  INSERT INTO monitoring_categories (form_id, category_name, section, display_order) VALUES
    (v_form_uniasselvi_grad, 'FALHAS CRÍTICAS', 'critica', 5) RETURNING id INTO v_cat_id;
  INSERT INTO monitoring_items (category_id, item_name, description, weight, scoring_type, display_order)
  SELECT v_cat_id, item_name, description, weight, scoring_type, display_order
  FROM monitoring_items WHERE category_id = (SELECT id FROM monitoring_categories WHERE form_id = v_form_uni_grad AND category_name = 'FALHAS CRÍTICAS');

END $$;
