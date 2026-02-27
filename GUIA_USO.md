# Guia de Uso do Sistema

## Primeiros Passos

### 1. Criar Conta de Administrador

1. Acesse a página de cadastro
2. Preencha os dados:
   - Nome completo
   - Email corporativo
   - Senha (mínimo 6 caracteres)
3. Após criar a conta, atualize o perfil no banco:
   ```sql
   UPDATE profiles
   SET role = 'administrador'
   WHERE email = 'seu@email.com';
   ```

### 2. Configuração Inicial

1. Acesse **Configurações** no menu
2. Configure:
   - Nome da empresa
   - Fuso horário
   - Preferências de notificação

### 3. Cadastrar Usuários

#### Criar Supervisores
1. Solicite que criem conta via página de signup
2. Após criação, atualize o role:
   ```sql
   UPDATE profiles
   SET role = 'supervisor'
   WHERE email = 'supervisor@empresa.com';
   ```

#### Criar Avaliadores
1. Solicite que criem conta via página de signup
2. Após criação, atualize o role:
   ```sql
   UPDATE profiles
   SET role = 'avaliador'
   WHERE email = 'avaliador@empresa.com';
   ```

#### Criar Consultores
1. Consultores criam conta via signup (role padrão: consultor)
2. Supervisor deve criar registro em `consultants`:
   ```sql
   INSERT INTO consultants (profile_id, supervisor_id, team_name, hire_date)
   VALUES (
     'uuid_do_profile',
     'uuid_do_supervisor',
     'Nome da Equipe',
     CURRENT_DATE
   );
   ```

## Fluxo de Trabalho Recomendado

### Ciclo Mensal

#### Início do Mês (Dia 1-5)
1. **Supervisor**: Definir metas mensais
   - Acesse "Metas"
   - Crie meta para cada consultor
   - Defina metas de equipe

2. **Supervisor**: Revisar calendário de treinamentos
   - Acesse "Treinamentos"
   - Verifique treinamentos agendados
   - Confirme participações obrigatórias

#### Durante o Mês (Dia 5-25)
3. **Avaliador**: Realizar auditorias de qualidade
   - Acesse "Qualidade"
   - Crie nova auditoria
   - Preencha score e observações
   - Adicione feedbacks estruturados

4. **Supervisor**: Revisar feedbacks e criar ações
   - Acesse "Qualidade"
   - Revise feedbacks pendentes
   - Crie ações corretivas quando necessário
   - Agende mentorias

5. **Supervisor**: Realizar mentorias
   - Acesse "Mentorias"
   - Execute sessões agendadas
   - Registre outcomes e próximos passos
   - Marque como concluída

6. **Supervisor**: Acompanhar metas diariamente
   - Acesse "Metas"
   - Verifique progresso individual
   - Identifique consultores abaixo de 75%
   - Tome ações corretivas

#### Final do Mês (Dia 25-30)
7. **Supervisor**: Reconhecer destaques
   - Acesse "Reconhecimento"
   - Crie reconhecimentos para top performers
   - Celebre evolução rápida
   - Destaque meta superada

8. **Supervisor/Admin**: Gerar relatórios
   - Acesse "Relatórios"
   - Exporte dados mensais
   - Analise tendências
   - Prepare apresentação gerencial

## Guia por Perfil

### Consultor

#### Dashboard
- Visualize suas métricas principais
- Acompanhe sua nota de qualidade
- Veja suas metas e progresso
- Verifique ações pendentes

#### Qualidade
- Acesse suas auditorias
- Leia feedbacks recebidos
- Responda ações corretivas

#### Treinamentos
- Veja treinamentos agendados
- Marque presença
- Complete pesquisas pós-treinamento
- Acesse materiais

#### Metas
- Acompanhe seu progresso diário
- Visualize gap para meta
- Veja projeção de atingimento

#### Reconhecimento
- Visualize seus reconhecimentos
- Celebre conquistas
- Compare evolução

### Avaliador

#### Dashboard
- Visão geral de qualidade da equipe
- Auditorias pendentes
- Consistência de avaliações

#### Qualidade
- Criar nova auditoria:
  1. Clique em "Nova Auditoria"
  2. Selecione consultor
  3. Preencha referência da ligação
  4. Atribua score (0-10)
  5. Adicione observações
  6. Salve

- Criar feedbacks:
  1. Após criar auditoria
  2. Adicione feedbacks por categoria:
     - Técnica
     - Comportamental
     - Processo
     - Comunicação
     - Produto
  3. Defina prioridade
  4. Marque se requer ação

### Supervisor

#### Dashboard Estratégico
- Métricas consolidadas da equipe
- Quadrantes de performance
- Alertas de desvios
- Top performers

#### Qualidade - Ações sobre Feedbacks
1. Revise feedbacks pendentes
2. Para cada feedback que requer ação:
   - Clique para abrir detalhes
   - Crie plano de ação
   - Defina prazo (SLA)
   - Agende follow-up
   - Salve

3. Acompanhe status:
   - Pendente (aguardando supervisor)
   - Em progresso (aguardando consultor)
   - Concluída (verificar resultado)

#### Mentorias
1. Criar mentoria:
   - Tipo: Individual, Grupo, Corretiva, etc.
   - Título e descrição
   - Data e duração
   - Objetivos
   - Consultor(es)

2. Após realizar:
   - Registre outcomes
   - Defina próximos passos
   - Anote score antes/depois
   - Marque como concluída

3. Criar ação corretiva:
   - Vincule à mentoria (opcional)
   - Defina plano de ação claro
   - Estabeleça prazo
   - Defina resultado esperado
   - Acompanhe adesão

#### Metas - Gerenciamento Ativo
1. Criar metas:
   - Individual: por consultor
   - Equipe: por time
   - Empresa: geral
   - Defina período
   - Estabeleça métrica e valor

2. Acompanhar diariamente:
   - Verifique % de atingimento
   - Identifique gaps críticos
   - Analise ritmo necessário vs real
   - Tome ações corretivas

3. Alertas automáticos:
   - Abaixo de 50% → Ação imediata
   - 50-75% → Atenção
   - 75-100% → No caminho
   - Acima de 100% → Reconhecer

#### Reconhecimento
1. Identifique oportunidades:
   - Top performer da semana/mês
   - Qualidade excelente (score > 9)
   - Evolução rápida (melhoria > 10%)
   - Meta superada (> 100%)
   - Melhor conversão

2. Crie reconhecimento:
   - Selecione tipo
   - Escreva título e descrição
   - Adicione métrica se aplicável
   - Marque como público
   - Salve

3. Compartilhe:
   - Dashboard visível para todos
   - Email automático ao consultor
   - Apresente em reuniões

#### Relatórios
1. Acesse relatórios predefinidos:
   - Performance geral
   - Evolução de qualidade
   - Atingimento de metas
   - Efetividade de treinamentos
   - Ações corretivas

2. Exporte dados:
   - Selecione período
   - Aplique filtros
   - Escolha formato (CSV, Excel, PDF)
   - Download

### Administrador

Possui acesso total a todas as funcionalidades acima, mais:

#### Configurações
1. Gestão de usuários:
   - Listar todos os usuários
   - Alterar roles
   - Desativar contas
   - Redefinir senhas

2. Notificações:
   - Configurar emails automáticos
   - Definir gatilhos
   - Customizar templates
   - Gerenciar SLAs

3. Integrações:
   - Conectar CRM externo
   - API keys
   - Webhooks
   - Logs de integração

4. Segurança:
   - Políticas de senha
   - Logs de auditoria
   - Controle de acesso
   - Backup e recuperação

## Melhores Práticas

### Para Avaliadores
- Realize auditorias regularmente (mínimo 2 por consultor/mês)
- Seja específico nos feedbacks
- Use a escala de prioridade corretamente
- Marque apenas feedbacks críticos como "requer ação"

### Para Supervisores
- Revise feedbacks no máximo em 24h
- Crie planos de ação claros e mensuráveis
- Acompanhe SLA de retorno dos consultores
- Realize mentorias dentro de 48h após feedback crítico
- Atualize metas semanalmente
- Reconheça evolução, não apenas resultados

### Para Consultores
- Acesse o sistema diariamente
- Responda ações corretivas no prazo
- Participe de todos os treinamentos obrigatórios
- Acompanhe suas metas
- Celebre suas conquistas

## Troubleshooting

### Não consigo acessar uma página
- Verifique se seu perfil tem permissão
- Tente fazer logout e login novamente
- Contate o administrador se persistir

### Dados não aparecem
- Verifique filtros aplicados
- Confirme que os dados foram criados
- Atualize a página (F5)
- Verifique sua conexão

### Erro ao salvar
- Verifique se todos os campos obrigatórios estão preenchidos
- Confirme que as datas são válidas
- Tente novamente
- Contate suporte se persistir

## Suporte

Para dúvidas ou problemas:
1. Consulte esta documentação
2. Verifique o FAQ (futuro)
3. Contate o administrador do sistema
4. Abra um ticket de suporte
