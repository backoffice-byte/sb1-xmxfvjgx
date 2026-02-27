# Estrutura do Projeto

## Arquivos Principais

```
project/
│
├── 📄 README.md                    # Documentação principal
├── 📄 ARQUITETURA.md               # Documentação de arquitetura
├── 📄 GUIA_USO.md                  # Guia de uso por perfil
├── 📄 MODELAGEM_BD.md              # Modelagem do banco de dados
├── 📄 SUMARIO_EXECUTIVO.md         # Sumário executivo do projeto
├── 📄 DADOS_EXEMPLO.sql            # Scripts SQL para dados de exemplo
├── 📄 ESTRUTURA_PROJETO.md         # Este arquivo
│
├── 📦 package.json                 # Dependências do projeto
├── 📦 package-lock.json            # Lock de dependências
│
├── ⚙️ vite.config.ts               # Configuração do Vite
├── ⚙️ tsconfig.json                # Configuração TypeScript
├── ⚙️ tsconfig.app.json            # Config TS para aplicação
├── ⚙️ tsconfig.node.json           # Config TS para Node
├── ⚙️ tailwind.config.js           # Configuração Tailwind CSS
├── ⚙️ postcss.config.js            # Configuração PostCSS
├── ⚙️ eslint.config.js             # Configuração ESLint
│
├── 🌐 index.html                   # HTML principal
├── 🔒 .env                         # Variáveis de ambiente (não commitado)
├── 📝 .gitignore                   # Arquivos ignorados pelo Git
│
└── 📁 src/                         # Código fonte
    │
    ├── 📄 App.tsx                  # Componente raiz com rotas
    ├── 📄 main.tsx                 # Entry point da aplicação
    ├── 📄 index.css                # Estilos globais
    ├── 📄 vite-env.d.ts            # Tipos do Vite
    │
    ├── 📁 components/              # Componentes reutilizáveis
    │   ├── Layout.tsx              # Layout principal (sidebar + header)
    │   ├── ProtectedRoute.tsx      # HOC para proteção de rotas
    │   └── StatCard.tsx            # Card de estatísticas
    │
    ├── 📁 contexts/                # Contextos React
    │   └── AuthContext.tsx         # Contexto de autenticação
    │
    ├── 📁 lib/                     # Bibliotecas e configurações
    │   └── supabase.ts             # Cliente Supabase
    │
    ├── 📁 types/                   # Definições TypeScript
    │   └── database.ts             # Tipos do banco de dados
    │
    └── 📁 pages/                   # Páginas da aplicação
        ├── Login.tsx               # Página de login
        ├── Signup.tsx              # Página de cadastro
        ├── Dashboard.tsx           # Dashboard principal
        ├── Qualidade.tsx           # Gestão de qualidade
        ├── Mentorias.tsx           # Gestão de mentorias
        ├── Treinamentos.tsx        # Gestão de treinamentos
        ├── Metas.tsx               # Acompanhamento de metas
        ├── Reconhecimento.tsx      # Sistema de reconhecimento
        ├── Relatorios.tsx          # Relatórios e analytics
        ├── Configuracoes.tsx       # Configurações do sistema
        └── Unauthorized.tsx        # Página de acesso negado
```

## Dependências Principais

### Produção
```json
{
  "@supabase/supabase-js": "^2.57.4",  // Cliente Supabase
  "lucide-react": "^0.344.0",          // Ícones
  "react": "^18.3.1",                   // React
  "react-dom": "^18.3.1",               // React DOM
  "react-router-dom": "^6.x"            // Roteamento
}
```

### Desenvolvimento
```json
{
  "@vitejs/plugin-react": "^4.3.1",    // Plugin Vite para React
  "typescript": "^5.5.3",               // TypeScript
  "tailwindcss": "^3.4.1",             // Tailwind CSS
  "eslint": "^9.9.1",                  // Linter
  "vite": "^5.4.2"                     // Build tool
}
```

## Scripts NPM

```bash
npm run dev        # Inicia servidor de desenvolvimento
npm run build      # Cria build de produção
npm run preview    # Preview do build de produção
npm run lint       # Executa linter
npm run typecheck  # Verifica tipos TypeScript
```

## Variáveis de Ambiente

Arquivo `.env` (criar na raiz do projeto):
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
```

## Estrutura do Banco de Dados

### 17 Tabelas Principais

**Usuários e Perfis**
- `profiles` - Perfis de usuários
- `consultants` - Dados dos consultores

**Qualidade**
- `quality_audits` - Auditorias
- `quality_feedbacks` - Feedbacks
- `feedback_actions` - Ações dos supervisores

**Desenvolvimento**
- `mentoring_sessions` - Sessões de mentoria
- `corrective_actions` - Ações corretivas
- `action_follow_ups` - Acompanhamentos
- `trainings` - Treinamentos
- `training_participations` - Participações

**Performance**
- `goals` - Metas
- `goal_progress` - Progresso
- `performance_metrics` - Métricas gerais
- `commercial_metrics` - Métricas comerciais

**Engajamento**
- `recognitions` - Reconhecimentos
- `notification_settings` - Configurações
- `email_logs` - Histórico de emails

## Rotas da Aplicação

### Públicas
- `/login` - Login
- `/signup` - Cadastro

### Protegidas (Todos os autenticados)
- `/` - Dashboard
- `/treinamentos` - Treinamentos
- `/metas` - Metas
- `/reconhecimento` - Reconhecimentos

### Avaliador+
- `/qualidade` - Qualidade e auditorias

### Supervisor+
- `/mentorias` - Mentorias e ações
- `/relatorios` - Relatórios

### Apenas Administrador
- `/configuracoes` - Configurações

### Especial
- `/unauthorized` - Acesso negado

## Fluxo de Autenticação

```
1. Usuário acessa /login
2. Submete credenciais
3. Supabase Auth valida
4. JWT Token gerado
5. Profile carregado
6. Redirecionado para Dashboard
7. Cada página verifica permissões via RLS
```

## Segurança

### Row Level Security (RLS)
Todas as 17 tabelas possuem RLS habilitado com políticas específicas por perfil.

### Controle de Rotas
ProtectedRoute component valida:
- Autenticação (JWT válido)
- Autorização (role permitido)
- Redireciona se não autorizado

## Build e Deploy

### Build de Produção
```bash
npm run build
# Gera pasta dist/ com arquivos otimizados
```

### Arquivos Gerados
```
dist/
├── index.html              # HTML otimizado
├── assets/
│   ├── index-[hash].css   # CSS minificado
│   └── index-[hash].js    # JS minificado e tree-shaked
```

### Deploy Recomendado
- **Vercel** (recomendado)
- **Netlify**
- **Cloudflare Pages**
- Qualquer host de SPA

### Variáveis de Ambiente no Deploy
Configurar:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Logs e Debugging

### Development
```typescript
console.log() // Visível no browser console
console.error() // Erros destacados
```

### Production (Futuro)
- Sentry para error tracking
- LogRocket para session replay
- Google Analytics para analytics

## Performance

### Métricas Alvo
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3.5s
- Bundle size: < 500KB (gzipped)

### Otimizações Implementadas
- Code splitting via React Router
- Tree shaking automático (Vite)
- CSS minificado
- Assets otimizados

## Manutenção

### Atualizar Dependências
```bash
npm outdated           # Ver pacotes desatualizados
npm update            # Atualizar minor/patch
npm install [pkg]@latest  # Atualizar major
```

### Verificar Segurança
```bash
npm audit             # Verificar vulnerabilidades
npm audit fix         # Corrigir automaticamente
```

### Linter e Formatação
```bash
npm run lint          # Verificar código
npm run typecheck     # Verificar tipos
```

## Próximos Passos de Desenvolvimento

### Funcionalidades Pendentes
1. Formulários de criação/edição
2. Gráficos interativos
3. Notificações em tempo real
4. Busca avançada
5. Filtros dinâmicos

### Melhorias Técnicas
1. Testes unitários (Vitest)
2. Testes E2E (Cypress)
3. CI/CD pipeline
4. Monitoramento de erros
5. Analytics de uso

## Suporte e Documentação

- 📖 README.md - Visão geral e setup
- 🏗️ ARQUITETURA.md - Detalhes técnicos
- 📚 GUIA_USO.md - Manual do usuário
- 🗄️ MODELAGEM_BD.md - Banco de dados
- 📊 SUMARIO_EXECUTIVO.md - Visão executiva
- 💾 DADOS_EXEMPLO.sql - Scripts SQL
