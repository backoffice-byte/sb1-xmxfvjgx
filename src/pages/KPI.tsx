import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, TrendingUp, Users, CheckCircle, Calendar, Target, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { StatCard } from '../components/StatCard';
import { ExportButton } from '../components/ExportButton';
import { PRODUCTS } from '../constants/products';

interface SupervisorKPI {
  supervisor_name: string;
  total_consultants: number;
  feedbacks_completed: number;
  percentage: number;
}

export function KPI() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { selectedProduct, setSelectedProduct } = useProduct();
  const [kpis, setKpis] = useState<SupervisorKPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [totalStats, setTotalStats] = useState({
    totalConsultants: 0,
    totalFeedbacks: 0,
    averagePercentage: 0,
    supervisorsCount: 0
  });

  useEffect(() => {
    loadKPIs();
  }, [selectedMonth, selectedProduct]);

  const loadKPIs = async () => {
    setLoading(true);
    try {
      // Build consultants query with optional product filter
      let consultantsQuery = supabase
        .from('consultants')
        .select(`
          id,
          profiles(full_name, supervisor)
        `);

      if (selectedProduct) {
        consultantsQuery = consultantsQuery.eq('product', selectedProduct);
      }

      const { data: consultantsData, error: consultantsError } = await consultantsQuery;

      if (consultantsError) throw consultantsError;

      // Get consultant IDs for filtering quality_audits
      const consultantIds = consultantsData?.map((c: any) => c.id) || [];

      // Build quality_audits query filtered by consultant IDs
      let feedbacksQuery = supabase
        .from('quality_audits')
        .select('consultant_id, month_year')
        .eq('type', 'feedback')
        .eq('month_year', selectedMonth);

      if (consultantIds.length > 0) {
        feedbacksQuery = feedbacksQuery.in('consultant_id', consultantIds);
      } else {
        // If no consultants match the filter, return empty result
        setKpis([]);
        setTotalStats({
          totalConsultants: 0,
          totalFeedbacks: 0,
          averagePercentage: 0,
          supervisorsCount: 0
        });
        setLoading(false);
        return;
      }

      const { data: feedbacksData, error: feedbacksError } = await feedbacksQuery;

      if (feedbacksError) throw feedbacksError;

      const feedbackMap = new Map<string, number>();
      feedbacksData?.forEach((feedback) => {
        feedbackMap.set(feedback.consultant_id, (feedbackMap.get(feedback.consultant_id) || 0) + 1);
      });

      const supervisorMap = new Map<string, {
        totalConsultants: number;
        feedbacksCompleted: number;
      }>();

      consultantsData?.filter((consultant: any) => consultant.profiles).forEach((consultant: any) => {
        const supervisor = consultant.profiles.supervisor || 'Sem Supervisor';
        const hasFeedback = feedbackMap.has(consultant.id);

        if (!supervisorMap.has(supervisor)) {
          supervisorMap.set(supervisor, {
            totalConsultants: 0,
            feedbacksCompleted: 0
          });
        }

        const stats = supervisorMap.get(supervisor)!;
        stats.totalConsultants += 1;
        if (hasFeedback) {
          stats.feedbacksCompleted += 1;
        }
      });

      const kpiData: SupervisorKPI[] = Array.from(supervisorMap.entries()).map(([supervisor, stats]) => ({
        supervisor_name: supervisor,
        total_consultants: stats.totalConsultants,
        feedbacks_completed: stats.feedbacksCompleted,
        percentage: stats.totalConsultants > 0
          ? Math.round((stats.feedbacksCompleted / stats.totalConsultants) * 100 * 10) / 10
          : 0
      }));

      kpiData.sort((a, b) => b.percentage - a.percentage);

      setKpis(kpiData);

      const totalConsultants = kpiData.reduce((sum, kpi) => sum + kpi.total_consultants, 0);
      const totalFeedbacks = kpiData.reduce((sum, kpi) => sum + kpi.feedbacks_completed, 0);
      const averagePercentage = kpiData.length > 0
        ? Math.round(kpiData.reduce((sum, kpi) => sum + kpi.percentage, 0) / kpiData.length * 10) / 10
        : 0;

      setTotalStats({
        totalConsultants,
        totalFeedbacks,
        averagePercentage,
        supervisorsCount: kpiData.length
      });
    } catch (error) {
      console.error('Error loading KPIs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-100 text-green-800 border-green-300';
    if (percentage >= 70) return 'bg-blue-100 text-blue-800 border-blue-300';
    if (percentage >= 50) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-red-100 text-red-800 border-red-300';
  };

  const getPercentageColorDark = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-900/30 text-green-400 border-green-700';
    if (percentage >= 70) return 'bg-blue-900/30 text-blue-400 border-blue-700';
    if (percentage >= 50) return 'bg-yellow-900/30 text-yellow-400 border-yellow-700';
    return 'bg-red-900/30 text-red-400 border-red-700';
  };

  const formatMonthYear = (monthYear: string) => {
    const [year, month] = monthYear.split('-');
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${monthNames[parseInt(month) - 1]} ${year}`;
  };

  const generateMonthOptions = () => {
    const options = [];
    const now = new Date();

    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      options.push({ value, label: formatMonthYear(value) });
    }

    return options;
  };

  const exportData = kpis.map(kpi => ({
    'Supervisor': kpi.supervisor_name,
    'Total de Consultores': kpi.total_consultants,
    'Feedbacks Realizados': kpi.feedbacks_completed,
    'Percentual (%)': kpi.percentage
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Dashboards de Performance</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Acompanhamento de feedbacks e monitorias
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-gray-800 text-white border border-cyan-500/20 hover:border-cyan-500/40'
                : 'bg-white text-gray-700 border border-gray-300 hover:border-gray-400'
            }`}
          >
            <option value="">Todos os Produtos</option>
            {PRODUCTS.map(product => (
              <option key={product} value={product}>{product}</option>
            ))}
          </select>
          <ExportButton
            data={exportData}
            filename="kpi-feedbacks"
            sheetName="KPI Feedbacks"
          />
          <Calendar className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className={`px-4 py-2 rounded-lg font-medium ${
              theme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'border border-gray-300 bg-white'
            }`}
          >
            {generateMonthOptions().map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => navigate('/dashboard-qualidade')}
          className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold transition-all ${
            theme === 'dark'
              ? 'bg-cyan-600 hover:bg-cyan-700 text-white border border-cyan-500'
              : 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-500'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          Dashboard Qualidade
        </button>
        <button
          className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold transition-all ${
            theme === 'dark'
              ? 'bg-gray-700 hover:bg-gray-600 text-white border border-gray-600'
              : 'bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300'
          }`}
        >
          <Target className="w-5 h-5" />
          Dashboard Comercial (Atual)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total de Consultores"
          value={totalStats.totalConsultants}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Feedbacks Realizados"
          value={totalStats.totalFeedbacks}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Média Geral"
          value={`${totalStats.averagePercentage}%`}
          icon={TrendingUp}
          color="purple"
        />
        <StatCard
          title="Supervisores"
          value={totalStats.supervisorsCount}
          icon={BarChart3}
          color="orange"
        />
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex items-center gap-3 mb-6">
          <BarChart3 className={`w-6 h-6 ${
            theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
          }`} />
          <h2 className={`text-xl font-bold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Desempenho por Supervisor - {formatMonthYear(selectedMonth)}
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
              theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
            }`}></div>
          </div>
        ) : kpis.length === 0 ? (
          <div className="text-center py-12">
            <BarChart3 className={`w-12 h-12 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Nenhum dado encontrado</h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
              Não há consultores cadastrados no sistema.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${
                  theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                }`}>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Supervisor</th>
                  <th className={`text-center py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Total de Consultores</th>
                  <th className={`text-center py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Feedbacks Realizados</th>
                  <th className={`text-center py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Percentual</th>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Progresso</th>
                </tr>
              </thead>
              <tbody>
                {kpis.map((kpi, index) => (
                  <tr key={index} className={`border-b ${
                    theme === 'dark'
                      ? 'border-gray-700 hover:bg-gray-700'
                      : 'border-gray-100 hover:bg-gray-50'
                  }`}>
                    <td className={`py-4 px-4 font-medium ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {kpi.supervisor_name}
                    </td>
                    <td className={`py-4 px-4 text-center ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      {kpi.total_consultants}
                    </td>
                    <td className={`py-4 px-4 text-center ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      {kpi.feedbacks_completed}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold border ${
                        theme === 'dark'
                          ? getPercentageColorDark(kpi.percentage)
                          : getPercentageColor(kpi.percentage)
                      }`}>
                        {kpi.percentage}%
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex-1 h-2 rounded-full overflow-hidden ${
                          theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                        }`}>
                          <div
                            className={`h-full transition-all duration-500 ${
                              kpi.percentage >= 90 ? 'bg-green-500' :
                              kpi.percentage >= 70 ? 'bg-blue-500' :
                              kpi.percentage >= 50 ? 'bg-yellow-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${Math.min(kpi.percentage, 100)}%` }}
                          />
                        </div>
                        <span className={`text-xs font-medium w-12 text-right ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {kpi.feedbacks_completed}/{kpi.total_consultants}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <h3 className={`text-lg font-bold mb-4 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>Legenda de Desempenho</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full bg-green-500"></div>
            <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
              Excelente (≥90%)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full bg-blue-500"></div>
            <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
              Bom (70-89%)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
            <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
              Regular (50-69%)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full bg-red-500"></div>
            <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
              Abaixo ({"<"}50%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
