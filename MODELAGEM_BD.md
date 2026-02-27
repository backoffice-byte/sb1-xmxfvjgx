# Modelagem do Banco de Dados

## Diagrama ER Simplificado

```
┌─────────────────┐
│   auth.users    │ (Supabase Auth)
└────────┬────────┘
         │
         │ 1:1
         ▼
┌─────────────────┐        ┌──────────────────┐
│    profiles     │◄───┐   │  email_logs      │
│  ─────────────  │    │   │  ──────────────  │
│  id (PK)        │    │   │  id (PK)         │
│  email          │    │   │  recipient_id FK │
│  full_name      │    │   │  email_type      │
│  role           │    │   │  subject         │
│  status         │    └───│  sent_at         │
│  avatar_url     │        └──────────────────┘
│  phone          │
└────────┬────────┘
         │
         │ 1:1
         ▼
┌─────────────────┐        ┌──────────────────┐
│   consultants   │        │ notification_    │
│  ─────────────  │        │ settings         │
│  id (PK)        │        │  ──────────────  │
│  profile_id FK  │        │  id (PK)         │
│  supervisor_id  │        │  profile_id FK   │
│  team_name      │        │  notification_   │
│  hire_date      │        │    _type         │
│  current_       │        │  email_enabled   │
│    quality_score│        └──────────────────┘
│  total_         │
│    enrollments  │
│  conversion_rate│
└────────┬────────┘
         │
         │ 1:N
    ┌────┴──────────────────────┬──────────────────┬────────────────┐
    ▼                           ▼                  ▼                ▼
┌──────────┐           ┌─────────────┐   ┌──────────────┐  ┌──────────────┐
│ quality_ │           │ mentoring_  │   │ training_    │  │ goals        │
│ audits   │           │ sessions    │   │ participa-   │  │  ──────────  │
│──────────│           │─────────────│   │ tions        │  │  id (PK)     │
│ id (PK)  │           │ id (PK)     │   │──────────────│  │  consultant_ │
│consultant│           │ consultant_ │   │ id (PK)      │  │    _id FK    │
│  _id FK  │           │   _id FK    │   │ training_    │  │  team_name   │
│ auditor_ │           │ mentor_id FK│   │   _id FK     │  │  type        │
│  id FK   │           │ session_date│   │ consultant_  │  │  period      │
│ audit_   │           │ type        │   │   _id FK     │  │  metric_name │
│  date    │           │ title       │   │ attended     │  │  target_value│
│ score    │           │ status      │   │ survey_      │  │  start_date  │
│ status   │           │ quality_    │   │   completed  │  │  end_date    │
└─────┬────┘           │   score_    │   │ quality_     │  └──────┬───────┘
      │                │   before/   │   │   score_     │         │
      │ 1:N            │   after     │   │   before/    │         │ 1:N
      ▼                └──────┬──────┘   │   after      │         ▼
┌──────────┐                 │          └──────────────┘  ┌──────────────┐
│ quality_ │                 │ 1:1                        │ goal_        │
│ feedbacks│                 ▼                            │ progress     │
│──────────│           ┌─────────────┐                    │──────────────│
│ id (PK)  │           │ corrective_ │                    │ id (PK)      │
│ audit_   │           │ actions     │                    │ goal_id FK   │
│  id FK   │           │─────────────│                    │ progress_date│
│ category │           │ id (PK)     │                    │ current_value│
│ title    │           │ consultant_ │                    │ percentage_  │
│ descrip- │           │   _id FK    │                    │   achieved   │
│  tion    │           │ mentoring_  │                    └──────────────┘
│ is_      │           │   session_  │
│  positive│           │   _id FK    │
│ priority │           │ title       │
│ requires_│           │ action_plan │
│  action  │           │ status      │
└─────┬────┘           │ priority    │
      │                │ due_date    │
      │ 1:N            └──────┬──────┘
      ▼                       │
┌──────────┐                  │ 1:N
│ feedback_│                  ▼
│ actions  │           ┌─────────────┐
│──────────│           │ action_     │
│ id (PK)  │           │ follow_ups  │
│ feedback_│           │─────────────│
│  _id FK  │           │ id (PK)     │
│supervisor│           │ action_id FK│
│  _id FK  │           │ follow_up_  │
│ action_  │           │   date      │
│  plan    │           │ notes       │
│ status   │           │ progress_%  │
│ due_date │           │ created_    │
└──────────┘           │   by FK     │
                       └─────────────┘

┌──────────────────┐         ┌──────────────────┐
│ performance_     │         │ commercial_      │
│ metrics          │         │ metrics          │
│  ──────────────  │         │  ──────────────  │
│  id (PK)         │         │  id (PK)         │
│  consultant_     │         │  consultant_     │
│    _id FK        │         │    _id FK        │
│  metric_date     │         │  metric_date     │
│  calls_made      │         │  leads_received  │
│  calls_answered  │         │  leads_contacted │
│  enrollments     │         │  proposals_sent  │
│  conversion_rate │         │  enrollments_    │
│  average_ticket  │         │    _completed    │
│  revenue_        │         │  avg_time_to_    │
│    generated     │         │    enrollment    │
│  quality_score   │         │  conversion_by_  │
└──────────────────┘         │    product       │
                             └──────────────────┘

┌──────────────────┐         ┌──────────────────┐
│ recognitions     │         │ trainings        │
│  ──────────────  │         │  ──────────────  │
│  id (PK)         │         │  id (PK)         │
│  consultant_     │         │  title           │
│    _id FK        │         │  description     │
│  type            │         │  category        │
│  title           │         │  instructor_name │
│  description     │         │  duration_hours  │
│  metric_value    │         │  training_date   │
│  recognition_    │         │  survey_link     │
│    date          │         │  is_mandatory    │
│  created_by FK   │         │  created_by FK   │
│  is_public       │         └──────────────────┘
└──────────────────┘
```

## Relacionamentos Principais

### 1. Usuários e Consultores
```
auth.users (1) ──── (1) profiles (1) ──── (1) consultants
```
- Cada usuário do Supabase Auth tem um perfil
- Cada perfil pode ter um registro de consultor (se role = 'consultor')

### 2. Supervisão
```
profiles (supervisor) (1) ──── (N) consultants (team)
```
- Um supervisor gerencia vários consultores
- Cada consultor tem um supervisor

### 3. Qualidade
```
consultants (1) ──── (N) quality_audits
quality_audits (1) ──── (N) quality_feedbacks
quality_feedbacks (1) ──── (N) feedback_actions
```
- Consultor recebe várias auditorias
- Cada auditoria gera múltiplos feedbacks
- Cada feedback pode ter múltiplas ações

### 4. Desenvolvimento
```
consultants (1) ──── (N) mentoring_sessions
mentoring_sessions (1) ──── (1) corrective_actions (opcional)
corrective_actions (1) ──── (N) action_follow_ups
```
- Consultor participa de várias mentorias
- Mentoria pode gerar ação corretiva
- Ação corretiva tem vários follow-ups

### 5. Treinamento
```
trainings (N) ──── (N) consultants
(através de training_participations)
```
- Relação muitos-para-muitos
- Training_participations armazena presença e resultado

### 6. Metas
```
consultants (1) ──── (N) goals
goals (1) ──── (N) goal_progress
```
- Consultor tem várias metas
- Cada meta tem histórico de progresso

## Enums e Tipos

### user_role
```sql
'consultor' | 'avaliador' | 'supervisor' | 'administrador'
```

### user_status
```sql
'ativo' | 'inativo' | 'afastado' | 'desligado'
```

### audit_status
```sql
'pendente' | 'em_analise' | 'concluido'
```

### feedback_category
```sql
'tecnica' | 'comportamental' | 'processo' | 'comunicacao' | 'produto' | 'outro'
```

### action_status
```sql
'pendente' | 'em_progresso' | 'concluida' | 'cancelada'
```

### mentoring_type
```sql
'individual' | 'grupo' | 'acompanhamento' | 'corretiva' | 'desenvolvimento'
```

### training_category
```sql
'produto' | 'tecnica_vendas' | 'atendimento' | 'sistema' | 'compliance' | 'desenvolvimento_pessoal'
```

### goal_type
```sql
'individual' | 'equipe' | 'empresa'
```

### goal_period
```sql
'diario' | 'semanal' | 'mensal' | 'trimestral' | 'anual'
```

### recognition_type
```sql
'top_performer' | 'qualidade_excelente' | 'evolucao_rapida' | 'meta_superada' |
'melhor_conversao' | 'destaque_dia' | 'destaque_semana' | 'destaque_mes'
```

## Índices Criados

```sql
-- Performance
idx_consultants_supervisor ON consultants(supervisor_id)
idx_consultants_team ON consultants(team_name)

-- Qualidade
idx_quality_audits_consultant ON quality_audits(consultant_id)
idx_quality_audits_date ON quality_audits(audit_date DESC)

-- Mentoria
idx_mentoring_consultant ON mentoring_sessions(consultant_id)
idx_mentoring_date ON mentoring_sessions(session_date DESC)

-- Metas
idx_goals_consultant ON goals(consultant_id)
idx_goals_period ON goals(start_date, end_date)

-- Métricas
idx_performance_consultant_date ON performance_metrics(consultant_id, metric_date DESC)
```

## Constraints e Validações

### Check Constraints

1. **quality_audits.score**: `score >= 0 AND score <= 10`
2. **quality_feedbacks.priority**: `priority >= 1 AND priority <= 5`
3. **corrective_actions.priority**: `priority >= 1 AND priority <= 5`
4. **corrective_actions.adherence_score**: `adherence_score >= 0 AND adherence_score <= 100`
5. **training_participations.attendance_percentage**: `attendance_percentage >= 0 AND attendance_percentage <= 100`
6. **action_follow_ups.progress_percentage**: `progress_percentage >= 0 AND progress_percentage <= 100`

### Unique Constraints

1. **profiles.email**: Único
2. **consultants.profile_id**: Único
3. **performance_metrics(consultant_id, metric_date)**: Único
4. **commercial_metrics(consultant_id, metric_date)**: Único
5. **goal_progress(goal_id, progress_date)**: Único
6. **training_participations(training_id, consultant_id)**: Único
7. **notification_settings(profile_id, notification_type)**: Único

### Foreign Keys com Cascata

1. **profiles.id → auth.users.id**: ON DELETE CASCADE
2. **consultants.profile_id → profiles.id**: ON DELETE CASCADE
3. **quality_audits.consultant_id → consultants.id**: ON DELETE CASCADE
4. **quality_feedbacks.audit_id → quality_audits.id**: ON DELETE CASCADE
5. **feedback_actions.feedback_id → quality_feedbacks.id**: ON DELETE CASCADE

## Triggers

### update_updated_at_column()
Atualiza automaticamente o campo `updated_at` nas tabelas:
- profiles
- consultants
- quality_audits
- feedback_actions
- mentoring_sessions
- corrective_actions
- trainings
- training_participations
- goals
- notification_settings

## Estimativa de Volumetria

### Cenário: 100 consultores ativos

| Tabela | Registros/mês | Registros/ano | Crescimento |
|--------|---------------|---------------|-------------|
| profiles | 5 | 60 | Linear |
| consultants | 5 | 60 | Linear |
| quality_audits | 200 | 2,400 | Linear |
| quality_feedbacks | 600 | 7,200 | Linear |
| feedback_actions | 300 | 3,600 | Linear |
| mentoring_sessions | 150 | 1,800 | Linear |
| corrective_actions | 100 | 1,200 | Linear |
| trainings | 4 | 48 | Linear |
| training_participations | 400 | 4,800 | Linear |
| goals | 100 | 1,200 | Constante |
| goal_progress | 3,000 | 36,000 | Linear |
| performance_metrics | 2,200 | 26,400 | Linear |
| recognitions | 20 | 240 | Linear |

**Total estimado ano 1**: ~85,000 registros
**Total estimado ano 3**: ~250,000 registros

## Estratégias de Otimização

### Particionamento (Futuro)
Para tabelas com alto volume (performance_metrics, goal_progress):
```sql
-- Exemplo de particionamento por mês
CREATE TABLE performance_metrics_y2024m01
PARTITION OF performance_metrics
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### Arquivamento (Futuro)
Dados com mais de 2 anos podem ser arquivados:
- Mover para tabela histórica
- Manter em storage mais barato
- Disponível para consulta sob demanda

### Agregações Materializadas (Futuro)
```sql
CREATE MATERIALIZED VIEW mv_consultant_monthly_stats AS
SELECT
  consultant_id,
  DATE_TRUNC('month', metric_date) as month,
  AVG(quality_score) as avg_quality,
  SUM(enrollments) as total_enrollments,
  AVG(conversion_rate) as avg_conversion
FROM performance_metrics
GROUP BY consultant_id, DATE_TRUNC('month', metric_date);

-- Refresh diário
REFRESH MATERIALIZED VIEW mv_consultant_monthly_stats;
```

## Backup e Recuperação

### Estratégia de Backup
1. **Backup completo**: Diário (Supabase automático)
2. **Point-in-time recovery**: Últimos 7 dias
3. **Snapshot semanal**: Retenção 90 dias
4. **Backup mensal**: Retenção 1 ano

### Dados Críticos
- profiles
- consultants
- quality_audits
- mentoring_sessions
- goals

### Dados Recuperáveis
- performance_metrics (podem ser recalculados)
- email_logs (histórico)
- recognitions (podem ser recriados)
