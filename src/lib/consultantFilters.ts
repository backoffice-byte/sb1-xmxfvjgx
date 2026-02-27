import { supabase } from './supabase';

interface Profile {
  id: string;
  role: string;
}

export async function getConsultantQuery(userProfile: Profile | null) {
  const query = supabase
    .from('consultants')
    .select('*, profile:profile_id(full_name, email, role)');

  if (!userProfile) {
    return query;
  }

  if (userProfile.role === 'supervisor') {
    return query.eq('supervisor_id', userProfile.id);
  }

  if (userProfile.role === 'consultor') {
    return query.eq('profile_id', userProfile.id);
  }

  return query;
}

export async function getConsultantsList(userProfile: Profile | null) {
  const query = await getConsultantQuery(userProfile);
  const { data, error } = await query.eq('status', 'ativo').order('profile_id');

  if (error) {
    console.error('Error fetching consultants:', error);
    return [];
  }

  return data || [];
}

export function canViewAllConsultants(userProfile: Profile | null): boolean {
  if (!userProfile) return false;
  return ['admin', 'qualidade'].includes(userProfile.role);
}

export function getSupervisorConsultantIds(consultants: any[], supervisorId: string): string[] {
  return consultants
    .filter(c => c.supervisor_id === supervisorId)
    .map(c => c.id);
}
