# Sistema de Gestão de Consultores Educacionais

Sistema SaaS completo para gestão de qualidade, performance, treinamento e mentoria de consultores educacionais, com foco em tomada de decisão gerencial e controle de evolução individual e coletiva.

## Visão Geral

Este sistema evidencia a relação:
**Treinamento → Qualidade → Comportamento → Performance → Meta → Reconhecimento**

## Funcionalidades Principais

### 1. Gestão de Qualidade e Auditoria
- Registro de auditorias de qualidade
- Feedbacks estruturados por categoria
- Acompanhamento de SLA de devolutivas
- Identificação de gargalos técnicos e comportamentais
- Evolução de nota de qualidade por período

### 2. Mentorias e Ações Corretivas
- Registro de sessões de mentoria (individual, grupo, corretiva)
- Planos de ação estruturados
- Acompanhamento de efetividade (antes × depois)
- Controle de status e adesão
- Histórico completo de intervenções

### 3. Treinamentos
- Gestão de treinamentos por categoria
- Controle de participação e presença
- Links para pesquisas pós-treinamento
- Análise de impacto na qualidade e performance
- Histórico individual de capacitações

### 4. Metas e Performance
- Metas individuais e coletivas
- Acompanhamento em tempo real
- Visualização de gap e projeção
- Alertas de desvios críticos
- Métricas de conversão e produtividade

### 5. Reconhecimento
- Sistema de reconhecimento por tipo
- Top performers
- Destaques do dia/semana/mês
- Evolução rápida
- Celebração de conquistas

### 6. Relatórios e Analytics
- Dashboard executivo
- Indicadores estratégicos
- Análise de quadrantes de performance
- Exportação de dados (CSV, Excel, PDF)
- Relatórios personalizados

## Perfis de Acesso

### 1. Consultor
- Visualiza próprias métricas
- Acessa treinamentos
- Acompanha metas pessoais
- Recebe feedbacks
- Visualiza reconhecimentos

### 2. Avaliador / Auditor
- Realiza auditorias de qualidade
- Cria feedbacks estruturados
- Visualiza histórico de avaliações
- Acessa métricas de qualidade

### 3. Supervisor / Gestor
- Acesso completo à equipe
- Gerencia mentorias e ações corretivas
- Aprova e acompanha feedbacks
- Define e monitora metas
- Cria reconhecimentos
- Acessa relatórios gerenciais

### 4. Administrador
- Acesso total ao sistema
- Gerencia usuários e perfis
- Configura notificações
- Configura integrações
- Acessa configurações de segurança

## Tecnologias Utilizadas

### Frontend
- React 18
- TypeScript
- Tailwind CSS
- React Router DOM
- Lucide React (ícones)
- Vite

### Backend & Banco de Dados
- Supabase (PostgreSQL)
- Row Level Security (RLS)
- API REST
- Autenticação JWT

### Segurança
- RLS em todas as tabelas
- Políticas por perfil de usuário
- Autenticação com Supabase Auth
- Validação de permissões por rota

## Estrutura do Banco de Dados

### Principais Tabelas

1. **profiles** - Perfis de usuários com roles
2. **consultants** - Informações detalhadas dos consultores
3. **quality_audits** - Auditorias de qualidade
4. **quality_feedbacks** - Feedbacks estruturados
5. **feedback_actions** - Ações dos supervisores
6. **mentoring_sessions** - Sessões de mentoria
7. **corrective_actions** - Ações corretivas
8. **action_follow_ups** - Acompanhamento de ações
9. **trainings** - Treinamentos disponíveis
10. **training_participations** - Participações em treinamentos
11. **goals** - Metas individuais e coletivas
12. **goal_progress** - Progresso das metas
13. **performance_metrics** - Métricas de performance
14. **commercial_metrics** - Métricas comerciais detalhadas
15. **recognitions** - Reconhecimentos e premiações
16. **notification_settings** - Configurações de notificações
17. **email_logs** - Histórico de emails

## Como Executar

### Pré-requisitos
- Node.js 18+
- NPM ou Yarn
- Conta Supabase

### Instalação

1. Clone o repositório
2. Instale as dependências:
```bash
npm install
```

3. Configure as variáveis de ambiente no arquivo `.env`:
```
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anonima
```

4. Execute o projeto:
```bash
npm run dev
```

5. Para build de produção:
```bash
npm run build
```

## Estrutura de Pastas

```
src/
├── components/        # Componentes reutilizáveis
│   ├── Layout.tsx
│   ├── ProtectedRoute.tsx
│   └── StatCard.tsx
├── contexts/          # Contextos React
│   └── AuthContext.tsx
├── lib/               # Configurações e utilitários
│   └── supabase.ts
├── pages/             # Páginas da aplicação
│   ├── Dashboard.tsx
│   ├── Qualidade.tsx
│   ├── Mentorias.tsx
│   ├── Treinamentos.tsx
│   ├── Metas.tsx
│   ├── Reconhecimento.tsx
│   ├── Relatorios.tsx
│   ├── Configuracoes.tsx
│   ├── Login.tsx
│   ├── Signup.tsx
│   └── Unauthorized.tsx
├── types/             # Definições TypeScript
│   └── database.ts
└── App.tsx           # Componente principal
```

## Funcionalidades Futuras

- [ ] Gráficos interativos com bibliotecas de visualização
- [ ] Sistema de notificações em tempo real
- [ ] Integração com CRM educacional externo
- [ ] Webhooks para automação de processos
- [ ] Calendário integrado para agendamentos
- [ ] Sistema de gamificação
- [ ] Módulo de gestão de leads
- [ ] Analytics avançado com IA
- [ ] Exportação automática de relatórios agendados
- [ ] App mobile nativo

## Boas Práticas Implementadas

### Segurança
- Row Level Security em todas as tabelas
- Validação de permissões por perfil
- Autenticação segura com JWT
- Proteção contra SQL injection
- HTTPS obrigatório

### Performance
- Índices otimizados no banco
- Consultas com paginação
- Lazy loading de componentes
- Cache de dados quando apropriado

### Manutenibilidade
- Código TypeScript tipado
- Componentização adequada
- Separação de responsabilidades
- Documentação inline
- Estrutura modular

### UX/UI
- Design responsivo
- Feedback visual claro
- Loading states
- Mensagens de erro amigáveis
- Navegação intuitiva

## Suporte

Para dúvidas ou suporte, entre em contato com a equipe de desenvolvimento.

## Licença

Propriedade privada. Todos os direitos reservados.
