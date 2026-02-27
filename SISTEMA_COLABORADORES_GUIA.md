# 📚 Guia do Sistema Centralizado de Colaboradores

## 🎯 Objetivo

Garantir que **TODOS os módulos** do sistema usem uma **fonte única, centralizada e integrada** de colaboradores, eliminando duplicações, inconsistências e problemas de visibilidade.

---

## ✅ Como Usar Corretamente

### **Frontend (React/TypeScript)**

#### ✅ **USE SEMPRE o Hook `useCollaborators`**

```typescript
import { useCollaborators } from '../hooks/useCollaborators';

function MeuComponente() {
  const {
    collaborators,    // Lista completa de colaboradores
    loading,          // Estado de carregamento
    error,            // Erros se houver
    refetch           // Recarregar dados manualmente
  } = useCollaborators({
    filterActive: true,           // Apenas ativos
    filterByProduct: 'Graduação', // Filtrar por produto
    filterByDepartment: 'Vendas', // Filtrar por departamento
    filterBySupervisor: userId,   // Filtrar por supervisor
    includeInactive: false        // Incluir inativos
  });

  // Use collaborators normalmente
  return (
    <select>
      {collaborators.map(c => (
        <option key={c.id} value={c.id}>
          {c.full_name}
        </option>
      ))}
    </select>
  );
}
```

#### ✅ **Hooks Auxiliares Disponíveis**

```typescript
// Obter apenas nomes
const { names, loading } = useCollaboratorNames();

// Obter options para select
const { options, loading } = useCollaboratorOptions();
// Retorna: [{ value: 'id', label: 'Nome' }]
```

#### ❌ **NÃO FAÇA ISSO (Consultas Diretas)**

```typescript
// ❌ ERRADO - Consulta direta
const { data } = await supabase
  .from('consultants')
  .select('*');

// ❌ ERRADO - Consulta direta
const { data } = await supabase
  .from('profiles')
  .select('*');
```

---

### **Backend (Supabase / SQL)**

#### ✅ **USE SEMPRE a Função `get_visible_collaborators()`**

```sql
-- ✅ CORRETO - Usa função centralizada
SELECT * FROM get_visible_collaborators();

-- ✅ CORRETO - Com filtro adicional
SELECT * FROM get_visible_collaborators()
WHERE product = 'Graduação';

-- ✅ CORRETO - Contar colaboradores
SELECT COUNT(*) FROM get_visible_collaborators();
```

#### ✅ **OU USE a View `v_collaborators`**

```sql
-- ✅ CORRETO - Para consultas mais complexas
SELECT
  full_name,
  product,
  supervisor_name,
  is_active
FROM v_collaborators
WHERE department = 'Vendas'
ORDER BY full_name;
```

#### ❌ **NÃO FAÇA ISSO**

```sql
-- ❌ ERRADO - Consulta direta
SELECT * FROM profiles;

-- ❌ ERRADO - Consulta direta
SELECT * FROM consultants;

-- ❌ ERRADO - Join manual
SELECT p.*, c.*
FROM profiles p
LEFT JOIN consultants c ON c.profile_id = p.id;
```

---

## 🔐 Regras de Permissão (Automáticas)

O sistema **automaticamente** respeita as permissões:

| Perfil | Visibilidade |
|--------|-------------|
| **Admin / Administrador** | 👁️ Vê **TODOS** os colaboradores |
| **Qualidade / Avaliador** | 👁️ Vê **TODOS** os colaboradores |
| **Supervisor** | 👁️ Vê apenas **sua equipe** + ele mesmo |
| **Consultor** | 👁️ Vê apenas **ele mesmo** |

**Não é necessário** adicionar filtros manuais de permissão - o sistema faz isso automaticamente!

---

## 🔄 Sincronização em Tempo Real

### **Notificações Automáticas**

O sistema usa **PostgreSQL NOTIFY/LISTEN** para propagar mudanças em tempo real:

- ✅ Quando um colaborador é **criado** → Todas as telas atualizam
- ✅ Quando um colaborador é **editado** → Todas as telas atualizam
- ✅ Quando um colaborador é **desativado** → Todas as telas atualizam

### **Como Funciona no Frontend**

O hook `useCollaborators` já está configurado para:

```typescript
// Listener automático de mudanças
useEffect(() => {
  const channel = supabase
    .channel('collaborators-changes')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'profiles'
    }, () => {
      loadCollaborators(); // Recarrega automaticamente
    })
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'consultants'
    }, () => {
      loadCollaborators(); // Recarrega automaticamente
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);
```

**Você não precisa fazer nada!** O hook já gerencia tudo.

---

## 🏗️ Estrutura de Dados

### **Interface `Collaborator`**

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
  total_enrollments: number | null;
  conversion_rate: number | null;
  product: string | null;
  department: string | null;
  job_title: string | null;
  individual_goal: number | null;
  bitrix_id: string | null;

  // Dados Relacionados
  supervisor_name: string | null;

  // Status Computado
  is_active: boolean; // true se profile e consultant estão ativos
}
```

---

## 🚀 Benefícios do Sistema Centralizado

### ✅ **Consistência Total**
- Todos os módulos veem os mesmos dados
- Não há divergências entre abas
- Uma única fonte de verdade

### ✅ **Sincronização Automática**
- Alterações refletem em tempo real
- Sem necessidade de refresh manual
- Cache invalidado automaticamente

### ✅ **Segurança Integrada**
- Permissões aplicadas automaticamente
- RLS (Row Level Security) em todas as queries
- Impossível ver dados não autorizados

### ✅ **Performance Otimizada**
- Índices otimizados para consultas frequentes
- View materializada com JOIN pré-computado
- Queries mais rápidas e eficientes

### ✅ **Manutenção Simplificada**
- Um único ponto para alterações
- Menos código duplicado
- Bugs corrigidos em um lugar afetam todos

---

## 📋 Checklist de Implementação

Ao criar ou atualizar uma feature que usa colaboradores:

- [ ] Estou usando `useCollaborators` no frontend?
- [ ] Estou usando `get_visible_collaborators()` ou `v_collaborators` no SQL?
- [ ] **NÃO** estou consultando `profiles` ou `consultants` diretamente?
- [ ] O componente reage automaticamente a mudanças (via realtime)?
- [ ] Estou respeitando as permissões do usuário?
- [ ] Testei com diferentes perfis (Admin, Supervisor, Consultor)?

---

## 🆘 Solução de Problemas

### **Colaborador não aparece na lista**

1. ✅ Verifique se o `profile.status` está como `'ativo'` ou `'afastado'`
2. ✅ Verifique se o `consultant.status` está como `'ativo'`
3. ✅ Verifique se há relação `consultant.profile_id = profile.id`
4. ✅ Verifique permissões: supervisor só vê sua equipe

### **Dados desatualizados**

1. ✅ Verifique se está usando `useCollaborators` com `autoLoad: true`
2. ✅ Use `refetch()` para forçar atualização
3. ✅ Verifique console do navegador para erros
4. ✅ Verifique se os triggers de notificação estão ativos

### **Erro de permissão**

1. ✅ Verifique se o usuário está autenticado
2. ✅ Verifique o `role` do usuário no JWT
3. ✅ Use RPC `get_visible_collaborators()` ao invés de SELECT direto
4. ✅ Verifique políticas RLS das tabelas

---

## 📞 Suporte

Para dúvidas ou problemas:

1. Consulte este guia primeiro
2. Verifique os comentários no código
3. Analise os logs do console/Supabase
4. Revise as migrations em `supabase/migrations/`

---

**Última atualização:** 2026-01-07
**Versão do sistema:** 2.0 - Sistema Centralizado
