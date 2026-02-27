import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import {
  Plus,
  Search,
  Filter,
  Target,
  LayoutGrid,
  List,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Activity
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Metric {
  id: string;
  name: string;
  category: string;
  department: string;
  current_value: number;
  target_value: number;
  unit: string;
  status: 'dentro_meta' | 'fora_meta' | 'atencao' | 'sem_dados';
  trend: 'up' | 'down' | 'stable';
  last_updated: string;
  owner_name?: string;
  consecutive_failures: number;
}

const CATEGORIES = [
  { value: 'all', label: 'Todas as Categorias' },
  { value: 'Vendas', label: 'Vendas' },
  { value: 'Qualidade', label: 'Qualidade' },
  { value: 'Produtividade', label: 'Produtividade' },
  { value: 'Pessoas', label: 'Pessoas' },
  { value: 'Financeiro', label: 'Financeiro' },
  { value: 'Operacional', label: 'Operacional' }
];

const STATUS = [
  { value: 'all', label: 'Todos os Status' },
  { value: 'dentro_meta', label: 'Dentro da Meta' },
  { value: 'fora_meta', label: 'Fora da Meta' },
  { value: 'atencao', label: 'Atenção' },
  { value: 'sem_dados', label: 'Sem Dados' }
];

export function IndicadoresMetricas() {
  const { theme } = useTheme();
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('metrics')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true });

      if (error) throw error;
      setMetrics(data || []);
    } catch (error) {
      console.error('Erro ao carregar métricas:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMetrics = metrics.filter(metric => {
    const matchesSearch = metric.name.toLowerCase().includes(search.toLowerCase()) ||
      metric.owner_name?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'all' || metric.category === category;
    const matchesStatus = status === 'all' || metric.status === status;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const metricsOnTarget = metrics.filter(m => m.status === 'dentro_meta').length;
  const metricsOffTarget = metrics.filter(m => m.status === 'fora_meta').length;
  const metricsAttention = metrics.filter(m => m.status === 'atencao').length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'dentro_meta': return theme === 'dark' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'fora_meta': return theme === 'dark' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-red-100 text-red-700 border-red-200';
      case 'atencao': return theme === 'dark' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-amber-100 text-amber-700 border-amber-200';
      default: return theme === 'dark' ? 'bg-slate-500/20 text-slate-400 border-slate-500/30' : 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'dentro_meta': return <CheckCircle2 className="h-4 w-4" />;
      case 'fora_meta': return <AlertTriangle className="h-4 w-4" />;
      case 'atencao': return <Activity className="h-4 w-4" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-4 w-4 text-emerald-500" />;
      case 'down': return <TrendingDown className="h-4 w-4 text-red-500" />;
      default: return <Activity className="h-4 w-4 text-slate-400" />;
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
              Métricas de Performance
            </h1>
            <p className={`mt-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              {metrics.length} métricas cadastradas
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadMetrics}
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
              Nova Métrica
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>Na Meta</span>
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>{metricsOnTarget}</div>
            <div className="text-xs text-emerald-600 mt-1">Dentro do esperado</div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>Fora da Meta</span>
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>{metricsOffTarget}</div>
            <div className="text-xs text-red-600 mt-1">Requer atenção</div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>Atenção</span>
              <Activity className="h-5 w-5 text-amber-500" />
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>{metricsAttention}</div>
            <div className="text-xs text-amber-600 mt-1">Monitorar de perto</div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>Total</span>
              <Target className="h-5 w-5 text-cyan-500" />
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>{metrics.length}</div>
            <div className={`text-xs mt-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
            }`}>Métricas ativas</div>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 mb-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-slate-100'
        }`}>
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
                theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
              }`} />
              <input
                type="text"
                placeholder="Buscar métrica ou responsável..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                } border focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
            >
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500`}
            >
              {STATUS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>

            <div className={`flex gap-1 border rounded-lg p-1 ${
              theme === 'dark' ? 'border-gray-700' : 'border-slate-200'
            }`}>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${
                  viewMode === 'grid'
                    ? theme === 'dark'
                      ? 'bg-gray-800 text-cyan-400'
                      : 'bg-slate-100 text-cyan-600'
                    : theme === 'dark'
                      ? 'text-gray-500 hover:text-gray-300'
                      : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${
                  viewMode === 'list'
                    ? theme === 'dark'
                      ? 'bg-gray-800 text-cyan-400'
                      : 'bg-slate-100 text-cyan-600'
                    : theme === 'dark'
                      ? 'text-gray-500 hover:text-gray-300'
                      : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-cyan-500 mb-3" />
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Carregando métricas...
            </p>
          </div>
        ) : filteredMetrics.length === 0 ? (
          <div className={`text-center py-16 rounded-2xl border ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <Target className={`h-16 w-16 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-700' : 'text-slate-300'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>
              Nenhuma métrica encontrada
            </h3>
            <p className={`mb-6 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              Ajuste os filtros ou crie uma nova métrica
            </p>
          </div>
        ) : (
          <div className={viewMode === 'grid'
            ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6'
            : 'space-y-4'
          }>
            {filteredMetrics.map((metric) => (
              <div
                key={metric.id}
                className={`rounded-2xl border p-6 hover:shadow-lg transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-gray-900 border-cyan-500/20 hover:border-cyan-500/40'
                    : 'bg-white border-slate-100 hover:border-cyan-200'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className={`text-lg font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>{metric.name}</h3>
                      {getTrendIcon(metric.trend)}
                    </div>
                    <span className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>{metric.category}</span>
                  </div>
                  <div className={`px-3 py-1 rounded-full border text-xs font-medium flex items-center gap-1.5 ${getStatusColor(metric.status)}`}>
                    {getStatusIcon(metric.status)}
                    {metric.status.replace('_', ' ')}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <span className={`text-xs block mb-1 ${
                      theme === 'dark' ? 'text-gray-500' : 'text-slate-500'
                    }`}>Valor Atual</span>
                    <span className={`text-2xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {metric.current_value}{metric.unit}
                    </span>
                  </div>
                  <div>
                    <span className={`text-xs block mb-1 ${
                      theme === 'dark' ? 'text-gray-500' : 'text-slate-500'
                    }`}>Meta</span>
                    <span className={`text-2xl font-bold ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
                    }`}>
                      {metric.target_value}{metric.unit}
                    </span>
                  </div>
                </div>

                <div className={`w-full rounded-full h-2 ${
                  theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'
                }`}>
                  <div
                    className={`h-2 rounded-full transition-all ${
                      metric.status === 'dentro_meta' ? 'bg-emerald-500' :
                      metric.status === 'atencao' ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{
                      width: `${Math.min((metric.current_value / metric.target_value) * 100, 100)}%`
                    }}
                  />
                </div>

                {metric.last_updated && (
                  <div className={`mt-3 text-xs ${
                    theme === 'dark' ? 'text-gray-600' : 'text-slate-400'
                  }`}>
                    Última atualização: {new Date(metric.last_updated).toLocaleString('pt-BR')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
