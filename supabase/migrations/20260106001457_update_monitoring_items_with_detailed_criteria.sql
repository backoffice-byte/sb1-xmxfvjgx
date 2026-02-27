/*
  # Atualizar Itens de Monitoria com Critérios Detalhados

  1. Adiciona descrições detalhadas dos critérios de avaliação
  2. Mantém a estrutura existente de 3 formulários
  3. Cada item recebe critério explicativo completo

  Este é o padrão HAG de monitoria de qualidade
*/

-- UNICESUMAR GRADUAÇÃO - Atualizar critérios detalhados
DO $$
DECLARE
  v_form_id uuid;
BEGIN
  SELECT id INTO v_form_id FROM monitoring_forms 
  WHERE product = 'Graduação' AND institution = 'Unicesumar';

  -- Comunicação
  UPDATE monitoring_items SET detailed_criteria = 'O consultor deve cumprimentar o cliente de forma amigável, se apresentar e identificar a empresa'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Comunicação')
    AND item_name = 'Saudação Inicial';

  UPDATE monitoring_items SET detailed_criteria = 'Evita termos técnicos sem explicação, fala de forma objetiva e compreensível'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Comunicação')
    AND item_name = 'Clareza na Comunicação';

  UPDATE monitoring_items SET detailed_criteria = 'Não interrompe, faz perguntas pertinentes, confirma entendimento'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Comunicação')
    AND item_name = 'Escuta Ativa';

  UPDATE monitoring_items SET detailed_criteria = 'Voz clara, volume adequado, ritmo nem muito rápido nem muito lento'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Comunicação')
    AND item_name LIKE 'Tom de Voz%';

  -- Processo
  UPDATE monitoring_items SET detailed_criteria = 'Confirma nome completo, CPF, data de nascimento e outras informações necessárias'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Processo')
    AND item_name LIKE 'Identificação%';

  UPDATE monitoring_items SET detailed_criteria = 'Acessa os sistemas necessários, verifica informações cadastrais e histórico'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Processo')
    AND item_name LIKE 'Consulta%';

  UPDATE monitoring_items SET detailed_criteria = 'Preenche todos os campos obrigatórios, registra observações relevantes'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Processo')
    AND item_name LIKE 'Registro%';

  UPDATE monitoring_items SET detailed_criteria = 'Respeita a ordem das etapas, não pula passos importantes'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Processo')
    AND item_name LIKE 'Seguimento%';

  -- Postura
  UPDATE monitoring_items SET detailed_criteria = 'Coloca-se no lugar do cliente, demonstra interesse genuíno'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Postura')
    AND item_name = 'Empatia';

  UPDATE monitoring_items SET detailed_criteria = 'Comportamento adequado, respeito, seriedade sem ser frio'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Postura')
    AND item_name = 'Profissionalismo';

  UPDATE monitoring_items SET detailed_criteria = 'Antecipa necessidades, oferece soluções sem que seja solicitado'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Postura')
    AND item_name = 'Proatividade';

  UPDATE monitoring_items SET detailed_criteria = 'Não se altera com reclamações, mantém a calma e profissionalismo'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Postura')
    AND item_name LIKE 'Controle%';

  -- Venda
  UPDATE monitoring_items SET detailed_criteria = 'Faz perguntas investigativas, entende o perfil e objetivo do cliente'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Venda')
    AND item_name LIKE 'Identificação%';

  UPDATE monitoring_items SET detailed_criteria = 'Oferece opções que fazem sentido para o cliente, explica benefícios'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Venda')
    AND item_name LIKE 'Apresentação%';

  UPDATE monitoring_items SET detailed_criteria = 'Fala dos diferenciais, vantagens, resultados que o cliente terá'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Venda')
    AND item_name LIKE 'Argumentação%';

  UPDATE monitoring_items SET detailed_criteria = 'Ouve a objeção, valida, apresenta alternativas ou contornos'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Venda')
    AND item_name LIKE 'Tratamento%';

  -- Encerramento
  UPDATE monitoring_items SET detailed_criteria = 'Recapitula os principais pontos, confirma o que foi definido'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Encerramento')
    AND item_name LIKE 'Resumo%';

  UPDATE monitoring_items SET detailed_criteria = 'Confirma se o cliente entendeu todas as informações, pergunta se ficou alguma dúvida'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Encerramento')
    AND item_name LIKE 'Confirmação%';

  UPDATE monitoring_items SET detailed_criteria = 'Agradece o contato, deseja sucesso, se despede de forma amigável e profissional'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Encerramento')
    AND item_name LIKE 'Despedida%';

  UPDATE monitoring_items SET detailed_criteria = 'Agenda retorno se necessário, registra pendências no sistema'
  WHERE category_id IN (SELECT id FROM monitoring_categories WHERE form_id = v_form_id AND category_name = 'Encerramento')
    AND item_name LIKE '%Follow%';

END $$;

-- Replicar para UNICESUMAR CONTINUADA
DO $$
DECLARE
  v_form_grad_id uuid;
  v_form_cont_id uuid;
BEGIN
  SELECT id INTO v_form_grad_id FROM monitoring_forms 
  WHERE product = 'Graduação' AND institution = 'Unicesumar';
  
  SELECT id INTO v_form_cont_id FROM monitoring_forms 
  WHERE product = 'Continuada' AND institution = 'Unicesumar';

  UPDATE monitoring_items mi_dest
  SET detailed_criteria = mi_src.detailed_criteria
  FROM monitoring_items mi_src
  JOIN monitoring_categories mc_src ON mc_src.id = mi_src.category_id
  JOIN monitoring_categories mc_dest ON mc_dest.category_name = mc_src.category_name
  WHERE mi_dest.category_id = mc_dest.id
    AND mc_src.form_id = v_form_grad_id
    AND mc_dest.form_id = v_form_cont_id
    AND mi_dest.item_name = mi_src.item_name;
END $$;

-- Replicar para UNIASSELVI GRADUAÇÃO
DO $$
DECLARE
  v_form_uni_id uuid;
  v_form_uniasselvi_id uuid;
BEGIN
  SELECT id INTO v_form_uni_id FROM monitoring_forms 
  WHERE product = 'Graduação' AND institution = 'Unicesumar';
  
  SELECT id INTO v_form_uniasselvi_id FROM monitoring_forms 
  WHERE product = 'Graduação' AND institution = 'Uniasselvi';

  UPDATE monitoring_items mi_dest
  SET detailed_criteria = mi_src.detailed_criteria
  FROM monitoring_items mi_src
  JOIN monitoring_categories mc_src ON mc_src.id = mi_src.category_id
  JOIN monitoring_categories mc_dest ON mc_dest.category_name = mc_src.category_name
  WHERE mi_dest.category_id = mc_dest.id
    AND mc_src.form_id = v_form_uni_id
    AND mc_dest.form_id = v_form_uniasselvi_id
    AND mi_dest.item_name = mi_src.item_name;
END $$;
