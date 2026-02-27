import { useState } from 'react';
import { useCollaborators, useCollaboratorNames, useCollaboratorOptions } from '../hooks/useCollaborators';

export function Example1_BasicList() {
  const { collaborators, loading } = useCollaborators();

  if (loading) return <div>Carregando colaboradores...</div>;

  return (
    <ul>
      {collaborators.map(c => (
        <li key={c.id}>
          {c.full_name} - {c.role} - {c.is_active ? 'Ativo' : 'Inativo'}
        </li>
      ))}
    </ul>
  );
}

export function Example2_FilteredByProduct() {
  const { collaborators, loading } = useCollaborators({
    filterByProduct: 'GRADUACAO',
    filterActive: true
  });

  if (loading) return <div>Carregando...</div>;

  return (
    <div>
      <h3>Colaboradores da Graduação</h3>
      <ul>
        {collaborators.map(c => (
          <li key={c.id}>
            {c.full_name} - {c.job_title}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Example3_SimpleSelect() {
  const { options, loading } = useCollaboratorOptions();

  return (
    <select disabled={loading}>
      <option value="">Selecione um colaborador</option>
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export function Example4_JustNames() {
  const { names } = useCollaboratorNames();

  return (
    <datalist id="collaborator-names">
      {names.map((name, idx) => (
        <option key={idx} value={name} />
      ))}
    </datalist>
  );
}

export function Example5_WithHelpers() {
  const {
    collaborators,
    getCollaboratorsByProduct,
    getCollaboratorsBySupervisor,
    getActiveCollaborators
  } = useCollaborators();

  const graduacao = getCollaboratorsByProduct('GRADUACAO');
  const ativos = getActiveCollaborators();

  return (
    <div>
      <div>Total: {collaborators.length}</div>
      <div>Graduação: {graduacao.length}</div>
      <div>Ativos: {ativos.length}</div>
    </div>
  );
}

export function Example6_RealTimeSync() {
  const { collaborators, refetch, loading } = useCollaborators();

  return (
    <div>
      <button onClick={refetch} disabled={loading}>
        {loading ? 'Atualizando...' : 'Atualizar Lista'}
      </button>
      <p>Total de colaboradores: {collaborators.length}</p>
    </div>
  );
}

export function Example7_FilterBySupervisor({ supervisorId }: { supervisorId: string }) {
  const { collaborators } = useCollaborators({
    filterBySupervisor: supervisorId
  });

  return (
    <div>
      <h3>Minha Equipe</h3>
      <ul>
        {collaborators.map(c => (
          <li key={c.id}>
            {c.full_name} - {c.job_title}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Example8_WithError() {
  const { collaborators, loading, error } = useCollaborators();

  if (loading) return <div>Carregando...</div>;
  if (error) return <div>Erro: {error.message}</div>;

  return (
    <div>
      {collaborators.map(c => (
        <div key={c.id}>{c.full_name}</div>
      ))}
    </div>
  );
}

export function Example9_ConditionalLoad() {
  const [shouldLoad, setShouldLoad] = useState(false);
  const { collaborators, loading } = useCollaborators({
    autoLoad: shouldLoad
  });

  return (
    <div>
      <button onClick={() => setShouldLoad(true)}>
        Carregar Colaboradores
      </button>
      {loading && <div>Carregando...</div>}
      {collaborators.length > 0 && (
        <ul>
          {collaborators.map(c => (
            <li key={c.id}>{c.full_name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Example10_TeamStats() {
  const { collaborators } = useCollaborators();

  const stats = {
    total: collaborators.length,
    ativos: collaborators.filter(c => c.is_active).length,
    graduacao: collaborators.filter(c => c.product === 'GRADUACAO').length,
    posGraduacao: collaborators.filter(c => c.product === 'POS_GRADUACAO').length,
    k12: collaborators.filter(c => c.product === 'K12').length,
    avgScore: collaborators.reduce((acc, c) => acc + (c.current_quality_score || 0), 0) / collaborators.length
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <div className="text-sm text-gray-500">Total</div>
        <div className="text-2xl font-bold">{stats.total}</div>
      </div>
      <div>
        <div className="text-sm text-gray-500">Ativos</div>
        <div className="text-2xl font-bold">{stats.ativos}</div>
      </div>
      <div>
        <div className="text-sm text-gray-500">Graduação</div>
        <div className="text-2xl font-bold">{stats.graduacao}</div>
      </div>
      <div>
        <div className="text-sm text-gray-500">Pós-Graduação</div>
        <div className="text-2xl font-bold">{stats.posGraduacao}</div>
      </div>
      <div>
        <div className="text-sm text-gray-500">K12</div>
        <div className="text-2xl font-bold">{stats.k12}</div>
      </div>
      <div>
        <div className="text-sm text-gray-500">Score Médio</div>
        <div className="text-2xl font-bold">{stats.avgScore.toFixed(1)}</div>
      </div>
    </div>
  );
}
