# Documentação de Arquitetura

## Visão Geral da Arquitetura

O sistema segue uma arquitetura moderna de SaaS com separação clara entre frontend e backend, utilizando Supabase como backend-as-a-service.

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  ┌────────────┐  ┌────────────┐  ┌─────────────────────┐   │
│  │   Pages    │  │ Components │  │  Contexts/Hooks     │   │
│  └────────────┘  └────────────┘  └─────────────────────┘   │
│         │                │                    │              │
│         └────────────────┴────────────────────┘              │
│                          │                                    │
│                    Supabase Client                           │
└─────────────────────────┴─────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │  Supabase   │
                    │  (Backend)  │
                    └──────┬──────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                   │
┌───────▼────────┐ ┌───────▼────────┐ ┌──────▼─────┐
│  PostgreSQL    │ │  Auth Service  │ │  Storage   │
│   Database     │ │  (JWT + RLS)   │ │            │
└────────────────┘ └────────────────┘ └────────────┘
```

## Camadas da Aplicação

### 1. Camada de Apresentação (Frontend)

#### Pages
Páginas principais da aplicação, cada uma com responsabilidade única:

- **Login/Signup**: Autenticação e cadastro
- **Dashboard**: Visão geral e indicadores principais
- **Qualidade**: Gestão de auditorias e feedbacks
- **Mentorias**: Controle de mentorias e ações corretivas
- **Treinamentos**: Gestão de capacitações
- **Metas**: Acompanhamento de objetivos
- **Reconhecimento**: Sistema de premiação
- **Relatórios**: Analytics e exportações
- **Configurações**: Administração do sistema

#### Components
Componentes reutilizáveis:

- **Layout**: Estrutura base com sidebar e header
- **ProtectedRoute**: Controle de acesso por role
- **StatCard**: Card de estatísticas reutilizável

#### Contexts
Gerenciamento de estado global:

- **AuthContext**: Autenticação, perfil do usuário e permissões

### 2. Camada de Serviços

#### Supabase Client
Cliente configurado para comunicação com o backend:
- Autenticação
- Queries ao banco de dados
- Realtime subscriptions (preparado para futuro)

### 3. Camada de Dados (Backend)

#### PostgreSQL + Supabase
Banco de dados relacional com 17 tabelas principais organizadas em módulos:

**Módulo de Usuários**
- profiles
- consultants

**Módulo de Qualidade**
- quality_audits
- quality_feedbacks
- feedback_actions

**Módulo de Desenvolvimento**
- mentoring_sessions
- corrective_actions
- action_follow_ups
- trainings
- training_participations

**Módulo de Performance**
- goals
- goal_progress
- performance_metrics
- commercial_metrics

**Módulo de Engajamento**
- recognitions
- notification_settings
- email_logs

## Modelo de Segurança

### Row Level Security (RLS)

Todas as tabelas possuem RLS habilitado com políticas específicas:

#### Consultor
- SELECT: Apenas seus próprios dados
- UPDATE: Apenas campos permitidos (resposta de feedback)
- INSERT: Não permitido
- DELETE: Não permitido

#### Avaliador
- SELECT: Dados de auditorias (próprias e outras para referência)
- INSERT: Criar auditorias e feedbacks
- UPDATE: Suas próprias auditorias
- DELETE: Não permitido

#### Supervisor
- SELECT: Todos os dados da equipe
- INSERT: Mentorias, ações corretivas, metas
- UPDATE: Feedbacks, ações, metas
- DELETE: Ações específicas (com audit log)

#### Administrador
- SELECT: Todos os dados
- INSERT: Todos os módulos
- UPDATE: Todos os módulos
- DELETE: Com restrições de segurança

### Autenticação

```
Fluxo de Autenticação:
1. Usuário faz login (email/senha)
2. Supabase Auth valida credenciais
3. JWT Token é gerado
4. Token inclui: user_id, email, role
5. RLS policies validam cada query usando auth.uid()
```

## Fluxo de Dados

### Exemplo: Criar Auditoria de Qualidade

```
1. Avaliador acessa página de Qualidade
   └─> ProtectedRoute verifica role ['avaliador', 'supervisor', 'administrador']

2. Clica em "Nova Auditoria"
   └─> Modal/Formulário é exibido

3. Preenche dados e submete
   └─> Frontend envia INSERT via Supabase Client

4. Supabase valida:
   ├─> JWT Token válido?
   ├─> RLS policy permite INSERT?
   └─> Constraints do banco OK?

5. Se OK:
   ├─> Registro criado
   ├─> Triggers executados (updated_at)
   └─> Resposta enviada ao frontend

6. Frontend atualiza UI
   ├─> Lista de auditorias recarregada
   └─> Notificação de sucesso exibida
```

## Padrões de Código

### Nomenclatura

**Componentes**: PascalCase
```typescript
export function Dashboard() { }
export function StatCard() { }
```

**Funções**: camelCase
```typescript
const loadAudits = async () => { }
const getScoreColor = (score: number) => { }
```

**Constantes**: UPPER_SNAKE_CASE
```typescript
const MAX_RETRIES = 3;
const API_TIMEOUT = 5000;
```

**Tipos**: PascalCase
```typescript
interface QualityAudit { }
type UserRole = 'consultor' | 'avaliador';
```

### Estrutura de Componentes

```typescript
// 1. Imports
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

// 2. Types/Interfaces
interface Props {
  title: string;
}

// 3. Component
export function MyComponent({ title }: Props) {
  // 3.1 Hooks
  const { profile } = useAuth();
  const [data, setData] = useState([]);

  // 3.2 Effects
  useEffect(() => {
    loadData();
  }, []);

  // 3.3 Functions
  const loadData = async () => {
    // Implementation
  };

  // 3.4 Render
  return (
    <div>{title}</div>
  );
}
```

### Padrões de Query (Supabase)

```typescript
// Buscar com relacionamentos
const { data } = await supabase
  .from('quality_audits')
  .select(`
    *,
    consultants!inner(
      profiles!inner(full_name)
    )
  `)
  .order('created_at', { ascending: false });

// Buscar um registro (usar maybeSingle)
const { data } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .maybeSingle(); // Retorna null se não encontrar

// Insert com verificação
const { error } = await supabase
  .from('goals')
  .insert({
    consultant_id: id,
    metric_name: 'Conversão',
    target_value: 50
  });

if (error) throw error;
```

## Estratégias de Otimização

### Performance de Queries

1. **Índices criados**:
```sql
CREATE INDEX idx_quality_audits_consultant ON quality_audits(consultant_id);
CREATE INDEX idx_quality_audits_date ON quality_audits(audit_date DESC);
CREATE INDEX idx_performance_consultant_date ON performance_metrics(consultant_id, metric_date DESC);
```

2. **Limite de registros**:
```typescript
.limit(50) // Paginação
```

3. **Select específico**:
```typescript
.select('id, name, email') // Apenas campos necessários
```

### Performance de Frontend

1. **Lazy Loading** (preparado para):
```typescript
const Dashboard = lazy(() => import('./pages/Dashboard'));
```

2. **Memoização** (quando necessário):
```typescript
const filteredData = useMemo(() =>
  data.filter(item => item.active),
  [data]
);
```

3. **Loading states**:
```typescript
if (loading) return <Spinner />;
```

## Monitoramento e Logs

### Logs de Aplicação
```typescript
// Desenvolvimento
console.error('Error loading data:', error);

// Produção (futuro)
logger.error('Error loading data', { error, context });
```

### Audit Trail
Tabela `email_logs` registra todas as comunicações:
- Quem enviou
- Para quem
- Quando
- Status

## Escalabilidade

### Horizontal
- Supabase gerencia automaticamente
- Connection pooling
- Auto-scaling

### Vertical
- Índices otimizados
- Queries eficientes
- Cache quando apropriado

## Backup e Recuperação

### Banco de Dados
- Backup automático diário (Supabase)
- Point-in-time recovery
- Replicação geográfica

### Código
- Git como source control
- CI/CD pipeline (futuro)
- Versionamento semântico

## Próximos Passos Arquiteturais

1. **Implementar Edge Functions** para:
   - Envio de emails automatizados
   - Processamento de relatórios pesados
   - Integração com APIs externas

2. **Adicionar Realtime**:
   - Notificações em tempo real
   - Atualizações automáticas de dashboards
   - Chat entre supervisor e consultor

3. **Implementar Cache**:
   - Redis para dados frequentes
   - Service Worker para PWA

4. **Analytics Avançado**:
   - Google Analytics 4
   - Hotjar para UX
   - Sentry para error tracking

5. **Testes**:
   - Unit tests (Vitest)
   - Integration tests (Cypress)
   - E2E tests
