import { useEffect, useState } from 'react';
import { Shield, Save, RefreshCw } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { SystemModule, UserRole } from '../types/database';

interface Permission {
  role: UserRole;
  module_id: string;
  can_access: boolean;
}

export function PermissionsManager() {
  const { theme } = useTheme();
  const [modules, setModules] = useState<SystemModule[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('qualidade');

  const roles: { value: UserRole; label: string }[] = [
    { value: 'consultor', label: 'Consultor' },
    { value: 'avaliador', label: 'Avaliador' },
    { value: 'supervisor', label: 'Supervisor' },
    { value: 'administrador', label: 'Administrador' },
    { value: 'qualidade', label: 'Qualidade' },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [modulesData, permissionsData] = await Promise.all([
        supabase
          .from('system_modules')
          .select('*')
          .eq('is_active', true)
          .order('category')
          .order('display_order'),
        supabase.from('role_permissions').select('*')
      ]);

      if (modulesData.error) throw modulesData.error;
      if (permissionsData.error) throw permissionsData.error;

      setModules(modulesData.data || []);
      setPermissions(permissionsData.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      alert('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const hasPermission = (moduleId: string) => {
    return permissions.some(
      p => p.role === selectedRole && p.module_id === moduleId && p.can_access
    );
  };

  const togglePermission = async (moduleId: string, currentState: boolean) => {
    try {
      if (currentState) {
        await supabase
          .from('role_permissions')
          .delete()
          .eq('role', selectedRole)
          .eq('module_id', moduleId);
      } else {
        await supabase
          .from('role_permissions')
          .insert({
            role: selectedRole,
            module_id: moduleId,
            can_access: true
          });
      }

      await loadData();
    } catch (error) {
      console.error('Error toggling permission:', error);
      alert('Erro ao atualizar permissão');
    }
  };

  const modulesByCategory = {
    navegacao: modules.filter(m => m.category === 'navegacao'),
    sistema: modules.filter(m => m.category === 'sistema')
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
          theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
        }`}></div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl shadow-sm p-6 ${
      theme === 'dark'
        ? 'bg-gray-800 border border-cyan-500/20'
        : 'bg-white border border-gray-200'
    }`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${
            theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-50'
          }`}>
            <Shield className={`w-6 h-6 ${
              theme === 'dark' ? 'text-purple-400' : 'text-purple-600'
            }`} />
          </div>
          <div>
            <h3 className={`text-lg font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Gerenciamento de Permissões</h3>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>Defina quais módulos cada perfil pode acessar</p>
          </div>
        </div>
        <button
          onClick={loadData}
          disabled={saving}
          className={`p-2 rounded-lg transition-colors ${
            theme === 'dark'
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          } disabled:opacity-50`}
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      <div className="mb-6">
        <label className={`block text-sm font-medium mb-2 ${
          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
        }`}>
          Selecione o Perfil
        </label>
        <select
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value as UserRole)}
          className={`w-full px-4 py-2 rounded-lg border focus:ring-2 ${
            theme === 'dark'
              ? 'bg-gray-700 border-gray-600 text-white focus:ring-cyan-500'
              : 'bg-white border-gray-300 focus:ring-blue-500'
          }`}
        >
          {roles.map(role => (
            <option key={role.value} value={role.value}>
              {role.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {['navegacao', 'sistema'].map(category => {
          const categoryModules = modulesByCategory[category as keyof typeof modulesByCategory];
          if (categoryModules.length === 0) return null;

          return (
            <div key={category}>
              <h4 className={`text-sm font-semibold uppercase tracking-wider mb-3 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {category === 'navegacao' ? 'Navegação' : 'Sistema'}
              </h4>
              <div className="space-y-2">
                {categoryModules.map(module => {
                  const hasAccess = hasPermission(module.id);
                  return (
                    <label
                      key={module.id}
                      className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all ${
                        theme === 'dark'
                          ? 'bg-gray-700 hover:bg-gray-650'
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={hasAccess}
                          onChange={() => togglePermission(module.id, hasAccess)}
                          className={`w-5 h-5 rounded focus:ring-2 ${
                            theme === 'dark'
                              ? 'text-cyan-500 border-gray-600 focus:ring-cyan-500 bg-gray-600'
                              : 'text-blue-600 border-gray-300 focus:ring-blue-500'
                          }`}
                        />
                        <div>
                          <p className={`font-medium ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {module.module_name}
                          </p>
                          {module.description && (
                            <p className={`text-sm ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              {module.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded ${
                        hasAccess
                          ? theme === 'dark'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-green-50 text-green-700'
                          : theme === 'dark'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-red-50 text-red-700'
                      }`}>
                        {hasAccess ? 'Permitido' : 'Bloqueado'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
