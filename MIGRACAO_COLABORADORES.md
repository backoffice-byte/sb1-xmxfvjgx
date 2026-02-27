# Guia de Migração - Sistema Centralizado de Colaboradores

## 📋 Visão Geral

Foi implementado um **sistema centralizado de colaboradores** que garante:
- ✅ Fonte única de dados (view `v_collaborators`)
- ✅ Sincronização em tempo real
- ✅ Visibilidade baseada em permissões
- ✅ Cache otimizado
- ✅ Consistência entre todos os módulos

## 🎯 Objetivo

Substituir consultas diretas às tabelas `profiles` e `consultants` pelo hook `useCollaborators`, garantindo que todos os usuários vejam os mesmos colaboradores de forma consistente.

## 🔧 Como Usar o Hook

### Importação

```typescript
import { useCollaborators } from '../hooks/useCollaborators';
```

### Uso Básico

```typescript
function MeuComponente() {
  const { collaborators, loading, error, refetch } = useCollaborators();

  if (loading) return <div>Carregando...</div>;
  if (error) return <div>Erro: {error.message}</div>;

  return (
    <div>
      {collaborators.map(collab => (
        <div key={collab.id}>{collab.full_name}</div>
      ))}
    </div>
  );
}
```

### Uso com Filtros

```typescript
// Filtrar apenas ativos
const { collaborators } = useCollaborators({
  filterActive: true
});

// Filtrar por produto
const { collaborators } = useCollaborators({
  filterByProduct: 'GRADUACAO'
});

// Filtrar por departamento
const { collaborators } = useCollaborators({
  filterByDepartment: 'COMERCIAL'
});

// Filtrar por supervisor
const { collaborators } = useCollaborators({
  filterBySupervisor: supervisorId
});

// Incluir inativos
const { collaborators } = useCollaborators({
  includeInactive: true
});
```

### Funções Auxiliares

```typescript
const {
  getCollaboratorById,
  getCollaboratorsByProduct,
  getCollaboratorsByDepartment,
  getCollaboratorsBySupervisor,
  getActiveCollaborators
} = useCollaborators();

// Buscar por ID
const collaborator = getCollaboratorById('uuid-here');

// Buscar por produto
const graduacao = getCollaboratorsByProduct('GRADUACAO');

// Buscar por departamento
const comercial = getCollaboratorsByDepartment('COMERCIAL');

// Buscar por supervisor
const minhaEquipe = getCollaboratorsBySupervisor(meuId);

// Apenas ativos
const ativos = getActiveCollaborators();
```

### Hooks Simplificados

```typescript
// Para dropdowns de nomes
import { useCollaboratorNames } from '../hooks/useCollaborators';

const { names, loading } = useCollaboratorNames();
```

```typescript
// Para selects com value/label
import { useCollaboratorOptions } from '../hooks/useCollaborators';

const { options, loading } = useCollaboratorOptions();

// Usar em um select
<select>
  {options.map(opt => (
    <option key={opt.value} value={opt.value}>
      {opt.label}
    </option>
  ))}
</select>
```

## 🔄 Padrões de Migração

### ANTES ❌

```typescript
// Consulta direta - NÃO FAZER MAIS
const loadConsultants = async () => {
  const { data } = await supabase
    .from('consultants')
    .select(`
      *,
      profiles (*)
    `);
  setConsultants(data);
};

useEffect(() => {
  loadConsultants();
}, []);
```

### DEPOIS ✅

```typescript
// Usar o hook centralizado
const { collaborators, loading } = useCollaborators();

// Dados já vêm automaticamente com:
// - profiles + consultants unidos
// - supervisor_name já resolvido
// - filtros de permissão aplicados
// - sincronização em tempo real
```

## 📊 Estrutura de Dados

O hook retorna objetos `Collaborator` com esta estrutura:

```typescript
interface Collaborator {
  // Dados do Profile
  id: string;
  email: string;
  full_name: string;
  role: string;
  profile_status: string;
  avatar_url: string | null;
  phone: string | null;

  // Dados do Consultant
  consultant_id: string | null;
  supervisor_id: string | null;
  team_name: string | null;
  hire_date: string | null;
  termination_date: string | null;
  current_quality_score: number | null;
  last_quality_audit_date: string | null;
  total_enrollments: number | null;
  conversion_rate: number | null;
  average_service_time: number | null;
  product: string | null;
  department: string | null;
  job_title: string | null;
  individual_goal: number | null;
  bitrix_id: string | null;
  consultant_status: string | null;

  // Dados Calculados
  supervisor_name: string | null;
  is_active: boolean;
}
```

## 🔐 Regras de Visibilidade

O sistema aplica automaticamente as seguintes regras:

| Perfil | Visibilidade |
|--------|-------------|
| **Admin/Administrador** | Todos os colaboradores |
| **Qualidade/Avaliador** | Todos os colaboradores |
| **Supervisor** | Apenas sua equipe + ele mesmo |
| **Consultor** | Apenas ele mesmo |

## 🎨 Exemplos de Componentes Atualizados

### Select de Colaboradores

```typescript
function CollaboratorSelect() {
  const { options, loading } = useCollaboratorOptions();

  return (
    <select disabled={loading}>
      <option value="">Selecione...</option>
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
```

### Filtro por Produto

```typescript
function CollaboratorsByProduct({ product }: { product: string }) {
  const { collaborators, loading } = useCollaborators({
    filterByProduct: product
  });

  if (loading) return <Spinner />;

  return (
    <ul>
      {collaborators.map(c => (
        <li key={c.id}>{c.full_name} - {c.job_title}</li>
      ))}
    </ul>
  );
}
```

### Ranking com Refresh

```typescript
function TopPerformers() {
  const { collaborators, loading, refetch } = useCollaborators();

  const top10 = collaborators
    .sort((a, b) => (b.current_quality_score || 0) - (a.current_quality_score || 0))
    .slice(0, 10);

  return (
    <div>
      <button onClick={refetch}>Atualizar</button>
      {top10.map((c, i) => (
        <div key={c.id}>
          {i + 1}. {c.full_name} - {c.current_quality_score}
        </div>
      ))}
    </div>
  );
}
```

## ⚡ Benefícios

1. **Sincronização Automática**: Dados atualizados em tempo real
2. **Performance**: Cache inteligente e índices otimizados
3. **Consistência**: Todos veem a mesma lista
4. **Segurança**: RLS aplicado automaticamente
5. **Manutenção**: Um único ponto de mudança
6. **Tipagem**: TypeScript completo

## 🚀 Próximos Passos

1. Migrar componentes que fazem consultas diretas
2. Remover código duplicado de filtros
3. Testar com diferentes perfis de usuário
4. Verificar performance em produção

## 📝 Checklist de Migração por Componente

- [ ] Dashboard.tsx
- [ ] DashboardQualidade.tsx
- [ ] MonitoringDashboard.tsx
- [ ] EvaluationForm.tsx
- [ ] Feedbacks.tsx
- [ ] Mentorias.tsx
- [ ] Ocorrencias.tsx
- [ ] Producao.tsx
- [ ] Treinamentos.tsx
- [ ] KPI.tsx
- [ ] Outros componentes personalizados

## ❓ Dúvidas Comuns

### Como adicionar novos filtros?
Adicione no hook `useCollaborators` em `src/hooks/useCollaborators.ts`

### Como forçar atualização?
Use a função `refetch()` retornada pelo hook

### Como verificar se está carregando?
Use a propriedade `loading` retornada pelo hook

### Como tratar erros?
Use a propriedade `error` retornada pelo hook

## 🔍 Debug

Para verificar quais colaboradores estão sendo retornados:

```typescript
const { collaborators } = useCollaborators();

useEffect(() => {
  console.log('Colaboradores carregados:', collaborators);
}, [collaborators]);
```

Para testar a função do banco diretamente:

```sql
SELECT * FROM get_visible_collaborators();
```
