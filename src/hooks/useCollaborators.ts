import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface Collaborator {
  id: string;
  email: string;
  full_name: string;
  role: string;
  profile_status: string;
  avatar_url: string | null;
  phone: string | null;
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
  supervisor_name: string | null;
  is_active: boolean;
}

interface UseCollaboratorsOptions {
  autoLoad?: boolean;
  filterActive?: boolean;
  filterByProduct?: string | null;
  filterByDepartment?: string | null;
  filterBySupervisor?: string | null;
  includeInactive?: boolean;
}

interface UseCollaboratorsReturn {
  collaborators: Collaborator[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  getCollaboratorById: (id: string) => Collaborator | undefined;
  getCollaboratorsByProduct: (product: string) => Collaborator[];
  getCollaboratorsByDepartment: (department: string) => Collaborator[];
  getCollaboratorsBySupervisor: (supervisorId: string) => Collaborator[];
  getActiveCollaborators: () => Collaborator[];
}

export function useCollaborators(options: UseCollaboratorsOptions = {}): UseCollaboratorsReturn {
  const {
    autoLoad = true,
    filterActive = true,
    filterByProduct = null,
    filterByDepartment = null,
    filterBySupervisor = null,
    includeInactive = false
  } = options;

  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadCollaborators = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .rpc('get_visible_collaborators');

      if (fetchError) {
        console.error('Erro ao carregar colaboradores:', fetchError);
        throw fetchError;
      }

      let filteredData = data || [];

      if (filterActive && !includeInactive) {
        filteredData = filteredData.filter((c: Collaborator) => c.is_active);
      }

      if (filterByProduct && filterByProduct !== 'all') {
        filteredData = filteredData.filter((c: Collaborator) => c.product === filterByProduct);
      }

      if (filterByDepartment) {
        filteredData = filteredData.filter((c: Collaborator) => c.department === filterByDepartment);
      }

      if (filterBySupervisor) {
        filteredData = filteredData.filter((c: Collaborator) => c.supervisor_id === filterBySupervisor);
      }

      setCollaborators(filteredData);
    } catch (err) {
      console.error('Erro ao buscar colaboradores:', err);
      setError(err instanceof Error ? err : new Error('Erro desconhecido'));
    } finally {
      setLoading(false);
    }
  }, [filterActive, filterByProduct, filterByDepartment, filterBySupervisor, includeInactive]);

  useEffect(() => {
    if (autoLoad) {
      loadCollaborators();
    }
  }, [autoLoad, loadCollaborators]);

  useEffect(() => {
    const channel = supabase
      .channel('collaborators-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'profiles'
      }, () => {
        loadCollaborators();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'consultants'
      }, () => {
        loadCollaborators();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadCollaborators]);

  const getCollaboratorById = useCallback((id: string) => {
    return collaborators.find(c => c.id === id);
  }, [collaborators]);

  const getCollaboratorsByProduct = useCallback((product: string) => {
    return collaborators.filter(c => c.product === product);
  }, [collaborators]);

  const getCollaboratorsByDepartment = useCallback((department: string) => {
    return collaborators.filter(c => c.department === department);
  }, [collaborators]);

  const getCollaboratorsBySupervisor = useCallback((supervisorId: string) => {
    return collaborators.filter(c => c.supervisor_id === supervisorId);
  }, [collaborators]);

  const getActiveCollaborators = useCallback(() => {
    return collaborators.filter(c => c.is_active);
  }, [collaborators]);

  return {
    collaborators,
    loading,
    error,
    refetch: loadCollaborators,
    getCollaboratorById,
    getCollaboratorsByProduct,
    getCollaboratorsByDepartment,
    getCollaboratorsBySupervisor,
    getActiveCollaborators
  };
}

export function useCollaboratorNames(): { names: string[]; loading: boolean } {
  const { collaborators, loading } = useCollaborators({ filterActive: true });

  const names = collaborators
    .map(c => c.full_name)
    .filter(Boolean)
    .sort();

  return { names, loading };
}

export function useCollaboratorOptions(): {
  options: Array<{ value: string; label: string }>;
  loading: boolean;
} {
  const { collaborators, loading } = useCollaborators({ filterActive: true });

  const options = collaborators.map(c => ({
    value: c.id,
    label: c.full_name
  })).sort((a, b) => a.label.localeCompare(b.label));

  return { options, loading };
}
