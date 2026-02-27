import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ModuleWithPermission } from '../types/database';

export function usePermissions() {
  const { profile } = useAuth();
  const [allowedModules, setAllowedModules] = useState<ModuleWithPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!profile) {
      setLoading(false);
      return;
    }

    loadPermissions();
  }, [profile]);

  const loadPermissions = async () => {
    if (!profile) return;

    try {
      setLoading(true);
      setError(null);

      const { data: permissionsData, error: permissionsError } = await supabase
        .from('role_permissions')
        .select(`
          can_access,
          module_id,
          system_modules (
            id,
            module_key,
            module_name,
            module_path,
            module_icon,
            category,
            display_order,
            is_active,
            description,
            parent_module_id,
            created_at,
            updated_at
          )
        `)
        .eq('role', profile.role)
        .eq('can_access', true);

      if (permissionsError) throw permissionsError;

      const flatModules: ModuleWithPermission[] = (permissionsData || [])
        .filter((p: any) => p.system_modules && p.system_modules.is_active)
        .map((p: any) => ({
          ...p.system_modules,
          can_access: p.can_access
        }))
        .sort((a: ModuleWithPermission, b: ModuleWithPermission) =>
          a.display_order - b.display_order
        );

      // Organizar módulos em hierarquia
      const moduleMap = new Map<string, ModuleWithPermission>();
      const rootModules: ModuleWithPermission[] = [];

      // Primeiro, criar o mapa de módulos
      flatModules.forEach(module => {
        moduleMap.set(module.id, { ...module, children: [] });
      });

      // Depois, organizar a hierarquia
      flatModules.forEach(module => {
        const moduleWithChildren = moduleMap.get(module.id);
        if (!moduleWithChildren) return;

        if (module.parent_module_id) {
          const parent = moduleMap.get(module.parent_module_id);
          if (parent) {
            parent.children = parent.children || [];
            parent.children.push(moduleWithChildren);
          }
        } else {
          rootModules.push(moduleWithChildren);
        }
      });

      setAllowedModules(rootModules);
    } catch (err) {
      console.error('Error loading permissions:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const canAccessModule = (moduleKey: string): boolean => {
    return allowedModules.some(m => m.module_key === moduleKey);
  };

  const canAccessPath = (path: string): boolean => {
    if (path === '/') path = '/';
    return allowedModules.some(m => m.module_path === path);
  };

  const getModulesByCategory = (category: 'navegacao' | 'sistema') => {
    return allowedModules.filter(m => m.category === category);
  };

  return {
    allowedModules,
    loading,
    error,
    canAccessModule,
    canAccessPath,
    getModulesByCategory,
    reload: loadPermissions
  };
}
