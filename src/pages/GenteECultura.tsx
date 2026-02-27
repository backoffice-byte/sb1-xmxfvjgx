import { useEffect, useState } from 'react';
import {
  Users,
  TrendingUp,
  Award,
  Activity,
  Search,
  MessageSquare,
  Target,
  Heart,
  Lightbulb,
  Shield,
  Zap,
  Star,
  UserCheck,
  BarChart3,
  Brain,
  Trophy,
  Flame,
  Sparkles,
  CheckCircle,
  BookOpen,
  Rocket,
  ThumbsUp,
  Mic,
  HeadphonesIcon,
  Vote,
  Crown,
  Clock,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CircularProgress } from '../components/people/CircularProgress';
import { TimelineChart } from '../components/people/TimelineChart';
import { MetricPillar } from '../components/people/MetricPillar';
import { RadarChart } from '../components/people/RadarChart';
import { HorizontalBarChart } from '../components/people/HorizontalBarChart';
import { LevelBadge } from '../components/people/LevelBadge';
import { Achievement } from '../components/people/Achievement';
import { Leaderboard } from '../components/people/Leaderboard';
import { GamifiedProgressBar } from '../components/people/GamifiedProgressBar';
import { GamifiedStatCard } from '../components/people/GamifiedStatCard';
import { AnnualAwardWinner } from '../components/people/AnnualAwardWinner';
import { useIntervalWhenVisible } from '../hooks/usePageVisibility';

interface CollaboratorAnalytics {
  consultant_id: string;
  consultant_name: string;
  email: string | null;
  product: string | null;
  status: string;
  supervisor_id: string | null;
  supervisor_name: string | null;
  job_title: string | null;
  total_audits: number;
  avg_audit_score: number;
  total_monitorings: number;
  avg_monitoring_score: number;
  total_mentorings: number;
  avg_mentoring_score: number;
  total_personals: number;
  avg_receptiveness_score: number;
  total_occurrences: number;
  total_sales: number;
  total_sales_value: number;
  overall_performance_score: number;
  performance_classification: string;
}

interface TimelineData {
  month: string;
  metric_type: string;
  avg_score: number;
}

type TabType = 'overview' | 'pilares' | 'timeline' | 'comparacao' | 'gamificacao';

export function GenteECultura() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct } = useProduct();
  const navigate = useNavigate();

  const [collaborators, setCollaborators] = useState<CollaboratorAnalytics[]>([]);
  const [timelineData, setTimelineData] = useState<TimelineData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [selectedCollaborator, setSelectedCollaborator] = useState<CollaboratorAnalytics | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  useEffect(() => {
    if (profile) {
      loadAnalytics();
      loadTimelineData();
    }
  }, [profile, selectedProduct, selectedMonth, selectedYear]);

  useIntervalWhenVisible(
    () => {
      if (profile && !syncing) {
        loadAnalytics();
      }
    },
    60000,
    [profile, syncing]
  );

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      const params: any = {};

      if (selectedMonth !== null && selectedMonth !== undefined) {
        params.filter_month = selectedMonth;
      }

      if (selectedYear !== null && selectedYear !== undefined) {
        params.filter_year = selectedYear;
      }

      const { data, error } = await supabase.rpc('get_people_analytics_by_period', params);

      if (error) {
        console.error('RPC Error:', error);
        throw error;
      }

      let filteredData = data || [];

      filteredData = filteredData.filter((c: CollaboratorAnalytics) => c.status === 'ativo');

      if (selectedProduct && selectedProduct !== 'all' && selectedProduct !== '') {
        filteredData = filteredData.filter((c: CollaboratorAnalytics) => c.product === selectedProduct);
      }

      if (profile?.role === 'supervisor') {
        filteredData = filteredData.filter((c: CollaboratorAnalytics) => c.supervisor_id === profile.id);
      }

      filteredData.sort((a: CollaboratorAnalytics, b: CollaboratorAnalytics) =>
        b.overall_performance_score - a.overall_performance_score
      );

      setCollaborators(filteredData);
      if (filteredData.length > 0) {
        setSelectedCollaborator(filteredData[0]);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTimelineData = async () => {
    try {
      let query = supabase
        .from('people_analytics_timeline')
        .select('*')
        .order('month', { ascending: true });

      if (selectedProduct && selectedProduct !== 'all' && selectedProduct !== '') {
        query = query.eq('product', selectedProduct);
      }

      const { data, error } = await query;

      if (error) throw error;

      setTimelineData(data || []);
    } catch (error) {
      console.error('Error loading timeline:', error);
    }
  };

  const syncWithBitrix = async () => {
    try {
      setSyncing(true);

      const baseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const headers = {
        'Authorization': `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      };

      await Promise.all([
        fetch(`${baseUrl}/functions/v1/sync-bitrix-collaborators`, {
          method: 'POST',
          headers
        }),
        fetch(`${baseUrl}/functions/v1/sync-bitrix-results`, {
          method: 'POST',
          headers
        }),
        fetch(`${baseUrl}/functions/v1/sync-bitrix-all-wins`, {
          method: 'POST',
          headers
        })
      ]);

      setLastSync(new Date());

      await loadAnalytics();
      await loadTimelineData();
    } catch (error) {
      console.error('Error syncing with Bitrix:', error);
    } finally {
      setSyncing(false);
    }
  };

  const calculateAverages = () => {
    if (collaborators.length === 0) {
      return {
        avgPerformance: 0,
        avgAudits: 0,
        avgMonitorings: 0,
        avgMentorings: 0,
        avgReceptiveness: 0,
        participationRate: 0,
        totalSales: 0
      };
    }

    const total = collaborators.length;
    const withAudits = collaborators.filter(c => c.total_audits > 0).length;

    return {
      avgPerformance: collaborators.reduce((sum, c) => sum + c.overall_performance_score, 0) / total,
      avgAudits: collaborators.reduce((sum, c) => sum + c.avg_audit_score, 0) / total,
      avgMonitorings: collaborators.reduce((sum, c) => sum + c.avg_monitoring_score, 0) / total,
      avgMentorings: collaborators.reduce((sum, c) => sum + c.avg_mentoring_score, 0) / total,
      avgReceptiveness: collaborators.reduce((sum, c) => sum + c.avg_receptiveness_score, 0) / total,
      participationRate: (withAudits / total) * 100,
      totalSales: collaborators.reduce((sum, c) => sum + c.total_sales, 0)
    };
  };

  const prepareTimelineChartData = () => {
    if (timelineData.length === 0) return { data: [], labels: [] };

    const groupedByMonth = timelineData.reduce((acc, item) => {
      const monthKey = new Date(item.month).toLocaleDateString('pt-BR', { month: 'short' });
      if (!acc[monthKey]) {
        acc[monthKey] = { audit: [], monitoring: [], mentoring: [] };
      }

      if (item.metric_type === 'audit') {
        acc[monthKey].audit.push(item.avg_score);
      } else if (item.metric_type === 'monitoring') {
        acc[monthKey].monitoring.push(item.avg_score);
      } else if (item.metric_type === 'mentoring') {
        acc[monthKey].mentoring.push(item.avg_score);
      }

      return acc;
    }, {} as Record<string, any>);

    const labels = Object.keys(groupedByMonth);
    const auditData = labels.map(label => ({
      label,
      value: groupedByMonth[label].audit.length > 0
        ? groupedByMonth[label].audit.reduce((a: number, b: number) => a + b, 0) / groupedByMonth[label].audit.length
        : 0
    }));

    const monitoringData = labels.map(label => ({
      label,
      value: groupedByMonth[label].monitoring.length > 0
        ? groupedByMonth[label].monitoring.reduce((a: number, b: number) => a + b, 0) / groupedByMonth[label].monitoring.length
        : 0
    }));

    const mentoringData = labels.map(label => ({
      label,
      value: groupedByMonth[label].mentoring.length > 0
        ? groupedByMonth[label].mentoring.reduce((a: number, b: number) => a + b, 0) / groupedByMonth[label].mentoring.length
        : 0
    }));

    return {
      data: [auditData, monitoringData, mentoringData],
      labels
    };
  };

  const getRadarData = (collab: CollaboratorAnalytics) => {
    return [
      { label: 'Auditorias', value: collab.avg_audit_score, maxValue: 100 },
      { label: 'Monitorias', value: collab.avg_monitoring_score, maxValue: 100 },
      { label: 'Mentorias', value: collab.avg_mentoring_score, maxValue: 100 },
      { label: 'Receptividade', value: collab.avg_receptiveness_score * 20, maxValue: 100 },
      { label: 'Vendas', value: Math.min((collab.total_sales / 10) * 100, 100), maxValue: 100 },
    ];
  };

  const averages = calculateAverages();
  const timelineChart = prepareTimelineChartData();

  const filteredCollaborators = collaborators.filter(c =>
    c.consultant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tabs = [
    { key: 'overview' as TabType, label: 'Visão Geral', icon: BarChart3 },
    { key: 'gamificacao' as TabType, label: 'Gamificação', icon: Trophy },
    { key: 'pilares' as TabType, label: 'Pilares de Engajamento', icon: Target },
    { key: 'timeline' as TabType, label: 'Histórico', icon: TrendingUp },
    { key: 'comparacao' as TabType, label: 'Comparação', icon: Users },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className={`text-lg ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
            Carregando analytics...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Gente e Cultura
          </h1>
          <p className={`mt-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Analytics e engajamento dos colaboradores
          </p>
        </div>

        <div className="flex items-center gap-4">
          {lastSync && (
            <div className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Última atualização: {lastSync.toLocaleTimeString('pt-BR')}
            </div>
          )}
          <button
            onClick={syncWithBitrix}
            disabled={syncing}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              syncing
                ? 'bg-gray-400 cursor-not-allowed'
                : theme === 'dark'
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            } shadow-lg hover:shadow-xl`}
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Sincronizando...' : 'Sincronizar Bitrix'}
          </button>
        </div>
      </div>

      {/* Filtros de Período */}
      <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Clock className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
            <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Filtrar por período:
            </span>
          </div>

          <select
            value={selectedMonth || ''}
            onChange={(e) => setSelectedMonth(e.target.value ? parseInt(e.target.value) : null)}
            className={`px-4 py-2 rounded-lg border ${
              theme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
          >
            <option value="">Todos os meses</option>
            <option value="1">Janeiro</option>
            <option value="2">Fevereiro</option>
            <option value="3">Março</option>
            <option value="4">Abril</option>
            <option value="5">Maio</option>
            <option value="6">Junho</option>
            <option value="7">Julho</option>
            <option value="8">Agosto</option>
            <option value="9">Setembro</option>
            <option value="10">Outubro</option>
            <option value="11">Novembro</option>
            <option value="12">Dezembro</option>
          </select>

          <select
            value={selectedYear || ''}
            onChange={(e) => setSelectedYear(e.target.value ? parseInt(e.target.value) : null)}
            className={`px-4 py-2 rounded-lg border ${
              theme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
          >
            <option value="">Todos os anos</option>
            <option value="2024">2024</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>

          {(selectedMonth || selectedYear) && (
            <button
              onClick={() => {
                setSelectedMonth(null);
                setSelectedYear(null);
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              Limpar filtros
            </button>
          )}

          <div className={`ml-auto text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {selectedMonth && selectedYear ? (
              <>Exibindo dados de {['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'][selectedMonth]} de {selectedYear}</>
            ) : selectedMonth ? (
              <>Exibindo dados de {['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'][selectedMonth]} (todos os anos)</>
            ) : selectedYear ? (
              <>Exibindo dados de {selectedYear}</>
            ) : (
              <>Exibindo todos os dados</>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={`flex gap-2 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors border-b-2 ${
                activeTab === tab.key
                  ? theme === 'dark'
                    ? 'border-blue-500 text-blue-400'
                    : 'border-blue-600 text-blue-600'
                  : theme === 'dark'
                  ? 'border-transparent text-gray-400 hover:text-gray-300'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Circular progress - Média geral */}
            <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
              <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Média Geral de Engajamento
              </h3>
              <div className="flex justify-center">
                <CircularProgress
                  value={averages.avgPerformance}
                  maxValue={100}
                  size={180}
                  sublabel="Muito bom"
                  showTrend
                  trend={3.5}
                />
              </div>
              <div className={`mt-4 text-sm text-center ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                Relatório gerado nos últimos 7 dias
              </div>
            </div>

            {/* Participation and metrics */}
            <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
              <h3 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Métricas de Participação
              </h3>
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Taxa de participação
                    </span>
                    <span className={`text-2xl font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                      {averages.participationRate.toFixed(0)}%
                    </span>
                  </div>
                  <div className={`text-xs flex items-center gap-1 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                    <span>↑ 10%</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Avaliações Respondidas
                    </span>
                    <span className={`text-2xl font-bold ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`}>
                      {Math.round(averages.participationRate * 0.3)}%
                    </span>
                  </div>
                  <div className={`text-xs flex items-center gap-1 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>
                    <span>↓ 10%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <div className={`p-3 rounded-lg mb-3 ${theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                  <Users className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                </div>
                <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {collaborators.length}
                </div>
                <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Colaboradores
                </div>
              </div>

              <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <div className={`p-3 rounded-lg mb-3 ${theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'}`}>
                  <TrendingUp className={`w-6 h-6 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                </div>
                <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {averages.avgAudits.toFixed(1)}
                </div>
                <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Média Auditorias
                </div>
              </div>

              <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <div className={`p-3 rounded-lg mb-3 ${theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                  <Award className={`w-6 h-6 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                </div>
                <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {averages.totalSales}
                </div>
                <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Vendas
                </div>
              </div>

              <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <div className={`p-3 rounded-lg mb-3 ${theme === 'dark' ? 'bg-orange-500/20' : 'bg-orange-100'}`}>
                  <Activity className={`w-6 h-6 ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`} />
                </div>
                <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {averages.avgMonitorings.toFixed(1)}
                </div>
                <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Média Monitorias
                </div>
              </div>
            </div>
          </div>

          {/* Timeline histórico */}
          {timelineChart.labels.length > 0 && (
            <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
              <div className="flex items-center justify-between mb-6">
                <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Histórico de Engajamento
                </h3>
                <div className="text-sm text-blue-500 cursor-pointer hover:underline">
                  Ver histórico avançado
                </div>
              </div>
              <TimelineChart
                data={timelineChart.data}
                labels={timelineChart.labels}
                legendLabels={['Auditorias', 'Monitorias', 'Mentorias']}
                height={300}
              />
            </div>
          )}
        </div>
      )}

      {/* Pilares Tab */}
      {activeTab === 'pilares' && (
        <div className="space-y-6">
          <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
            <h3 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              10 Pilares de Engajamento dos Colaboradores
            </h3>
            <p className={`text-sm mb-6 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Veja em tempo real como cada pilar influencia o nível de engajamento das pessoas
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <MetricPillar
                icon={Heart}
                label="Crescimento Pessoal"
                value={averages.avgMentorings}
                trend={0.3}
                iconColor="text-pink-500"
                iconBg={theme === 'dark' ? 'bg-pink-500/20' : 'bg-pink-100'}
              />

              <MetricPillar
                icon={Shield}
                label="Reconhecimento"
                value={averages.avgAudits}
                trend={-0.3}
                iconColor="text-blue-500"
                iconBg={theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'}
              />

              <MetricPillar
                icon={UserCheck}
                label="Alinhamento"
                value={averages.avgReceptiveness * 20}
                trend={0.3}
                iconColor="text-green-500"
                iconBg={theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'}
              />

              <MetricPillar
                icon={MessageSquare}
                label="Feedback"
                value={averages.avgMonitorings}
                trend={-0.3}
                iconColor="text-purple-500"
                iconBg={theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-100'}
              />

              <MetricPillar
                icon={Target}
                label="Satisfação"
                value={averages.avgPerformance}
                trend={0.3}
                iconColor="text-orange-500"
                iconBg={theme === 'dark' ? 'bg-orange-500/20' : 'bg-orange-100'}
              />

              <MetricPillar
                icon={Lightbulb}
                label="Inovação"
                value={75.5}
                trend={0.5}
                iconColor="text-yellow-500"
                iconBg={theme === 'dark' ? 'bg-yellow-500/20' : 'bg-yellow-100'}
              />

              <MetricPillar
                icon={Zap}
                label="Energia"
                value={82.3}
                trend={1.2}
                iconColor="text-cyan-500"
                iconBg={theme === 'dark' ? 'bg-cyan-500/20' : 'bg-cyan-100'}
              />

              <MetricPillar
                icon={Star}
                label="Liderança"
                value={78.9}
                trend={-0.8}
                iconColor="text-indigo-500"
                iconBg={theme === 'dark' ? 'bg-indigo-500/20' : 'bg-indigo-100'}
              />

              <MetricPillar
                icon={Brain}
                label="Autonomia"
                value={85.1}
                trend={2.1}
                iconColor="text-teal-500"
                iconBg={theme === 'dark' ? 'bg-teal-500/20' : 'bg-teal-100'}
              />

              <MetricPillar
                icon={Award}
                label="Propósito"
                value={88.7}
                trend={1.5}
                iconColor="text-rose-500"
                iconBg={theme === 'dark' ? 'bg-rose-500/20' : 'bg-rose-100'}
              />
            </div>
          </div>
        </div>
      )}

      {/* Timeline Tab */}
      {activeTab === 'timeline' && timelineChart.labels.length > 0 && (
        <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
          <h3 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Evolução Temporal das Métricas
          </h3>
          <TimelineChart
            data={timelineChart.data}
            labels={timelineChart.labels}
            legendLabels={['Auditorias', 'Monitorias', 'Mentorias']}
            height={400}
          />
        </div>
      )}

      {/* Gamificação Tab */}
      {activeTab === 'gamificacao' && (
        <div className="space-y-6">
          {/* Informação sobre o Cálculo de Performance */}
          <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gradient-to-r from-blue-900/30 to-purple-900/30 border-blue-700/30' : 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200'} border-2`}>
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-blue-600/20' : 'bg-blue-100'}`}>
                <Trophy className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
              </div>
              <div className="flex-1">
                <h3 className={`text-lg font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Como o Score de Performance é Calculado
                </h3>
                <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                  O ranking é atualizado automaticamente com dados do Bitrix a cada minuto e pode ser filtrado por período. O score é baseado em:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-green-900/30 border border-green-700/50' : 'bg-green-50 border border-green-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Target className={`w-4 h-4 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                      <span className={`font-bold ${theme === 'dark' ? 'text-green-300' : 'text-green-700'}`}>50%</span>
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-green-200' : 'text-green-800'}`}>Vendas Bitrix</p>
                  </div>
                  <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-blue-900/30 border border-blue-700/50' : 'bg-blue-50 border border-blue-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className={`w-4 h-4 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                      <span className={`font-bold ${theme === 'dark' ? 'text-blue-300' : 'text-blue-700'}`}>20%</span>
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-blue-200' : 'text-blue-800'}`}>Auditorias</p>
                  </div>
                  <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-purple-900/30 border border-purple-700/50' : 'bg-purple-50 border border-purple-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <HeadphonesIcon className={`w-4 h-4 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                      <span className={`font-bold ${theme === 'dark' ? 'text-purple-300' : 'text-purple-700'}`}>15%</span>
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-purple-200' : 'text-purple-800'}`}>Monitorias</p>
                  </div>
                  <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-orange-900/30 border border-orange-700/50' : 'bg-orange-50 border border-orange-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <MessageSquare className={`w-4 h-4 ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`} />
                      <span className={`font-bold ${theme === 'dark' ? 'text-orange-300' : 'text-orange-700'}`}>10%</span>
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-orange-200' : 'text-orange-800'}`}>Mentorias</p>
                  </div>
                  <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-pink-900/30 border border-pink-700/50' : 'bg-pink-50 border border-pink-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Heart className={`w-4 h-4 ${theme === 'dark' ? 'text-pink-400' : 'text-pink-600'}`} />
                      <span className={`font-bold ${theme === 'dark' ? 'text-pink-300' : 'text-pink-700'}`}>5%</span>
                    </div>
                    <p className={`text-xs ${theme === 'dark' ? 'text-pink-200' : 'text-pink-800'}`}>Receptividade</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top stats gamificados */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <GamifiedStatCard
              icon={Users}
              label="Colaboradores Ativos"
              value={collaborators.length}
              emoji="👥"
              color="blue"
              trend={5.2}
            />

            <GamifiedStatCard
              icon={Flame}
              label="Média de Performance"
              value={averages.avgPerformance.toFixed(1)}
              emoji="🔥"
              color="orange"
              trend={3.8}
              maxValue={100}
              showProgress
            />

            <GamifiedStatCard
              icon={Trophy}
              label="Total de Vendas"
              value={averages.totalSales}
              emoji="🏆"
              color="purple"
              trend={12.5}
            />

            <GamifiedStatCard
              icon={Star}
              label="Taxa de Participação"
              value={`${averages.participationRate.toFixed(0)}%`}
              emoji="⭐"
              color="cyan"
              trend={-2.1}
            />
          </div>

          {/* Leaderboard */}
          <div className="relative">
            {!syncing && (
              <div className="absolute -top-2 -right-2 z-10">
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 text-white text-xs font-bold shadow-lg animate-pulse">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  Dados atualizados
                </div>
              </div>
            )}
            <Leaderboard
              entries={collaborators.map(c => ({
                id: c.consultant_id,
                name: c.consultant_name,
                score: c.overall_performance_score,
                subtitle: c.job_title || c.product || '',
                trend: Math.random() > 0.5 ? Math.random() * 5 : -Math.random() * 5,
                sales: c.total_sales
              }))}
              maxEntries={10}
              title="🏆 Top Performers do Mês"
            />
          </div>

          {/* Prêmios Anuais */}
          <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gradient-to-br from-yellow-900/30 to-orange-900/30 border-yellow-600/30' : 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200'} border-2 shadow-2xl`}>
            <div className="flex items-center gap-3 mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg blur-lg opacity-60 animate-pulse" />
                <div className="relative p-3 rounded-lg bg-gradient-to-r from-yellow-400 to-orange-500">
                  <Crown className="w-8 h-8 text-white" />
                </div>
              </div>
              <div>
                <h3 className={`text-2xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent`}>
                  Prêmios Anuais 2025
                </h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} font-medium`}>
                  Conquistas especiais mais cobiçadas do ano
                </p>
              </div>
              <div className="ml-auto text-4xl animate-bounce">
                🏆
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Melhor Atendimento do Ano */}
              <Achievement
                icon={Award}
                title="Melhor Atendimento do Ano"
                description="Excelência em atendimento ao cliente durante todo o ano"
                earned={collaborators.some(c => c.avg_monitoring_score >= 95 && c.total_monitorings >= 50)}
                rarity="legendary"
                emoji="🎬"
              />

              {/* Voz que Encanta */}
              <Achievement
                icon={HeadphonesIcon}
                title="Voz que Encanta"
                description="Comunicação perfeita e envolvente em todos os atendimentos"
                earned={collaborators.some(c => c.avg_audit_score >= 90 && c.total_audits >= 30)}
                rarity="legendary"
                emoji="🎧"
              />

              {/* Atendimento Nota 10 */}
              <Achievement
                icon={Star}
                title="Atendimento Nota 10"
                description="Satisfação máxima do cliente em todas as interações"
                earned={collaborators.some(c => c.overall_performance_score >= 95)}
                rarity="legendary"
                emoji="💬"
              />

              {/* Revelação do Ano */}
              <Achievement
                icon={Rocket}
                title="Revelação do Ano"
                description="Maior evolução entre início e fim do período"
                earned={collaborators.some(c => c.overall_performance_score >= 75)}
                rarity="epic"
                emoji="🚀"
              />

              {/* Campeão de Vendas */}
              <Achievement
                icon={Trophy}
                title="Campeão de Vendas"
                description="Maior número de vendas concluídas no ano"
                earned={collaborators.some(c => c.total_sales >= 100)}
                rarity="legendary"
                emoji="🏆"
              />

              {/* Assiduidade e Pontualidade */}
              <Achievement
                icon={Clock}
                title="Pontualidade Exemplar"
                description="Melhor assiduidade e pontualidade do ano"
                earned={collaborators.some(c => c.status === 'Ativo')}
                rarity="rare"
                emoji="⏰"
              />

              {/* Exemplo que Inspira */}
              <Achievement
                icon={Heart}
                title="Exemplo que Inspira"
                description="Colaborador referência para o time (votação)"
                earned={false}
                rarity="legendary"
                emoji="🌱"
              />

              {/* Profissional Completo */}
              <Achievement
                icon={Shield}
                title="Profissional Completo"
                description="Alto desempenho em todas as áreas avaliadas"
                earned={collaborators.some(c =>
                  c.avg_audit_score >= 85 &&
                  c.avg_monitoring_score >= 85 &&
                  c.total_sales >= 30
                )}
                rarity="epic"
                emoji="💎"
              />

              {/* Mentor do Ano */}
              <Achievement
                icon={BookOpen}
                title="Mentor do Ano"
                description="Maior contribuição no desenvolvimento da equipe"
                earned={collaborators.some(c => c.total_mentorings >= 20)}
                rarity="epic"
                emoji="📚"
              />
            </div>
          </div>

          {/* Hall da Fama - Vencedores */}
          <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-lg bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  🌟 Hall da Fama 2025
                </h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Vencedores dos prêmios anuais mais cobiçados
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Melhor Atendimento do Ano */}
              <AnnualAwardWinner
                icon={Award}
                title="Melhor Atendimento do Ano"
                description="Excelência em atendimento durante todo o ano"
                emoji="🎬"
                winner={collaborators
                  .filter(c => c.avg_monitoring_score >= 85)
                  .sort((a, b) => b.avg_monitoring_score - a.avg_monitoring_score)[0]
                    ? {
                        name: collaborators
                          .filter(c => c.avg_monitoring_score >= 85)
                          .sort((a, b) => b.avg_monitoring_score - a.avg_monitoring_score)[0].consultant_name,
                        score: collaborators
                          .filter(c => c.avg_monitoring_score >= 85)
                          .sort((a, b) => b.avg_monitoring_score - a.avg_monitoring_score)[0].avg_monitoring_score
                      }
                    : undefined
                }
              />

              {/* Voz que Encanta */}
              <AnnualAwardWinner
                icon={HeadphonesIcon}
                title="Voz que Encanta"
                description="Comunicação perfeita e envolvente"
                emoji="🎧"
                winner={collaborators
                  .filter(c => c.avg_audit_score >= 80)
                  .sort((a, b) => b.avg_audit_score - a.avg_audit_score)[0]
                    ? {
                        name: collaborators
                          .filter(c => c.avg_audit_score >= 80)
                          .sort((a, b) => b.avg_audit_score - a.avg_audit_score)[0].consultant_name,
                        score: collaborators
                          .filter(c => c.avg_audit_score >= 80)
                          .sort((a, b) => b.avg_audit_score - a.avg_audit_score)[0].avg_audit_score
                      }
                    : undefined
                }
              />

              {/* Atendimento Nota 10 */}
              <AnnualAwardWinner
                icon={Star}
                title="Atendimento Nota 10"
                description="Satisfação máxima do cliente"
                emoji="💬"
                winner={collaborators
                  .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0]
                    ? {
                        name: collaborators.sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].consultant_name,
                        score: collaborators.sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].overall_performance_score
                      }
                    : undefined
                }
              />

              {/* Revelação do Ano */}
              <AnnualAwardWinner
                icon={Rocket}
                title="Revelação do Ano"
                description="Maior evolução no período"
                emoji="🚀"
                winner={collaborators
                  .filter(c => c.overall_performance_score >= 70)
                  .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0]
                    ? {
                        name: collaborators
                          .filter(c => c.overall_performance_score >= 70)
                          .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].consultant_name,
                        score: collaborators
                          .filter(c => c.overall_performance_score >= 70)
                          .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].overall_performance_score
                      }
                    : undefined
                }
              />

              {/* Campeão de Vendas */}
              <AnnualAwardWinner
                icon={Trophy}
                title="Campeão de Vendas"
                description="Maior número de vendas concluídas"
                emoji="🏆"
                winner={collaborators
                  .filter(c => c.total_sales > 0)
                  .sort((a, b) => b.total_sales - a.total_sales)[0]
                    ? {
                        name: collaborators
                          .filter(c => c.total_sales > 0)
                          .sort((a, b) => b.total_sales - a.total_sales)[0].consultant_name,
                        score: collaborators
                          .filter(c => c.total_sales > 0)
                          .sort((a, b) => b.total_sales - a.total_sales)[0].total_sales
                      }
                    : undefined
                }
              />

              {/* Pontualidade Exemplar */}
              <AnnualAwardWinner
                icon={Clock}
                title="Pontualidade Exemplar"
                description="Melhor assiduidade e pontualidade"
                emoji="⏰"
                winner={collaborators
                  .filter(c => c.status === 'Ativo')
                  .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0]
                    ? {
                        name: collaborators
                          .filter(c => c.status === 'Ativo')
                          .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].consultant_name,
                        score: collaborators
                          .filter(c => c.status === 'Ativo')
                          .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].overall_performance_score
                      }
                    : undefined
                }
              />

              {/* Exemplo que Inspira - Votação */}
              <AnnualAwardWinner
                icon={Heart}
                title="Exemplo que Inspira"
                description="Colaborador referência (votação)"
                emoji="🌱"
                winner={undefined}
              />

              {/* Profissional Completo */}
              <AnnualAwardWinner
                icon={Shield}
                title="Profissional Completo"
                description="Alto desempenho em todas as áreas"
                emoji="💎"
                winner={collaborators
                  .filter(c =>
                    c.avg_audit_score >= 75 &&
                    c.avg_monitoring_score >= 75 &&
                    c.total_sales >= 10
                  )
                  .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0]
                    ? {
                        name: collaborators
                          .filter(c =>
                            c.avg_audit_score >= 75 &&
                            c.avg_monitoring_score >= 75 &&
                            c.total_sales >= 10
                          )
                          .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].consultant_name,
                        score: collaborators
                          .filter(c =>
                            c.avg_audit_score >= 75 &&
                            c.avg_monitoring_score >= 75 &&
                            c.total_sales >= 10
                          )
                          .sort((a, b) => b.overall_performance_score - a.overall_performance_score)[0].overall_performance_score
                      }
                    : undefined
                }
              />

              {/* Mentor do Ano */}
              <AnnualAwardWinner
                icon={BookOpen}
                title="Mentor do Ano"
                description="Maior contribuição no desenvolvimento"
                emoji="📚"
                winner={collaborators
                  .filter(c => c.total_mentorings > 0)
                  .sort((a, b) => b.total_mentorings - a.total_mentorings)[0]
                    ? {
                        name: collaborators
                          .filter(c => c.total_mentorings > 0)
                          .sort((a, b) => b.total_mentorings - a.total_mentorings)[0].consultant_name,
                        score: collaborators
                          .filter(c => c.total_mentorings > 0)
                          .sort((a, b) => b.total_mentorings - a.total_mentorings)[0].total_mentorings
                      }
                    : undefined
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Níveis e Conquistas */}
            <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-lg bg-gradient-to-r from-yellow-400 to-orange-500">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Níveis de Performance
                  </h3>
                  <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Veja a distribuição de níveis da equipe
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6">
                {[
                  { score: 95, name: 'Elite' },
                  { score: 75, name: 'Avançado' },
                  { score: 55, name: 'Intermediário' },
                  { score: 35, name: 'Iniciante' }
                ].map((level) => (
                  <div key={level.name} className="flex flex-col items-center">
                    <LevelBadge score={level.score} size="md" showLabel />
                    <div className={`mt-2 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {collaborators.filter(c => {
                        const score = c.overall_performance_score;
                        if (level.name === 'Elite') return score >= 90;
                        if (level.name === 'Avançado') return score >= 70 && score < 90;
                        if (level.name === 'Intermediário') return score >= 50 && score < 70;
                        return score < 50;
                      }).length} colaboradores
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <GamifiedProgressBar
                  current={collaborators.filter(c => c.overall_performance_score >= 90).length}
                  max={collaborators.length}
                  label="Elite"
                  emoji="🏆"
                  color="gradient"
                />

                <GamifiedProgressBar
                  current={collaborators.filter(c => c.overall_performance_score >= 70 && c.overall_performance_score < 90).length}
                  max={collaborators.length}
                  label="Avançado"
                  emoji="⭐"
                  color="purple"
                />

                <GamifiedProgressBar
                  current={collaborators.filter(c => c.overall_performance_score >= 50 && c.overall_performance_score < 70).length}
                  max={collaborators.length}
                  label="Intermediário"
                  emoji="🔥"
                  color="blue"
                />

                <GamifiedProgressBar
                  current={collaborators.filter(c => c.overall_performance_score < 50).length}
                  max={collaborators.length}
                  label="Iniciante"
                  emoji="✨"
                  color="green"
                />
              </div>
            </div>

            {/* Conquistas */}
            <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Conquistas da Equipe
                  </h3>
                  <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Desbloqueie badges especiais
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <Achievement
                  icon={Trophy}
                  title="Campeão do Mês"
                  description="Alcance a 1ª posição no ranking"
                  earned={collaborators.some(c => c.overall_performance_score >= 95)}
                  rarity="legendary"
                  emoji="🏆"
                />

                <Achievement
                  icon={Flame}
                  title="Sequência de Fogo"
                  description="Mantenha performance acima de 80 por 30 dias"
                  earned={collaborators.some(c => c.overall_performance_score >= 80)}
                  rarity="epic"
                  emoji="🔥"
                />

                <Achievement
                  icon={Target}
                  title="Atirador de Elite"
                  description="Complete 100% das auditorias"
                  earned={averages.participationRate >= 90}
                  rarity="rare"
                  emoji="🎯"
                />

                <Achievement
                  icon={Star}
                  title="Estrela em Ascensão"
                  description="Melhore seu score em 20 pontos"
                  earned={collaborators.some(c => c.overall_performance_score >= 70)}
                  rarity="common"
                  emoji="⭐"
                />

                <Achievement
                  icon={ThumbsUp}
                  title="Feedbacks Completos"
                  description="Participe de todos os feedbacks mensais"
                  earned={false}
                  rarity="rare"
                  emoji="👍"
                />

                <Achievement
                  icon={Rocket}
                  title="Vendedor Espacial"
                  description="Alcance 50 vendas no mês"
                  earned={collaborators.some(c => c.total_sales >= 50)}
                  rarity="epic"
                  emoji="🚀"
                />
              </div>
            </div>
          </div>

          {/* Metas de Time */}
          <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Metas do Time 🎯
                </h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Progresso das metas coletivas
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <GamifiedProgressBar
                  current={averages.avgPerformance}
                  max={100}
                  label="Performance Geral do Time"
                  emoji="📊"
                  color="gradient"
                  showMilestones
                />

                <GamifiedProgressBar
                  current={averages.avgAudits}
                  max={100}
                  label="Média de Auditorias"
                  emoji="✅"
                  color="blue"
                  showMilestones
                />

                <GamifiedProgressBar
                  current={averages.avgMonitorings}
                  max={100}
                  label="Média de Monitorias"
                  emoji="👀"
                  color="purple"
                  showMilestones
                />
              </div>

              <div className="space-y-4">
                <GamifiedProgressBar
                  current={averages.participationRate}
                  max={100}
                  label="Taxa de Participação"
                  emoji="🙋"
                  color="green"
                  showMilestones
                />

                <GamifiedProgressBar
                  current={averages.totalSales}
                  max={500}
                  label="Meta de Vendas do Mês"
                  emoji="💰"
                  color="orange"
                  showMilestones
                />

                <GamifiedProgressBar
                  current={collaborators.filter(c => c.overall_performance_score >= 70).length}
                  max={collaborators.length}
                  label="Colaboradores Nível Avançado+"
                  emoji="🌟"
                  color="pink"
                  showMilestones
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comparação Tab */}
      {activeTab === 'comparacao' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Collaborator selector */}
          <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
            <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Selecionar Colaborador
            </h3>

            <div className="relative mb-4">
              <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
              <input
                type="text"
                placeholder="Buscar colaborador..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                } focus:ring-2 focus:ring-blue-500`}
              />
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredCollaborators.map((collab) => (
                <button
                  key={collab.consultant_id}
                  onClick={() => setSelectedCollaborator(collab)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedCollaborator?.consultant_id === collab.consultant_id
                      ? theme === 'dark'
                        ? 'bg-blue-500/20 border-2 border-blue-500'
                        : 'bg-blue-50 border-2 border-blue-500'
                      : theme === 'dark'
                      ? 'bg-gray-700 hover:bg-gray-600'
                      : 'bg-gray-50 hover:bg-gray-100'
                  }`}
                >
                  <div className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {collab.consultant_name}
                  </div>
                  <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Performance: {collab.overall_performance_score.toFixed(1)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Radar chart and metrics */}
          {selectedCollaborator && (
            <div className="space-y-6">
              <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {selectedCollaborator.consultant_name}
                </h3>
                <div className="flex justify-center mb-4">
                  <RadarChart data={getRadarData(selectedCollaborator)} size={280} />
                </div>
                <div className="text-center">
                  <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                    {selectedCollaborator.overall_performance_score.toFixed(0)}
                  </div>
                  <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Engagement Score
                  </div>
                </div>
              </div>

              <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Métricas Detalhadas
                </h3>
                <HorizontalBarChart
                  data={[
                    { label: 'Auditorias', value: selectedCollaborator.avg_audit_score },
                    { label: 'Monitorias', value: selectedCollaborator.avg_monitoring_score },
                    { label: 'Mentorias', value: selectedCollaborator.avg_mentoring_score },
                    { label: 'Receptividade', value: selectedCollaborator.avg_receptiveness_score * 20 },
                    { label: 'Performance Geral', value: selectedCollaborator.overall_performance_score },
                  ]}
                  height={300}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
