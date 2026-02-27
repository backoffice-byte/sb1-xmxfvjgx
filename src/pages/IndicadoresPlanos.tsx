import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import {
  Plus,
  Search,
  FileText,
  Clock,
  User,
  AlertCircle,
  CheckCircle2,
  Play,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ActionPlan {
  id: string;
  title: string;
  description: string;
  status: 'pendente' | 'em_andamento' | 'atrasado' | 'concluido';
  priority: 'alta' | 'media' | 'baixa';
  responsible_id?: string;
  responsible_name?: string;
  area: string;
  metric_id?: string;
  metric_name?: string;
  deadline: string;
  progress: number;
  total_actions: number;
  completed_actions: number;
  created_at: string;
  updated_at: string;
}

const STATUS_TABS = [
  { value: 'all', label: 'Todos' },
  { value: 'pendente', label: 'Pendentes' },
  { value: 'em_andamento', label: 'Em Andamento' },
  { value: 'atrasado', label: 'Atrasados' },
  { value: 'concluido', label: 'Concluídos' }
];

export function IndicadoresPlanos() {
  const { theme } = useTheme();
  const [actionPlans, setActionPlans] = useState<ActionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadActionPlans();
  }, []);

  const loadActionPlans = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('action_plans')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActionPlans(data || []);
    } catch (error) {
      console.error('Erro ao carregar planos de ação:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPlans = actionPlans.filter(plan => {
    const matchesSearch = plan.title.toLowerCase().includes(search.toLowerCase()) ||
      plan.metric_name?.toLowerCase().includes(search.toLowerCase()) ||
      plan.responsible_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || plan.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = actionPlans.filter(p => p.status === 'pendente').length;
  const inProgressCount = actionPlans.filter(p => p.status === 'em_andamento').length;
  const overdueCount = actionPlans.filter(p => p.status === 'atrasado').length;

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'pendente':
        return {
          label: 'Pendente',
          icon: Clock,
          color: theme === 'dark' ? 'text-slate-400' : 'text-slate-600',
          bg: theme === 'dark' ? 'bg-slate-500/20' : 'bg-slate-50'
        };
      case 'em_andamento':
        return {
          label: 'Em Andamento',
          icon: Play,
          color: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
          bg: theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-50'
        };
      case 'atrasado':
        return {
          label: 'Atrasado',
          icon: AlertTriangle,
          color: theme === 'dark' ? 'text-red-400' : 'text-red-600',
          bg: theme === 'dark' ? 'bg-red-500/20' : 'bg-red-50'
        };
      case 'concluido':
        return {
          label: 'Concluído',
          icon: CheckCircle2,
          color: theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600',
          bg: theme === 'dark' ? 'bg-emerald-500/20' : 'bg-emerald-50'
        };
      default:
        return {
          label: status,
          icon: AlertCircle,
          color: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
          bg: theme === 'dark' ? 'bg-gray-500/20' : 'bg-gray-50'
        };
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'alta':
        return theme === 'dark' ? 'text-red-400' : 'text-red-600';
      case 'media':
        return theme === 'dark' ? 'text-amber-400' : 'text-amber-600';
      case 'baixa':
        return theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600';
      default:
        return theme === 'dark' ? 'text-gray-400' : 'text-gray-600';
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark' ? 'bg-gray-950' : 'bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className={`text-3xl font-bold tracking-tight ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>
              Planos de Ação
            </h1>
            <p className={`mt-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              {actionPlans.length} planos cadastrados
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadActionPlans}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                theme === 'dark'
                  ? 'border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10'
                  : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </button>
            <button className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              theme === 'dark'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-600 hover:to-blue-600'
                : 'bg-cyan-600 hover:bg-cyan-700 text-white'
            }`}>
              <Plus className="h-4 w-4" />
              Novo Plano
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-slate-800' : 'bg-slate-100'
              }`}>
                <Clock className={`h-6 w-6 ${
                  theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                }`} />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{pendingCount}</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Pendentes</p>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'
              }`}>
                <FileText className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{inProgressCount}</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Em Andamento</p>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-red-500/20' : 'bg-red-100'
              }`}>
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{overdueCount}</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Atrasados</p>
              </div>
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 mb-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-slate-100'
        }`}>
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
                theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
              }`} />
              <input
                type="text"
                placeholder="Buscar plano, métrica ou responsável..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                } border focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>

            <div className="flex gap-2 w-full lg:w-auto overflow-x-auto">
              {STATUS_TABS.map(tab => (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                    statusFilter === tab.value
                      ? theme === 'dark'
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : 'bg-cyan-100 text-cyan-700'
                      : theme === 'dark'
                        ? 'text-gray-400 hover:text-gray-300'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-cyan-500 mb-3" />
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Carregando planos de ação...
            </p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className={`text-center py-16 rounded-2xl border ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <FileText className={`h-16 w-16 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-700' : 'text-slate-300'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>
              Nenhum plano encontrado
            </h3>
            <p className={`mb-6 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              Ajuste os filtros ou crie um novo plano de ação
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPlans.map((plan) => {
              const statusConfig = getStatusConfig(plan.status);
              const StatusIcon = statusConfig.icon;

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-6 hover:shadow-lg transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 hover:border-cyan-500/40'
                      : 'bg-white border-slate-100 hover:border-cyan-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className={`text-lg font-semibold ${
                          theme === 'dark' ? 'text-white' : 'text-slate-900'
                        }`}>
                          {plan.title}
                        </h3>
                        <span className={`px-2 py-1 rounded text-xs font-medium uppercase ${getPriorityColor(plan.priority)}`}>
                          {plan.priority}
                        </span>
                      </div>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                      }`}>
                        {plan.description}
                      </p>
                    </div>

                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${statusConfig.bg}`}>
                      <StatusIcon className={`w-4 h-4 ${statusConfig.color}`} />
                      <span className={`text-sm font-medium ${statusConfig.color}`}>
                        {statusConfig.label}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="flex items-center gap-2">
                      <User className={`w-4 h-4 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                      }`} />
                      <span className={`text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                      }`}>
                        {plan.responsible_name || 'Não atribuído'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <FileText className={`w-4 h-4 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                      }`} />
                      <span className={`text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                      }`}>
                        {plan.area}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className={`w-4 h-4 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                      }`} />
                      <span className={`text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                      }`}>
                        {new Date(plan.deadline).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                      }`}>
                        Progresso: {plan.completed_actions}/{plan.total_actions} ações concluídas
                      </span>
                      <span className={`text-sm font-semibold ${
                        theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
                      }`}>
                        {plan.progress}%
                      </span>
                    </div>
                    <div className={`w-full h-2 rounded-full overflow-hidden ${
                      theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'
                    }`}>
                      <div
                        className={`h-full rounded-full transition-all ${
                          theme === 'dark'
                            ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                            : 'bg-cyan-500'
                        }`}
                        style={{ width: `${plan.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
