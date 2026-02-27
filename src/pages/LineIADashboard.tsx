import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, CheckCircle, ShieldAlert, XCircle, Clock, Download, Filter } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface DashboardStats {
  leadsProcessed: number;
  leadsBlocked: number;
  leadsSent: number;
  errors: number;
  successRate: number;
  avgProcessingTime: number;
}

interface ChartData {
  label: string;
  value: number;
}

export default function LineIADashboard() {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    leadsProcessed: 0,
    leadsBlocked: 0,
    leadsSent: 0,
    errors: 0,
    successRate: 0,
    avgProcessingTime: 0
  });

  const [dailyData, setDailyData] = useState<ChartData[]>([]);
  const [statusData, setStatusData] = useState<ChartData[]>([]);

  const [filters, setFilters] = useState(() => {
    const saved = sessionStorage.getItem('lineIA_dashboard_filters');
    return saved ? JSON.parse(saved) : {
      startDate: '',
      endDate: '',
      period: '7days'
    };
  });

  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    sessionStorage.setItem('lineIA_dashboard_filters', JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    setTimeout(() => {
      const mockStats: DashboardStats = {
        leadsProcessed: 1250,
        leadsBlocked: 45,
        leadsSent: 1180,
        errors: 25,
        successRate: 94.4,
        avgProcessingTime: 2.3
      };

      const mockDailyData: ChartData[] = [
        { label: '13/01', value: 180 },
        { label: '14/01', value: 195 },
        { label: '15/01', value: 165 },
        { label: '16/01', value: 220 },
        { label: '17/01', value: 190 },
        { label: '18/01', value: 175 },
        { label: '19/01', value: 125 }
      ];

      const mockStatusData: ChartData[] = [
        { label: 'Enviados', value: 1180 },
        { label: 'Bloqueados', value: 45 },
        { label: 'Erros', value: 25 }
      ];

      setStats(mockStats);
      setDailyData(mockDailyData);
      setStatusData(mockStatusData);
      setLastUpdate(new Date());
      setLoading(false);
    }, 500);
  };

  const applyFilters = () => {
    loadDashboardData();
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      period: '7days'
    });
  };

  const getMaxValue = (data: ChartData[]) => {
    return Math.max(...data.map(d => d.value));
  };

  return (
    <div className="space-y-6">
      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-3">
            <BarChart3 className={`w-6 h-6 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <div>
              <h1 className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Dashboard Line.IA
              </h1>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Visão estratégica e operacional do sistema de leads
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-xs ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Última atualização
            </div>
            <div className={`text-sm font-medium ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              {lastUpdate.toLocaleString('pt-BR')}
            </div>
          </div>
        </div>
      </div>

      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-center gap-2 mb-4">
          <Filter className={`w-5 h-5 ${
            theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
          }`} />
          <h2 className={`text-lg font-semibold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Período
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Período Rápido
            </label>
            <select
              value={filters.period}
              onChange={(e) => setFilters({ ...filters, period: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <option value="today">Hoje</option>
              <option value="7days">Últimos 7 dias</option>
              <option value="30days">Últimos 30 dias</option>
              <option value="custom">Personalizado</option>
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Data Inicial
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value, period: 'custom' })}
              disabled={filters.period !== 'custom'}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white disabled:opacity-50'
                  : 'bg-white border-gray-300 text-gray-900 disabled:opacity-50'
              }`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Data Final
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value, period: 'custom' })}
              disabled={filters.period !== 'custom'}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white disabled:opacity-50'
                  : 'bg-white border-gray-300 text-gray-900 disabled:opacity-50'
              }`}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button
            onClick={applyFilters}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            Aplicar Filtros
          </button>
          <button
            onClick={clearFilters}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Limpar Filtros
          </button>
          <button
            className={`ml-auto px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              theme === 'dark'
                ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <Download className="w-4 h-4" />
            Exportar Relatório
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-lg border p-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-lg ${
              theme === 'dark' ? 'bg-cyan-500/20' : 'bg-blue-100'
            }`}>
              <BarChart3 className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
            </div>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Leads Processados
            </p>
            <p className={`text-3xl font-bold mt-1 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {loading ? '...' : stats.leadsProcessed.toLocaleString()}
            </p>
          </div>
        </div>

        <div className={`rounded-lg border p-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-lg ${
              theme === 'dark' ? 'bg-yellow-500/20' : 'bg-yellow-100'
            }`}>
              <ShieldAlert className={`w-6 h-6 ${
                theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
              }`} />
            </div>
          </div>
          <div>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Bloqueados
            </p>
            <p className={`text-3xl font-bold mt-1 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {loading ? '...' : stats.leadsBlocked.toLocaleString()}
            </p>
          </div>
        </div>

        <div className={`rounded-lg border p-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-lg ${
              theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'
            }`}>
              <CheckCircle className={`w-6 h-6 ${
                theme === 'dark' ? 'text-green-400' : 'text-green-600'
              }`} />
            </div>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Enviados
            </p>
            <p className={`text-3xl font-bold mt-1 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {loading ? '...' : stats.leadsSent.toLocaleString()}
            </p>
          </div>
        </div>

        <div className={`rounded-lg border p-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-lg ${
              theme === 'dark' ? 'bg-red-500/20' : 'bg-red-100'
            }`}>
              <XCircle className={`w-6 h-6 ${
                theme === 'dark' ? 'text-red-400' : 'text-red-600'
              }`} />
            </div>
          </div>
          <div>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Erros
            </p>
            <p className={`text-3xl font-bold mt-1 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {loading ? '...' : stats.errors.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`rounded-lg border p-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'
            }`}>
              <TrendingUp className={`w-5 h-5 ${
                theme === 'dark' ? 'text-green-400' : 'text-green-600'
              }`} />
            </div>
          </div>
          <div>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Taxa de Sucesso
            </p>
            <p className={`text-4xl font-bold mt-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {loading ? '...' : `${stats.successRate}%`}
            </p>
            <div className={`mt-4 h-2 rounded-full ${
              theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'
            }`}>
              <div
                className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-400"
                style={{ width: `${stats.successRate}%` }}
              />
            </div>
          </div>
        </div>

        <div className={`rounded-lg border p-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-cyan-500/20' : 'bg-blue-100'
            }`}>
              <Clock className={`w-5 h-5 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
            </div>
          </div>
          <div>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Tempo Médio de Processamento
            </p>
            <p className={`text-4xl font-bold mt-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {loading ? '...' : `${stats.avgProcessingTime}s`}
            </p>
            <p className={`text-xs mt-2 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Por lead processado
            </p>
          </div>
        </div>
      </div>

      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <h2 className={`text-lg font-semibold mb-6 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          Leads Processados por Dia
        </h2>
        <div className="space-y-4">
          {dailyData.map((item) => {
            const maxValue = getMaxValue(dailyData);
            const percentage = (item.value / maxValue) * 100;
            return (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {item.label}
                  </span>
                  <span className={`text-sm font-semibold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    {item.value}
                  </span>
                </div>
                <div className={`h-3 rounded-full ${
                  theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'
                }`}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <h2 className={`text-lg font-semibold mb-6 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          Distribuição por Status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {statusData.map((item, index) => {
            const colors = [
              { light: 'bg-green-100 text-green-700', dark: 'bg-green-500/20 text-green-400' },
              { light: 'bg-yellow-100 text-yellow-700', dark: 'bg-yellow-500/20 text-yellow-400' },
              { light: 'bg-red-100 text-red-700', dark: 'bg-red-500/20 text-red-400' }
            ];
            const color = colors[index];
            return (
              <div
                key={item.label}
                className={`rounded-lg p-4 ${
                  theme === 'dark' ? color.dark : color.light
                }`}
              >
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-2xl font-bold mt-1">{item.value}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
