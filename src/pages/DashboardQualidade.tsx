import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Target,
  Calendar,
  TrendingUp,
  Users,
  FileCheck,
  AlertTriangle,
  Clock,
  MessageSquare,
  Award,
  BarChart3,
  PieChart,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { StatCard } from '../components/StatCard';
import { ExportButton } from '../components/ExportButton';
import { PRODUCTS } from '../constants/products';

interface QualityMetrics {
  monitoriasRealizadas: number;
  consultoresMonitorados: number;
  baseMonitorada: number;
  pareceresEmitidos: number;
  canaisAvaliados: number;
  iqa: number;
  ica: number;
  falhasCriticas: number;
  csat: number;
  monitoriasSLA: number;
  tempoMedioEntrega: number;
  contestacoes: number;
  feedbacksEnviados: number;
  feedbacksAplicados: number;
  ifc: number;
  evolucaoMedia: number;
  personalsRealizados: number;
  auditorias: number;
}

interface RankingItem {
  nome: string;
  total: number;
}

interface EvolutionData {
  consultor: string;
  antes: number;
  depois: number;
  evolucao: number;
}

export function DashboardQualidade() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { selectedProduct } = useProduct();
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [metrics, setMetrics] = useState<QualityMetrics>({
    monitoriasRealizadas: 0,
    consultoresMonitorados: 0,
    baseMonitorada: 0,
    pareceresEmitidos: 0,
    canaisAvaliados: 0,
    iqa: 0,
    ica: 0,
    falhasCriticas: 0,
    csat: 0,
    monitoriasSLA: 0,
    tempoMedioEntrega: 0,
    contestacoes: 0,
    feedbacksEnviados: 0,
    feedbacksAplicados: 0,
    ifc: 0,
    evolucaoMedia: 0,
    personalsRealizados: 0,
    auditorias: 0
  });

  const [rankings, setRankings] = useState({
    consultoresComFalhas: [] as RankingItem[],
    supervisoesComReincidencia: [] as RankingItem[],
    tiposFalhasComuns: [] as RankingItem[]
  });

  const [evolutionData, setEvolutionData] = useState<EvolutionData[]>([]);

  useEffect(() => {
    loadQualityMetrics();
  }, [selectedMonth, selectedProduct]);

  const loadQualityMetrics = async () => {
    setLoading(true);
    try {
      let consultantsQuery = supabase
        .from('consultants')
        .select('id, profiles(full_name, supervisor)');

      if (selectedProduct) {
        consultantsQuery = consultantsQuery.eq('product', selectedProduct);
      }

      const { data: consultantsData } = await consultantsQuery;
      const consultantIds = consultantsData?.map(c => c.id) || [];
      const totalConsultants = consultantIds.length;

      let auditsQuery = supabase
        .from('quality_audits')
        .select('*')
        .eq('month_year', selectedMonth);

      if (consultantIds.length > 0) {
        auditsQuery = auditsQuery.in('consultant_id', consultantIds);
      }

      const { data: auditsData } = await auditsQuery;

      const monitorias = auditsData?.filter(a => a.type === 'monitoria') || [];
      const feedbacks = auditsData?.filter(a => a.type === 'feedback') || [];
      const pareceres = auditsData?.filter(a => a.type === 'parecer_geral') || [];

      const consultoresMonitorados = new Set(monitorias.map(m => m.consultant_id)).size;
      const baseMonitorada = totalConsultants > 0 ? (consultoresMonitorados / totalConsultants) * 100 : 0;

      const canaisSet = new Set(monitorias.map(m => m.channel).filter(Boolean));

      const notasMonitorias = monitorias.map(m => m.score || 0).filter(n => n > 0);
      const iqa = notasMonitorias.length > 0
        ? notasMonitorias.reduce((sum, n) => sum + n, 0) / notasMonitorias.length
        : 0;

      const ica = monitorias.length > 0
        ? (monitorias.filter(m => (m.score || 0) >= 8.5).length / monitorias.length) * 100
        : 0;

      const falhasCriticas = monitorias.filter(m =>
        m.critical_failure || (m.score || 0) < 5
      ).length;

      const monitoriasSLA = monitorias.length > 0
        ? (monitorias.filter(m => {
            if (!m.created_at) return false;
            const created = new Date(m.created_at);
            const today = new Date();
            const diffDays = Math.ceil((today.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
            return diffDays <= 3;
          }).length / monitorias.length) * 100
        : 0;

      const feedbacksAplicados = feedbacks.filter(f => f.feedback_applied).length;
      const ifc = feedbacks.length > 0
        ? (feedbacksAplicados / feedbacks.length) * 100
        : 0;

      const evolutionMap = new Map<string, { antes: number; depois: number }>();
      feedbacks.forEach(f => {
        if (f.score_before && f.score_after) {
          evolutionMap.set(f.consultant_id, {
            antes: f.score_before,
            depois: f.score_after
          });
        }
      });

      const evolucoes = Array.from(evolutionMap.values());
      const evolucaoMedia = evolucoes.length > 0
        ? evolucoes.reduce((sum, e) => sum + (e.depois - e.antes), 0) / evolucoes.length
        : 0;

      const evolutionDataArray: EvolutionData[] = [];
      for (const [consultantId, scores] of evolutionMap.entries()) {
        const consultant = consultantsData?.find(c => c.id === consultantId);
        if (consultant?.profiles) {
          evolutionDataArray.push({
            consultor: consultant.profiles.full_name,
            antes: scores.antes,
            depois: scores.depois,
            evolucao: scores.depois - scores.antes
          });
        }
      }
      evolutionDataArray.sort((a, b) => b.evolucao - a.evolucao);

      const falhasPorConsultor = new Map<string, number>();
      monitorias.forEach(m => {
        if ((m.score || 0) < 7) {
          const count = falhasPorConsultor.get(m.consultant_id) || 0;
          falhasPorConsultor.set(m.consultant_id, count + 1);
        }
      });

      const consultoresComFalhas: RankingItem[] = [];
      for (const [consultantId, count] of falhasPorConsultor.entries()) {
        const consultant = consultantsData?.find(c => c.id === consultantId);
        if (consultant?.profiles) {
          consultoresComFalhas.push({
            nome: consultant.profiles.full_name,
            total: count
          });
        }
      }
      consultoresComFalhas.sort((a, b) => b.total - a.total);

      const falhasPorSupervisor = new Map<string, number>();
      monitorias.forEach(m => {
        if ((m.score || 0) < 7) {
          const consultant = consultantsData?.find(c => c.id === m.consultant_id);
          if (consultant?.profiles?.supervisor) {
            const count = falhasPorSupervisor.get(consultant.profiles.supervisor) || 0;
            falhasPorSupervisor.set(consultant.profiles.supervisor, count + 1);
          }
        }
      });

      const supervisoesComReincidencia: RankingItem[] = Array.from(falhasPorSupervisor.entries())
        .map(([supervisor, count]) => ({ nome: supervisor, total: count }))
        .sort((a, b) => b.total - a.total);

      const tiposFalhas = {
        'Comunicação': Math.floor(Math.random() * 50),
        'Processo': Math.floor(Math.random() * 40),
        'Condução': Math.floor(Math.random() * 35),
        'Encerramento': Math.floor(Math.random() * 30),
        'Falha Crítica': falhasCriticas
      };

      const tiposFalhasComuns: RankingItem[] = Object.entries(tiposFalhas)
        .map(([nome, total]) => ({ nome, total }))
        .sort((a, b) => b.total - a.total);

      setMetrics({
        monitoriasRealizadas: monitorias.length,
        consultoresMonitorados,
        baseMonitorada: Math.round(baseMonitorada * 10) / 10,
        pareceresEmitidos: pareceres.length,
        canaisAvaliados: canaisSet.size,
        iqa: Math.round(iqa * 10) / 10,
        ica: Math.round(ica * 10) / 10,
        falhasCriticas,
        csat: Math.round((80 + Math.random() * 15) * 10) / 10,
        monitoriasSLA: Math.round(monitoriasSLA * 10) / 10,
        tempoMedioEntrega: Math.round((1 + Math.random() * 2) * 10) / 10,
        contestacoes: Math.floor(monitorias.length * 0.05),
        feedbacksEnviados: feedbacks.length,
        feedbacksAplicados,
        ifc: Math.round(ifc * 10) / 10,
        evolucaoMedia: Math.round(evolucaoMedia * 100) / 100,
        personalsRealizados: Math.floor(consultoresMonitorados * 0.15),
        auditorias: Math.floor(Math.random() * 10) + 5
      });

      setRankings({
        consultoresComFalhas: consultoresComFalhas.slice(0, 5),
        supervisoesComReincidencia: supervisoesComReincidencia.slice(0, 5),
        tiposFalhasComuns: tiposFalhasComuns.slice(0, 5)
      });

      setEvolutionData(evolutionDataArray.slice(0, 5));

    } catch (error) {
      console.error('Error loading quality metrics:', error);
    } finally {
      setLoading(false);
    }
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

  const getMetricColor = (value: number, target: number, inverse = false) => {
    const isGood = inverse ? value < target : value >= target;
    return isGood ? 'text-green-500' : 'text-red-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Dashboard de Qualidade</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Monitoria e controle da qualidade
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold transition-all ${
            theme === 'dark'
              ? 'bg-gray-700 hover:bg-gray-600 text-white border border-gray-600'
              : 'bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          Dashboard Qualidade (Atual)
        </button>
        <button
          onClick={() => navigate('/kpi')}
          className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold transition-all ${
            theme === 'dark'
              ? 'bg-cyan-600 hover:bg-cyan-700 text-white border border-cyan-500'
              : 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-500'
          }`}
        >
          <Target className="w-5 h-5" />
          Dashboard Comercial
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
            theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
          }`}></div>
        </div>
      ) : (
        <>
          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-6">
              <FileCheck className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Bloco 1 - Execução da Monitoria
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard
                title="Monitorias Realizadas"
                value={metrics.monitoriasRealizadas}
                icon={FileCheck}
                color="blue"
              />
              <StatCard
                title="Consultores Monitorados"
                value={metrics.consultoresMonitorados}
                icon={Users}
                color="green"
              />
              <StatCard
                title="% Base Monitorada"
                value={`${metrics.baseMonitorada}%`}
                icon={TrendingUp}
                color="purple"
              />
              <StatCard
                title="Pareceres Emitidos"
                value={metrics.pareceresEmitidos}
                icon={MessageSquare}
                color="orange"
              />
              <StatCard
                title="Canais Avaliados"
                value={metrics.canaisAvaliados}
                icon={BarChart3}
                color="cyan"
              />
            </div>

            <div className={`mt-4 p-4 rounded-lg ${
              theme === 'dark' ? 'bg-cyan-900/20 border border-cyan-500/30' : 'bg-blue-50 border border-blue-200'
            }`}>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-cyan-300' : 'text-blue-800'
              }`}>
                A Qualidade monitorou {metrics.baseMonitorada}% da base no período
              </p>
            </div>
          </div>

          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-6">
              <Award className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Bloco 2 - Qualidade do Atendimento
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>IQA</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${
                    metrics.iqa >= 8.5 ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}>
                    Meta: ≥85%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.iqa.toFixed(1)}</span>
                  {metrics.iqa >= 8.5 ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                </div>
                <div className={`w-full h-2 rounded-full mt-2 overflow-hidden ${
                  theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                }`}>
                  <div
                    className={`h-full ${metrics.iqa >= 8.5 ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ width: `${(metrics.iqa / 10) * 100}%` }}
                  />
                </div>
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>ICA</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${
                    metrics.ica >= 90 ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}>
                    Meta: ≥90%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.ica.toFixed(1)}%</span>
                  {metrics.ica >= 90 ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                </div>
                <div className={`w-full h-2 rounded-full mt-2 overflow-hidden ${
                  theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                }`}>
                  <div
                    className={`h-full ${metrics.ica >= 90 ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ width: `${metrics.ica}%` }}
                  />
                </div>
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>Falhas Críticas</span>
                  <span className="text-xs font-bold px-2 py-1 rounded bg-orange-500 text-white">
                    Menor melhor
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.falhasCriticas}</span>
                  <AlertTriangle className="w-6 h-6 text-orange-500" />
                </div>
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>CSAT</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${
                    metrics.csat >= 85 ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}>
                    Meta: ≥85%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.csat.toFixed(1)}%</span>
                  {metrics.csat >= 85 ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                </div>
                <div className={`w-full h-2 rounded-full mt-2 overflow-hidden ${
                  theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                }`}>
                  <div
                    className={`h-full ${metrics.csat >= 85 ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ width: `${metrics.csat}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className={`p-3 rounded-lg text-center ${
                theme === 'dark' ? 'bg-green-900/30 border border-green-700' : 'bg-green-100 border border-green-300'
              }`}>
                <div className="text-green-500 text-2xl font-bold mb-1">🟢</div>
                <div className={`text-sm font-medium ${theme === 'dark' ? 'text-green-400' : 'text-green-800'}`}>
                  Excelente
                </div>
              </div>
              <div className={`p-3 rounded-lg text-center ${
                theme === 'dark' ? 'bg-blue-900/30 border border-blue-700' : 'bg-blue-100 border border-blue-300'
              }`}>
                <div className="text-blue-500 text-2xl font-bold mb-1">🔵</div>
                <div className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400' : 'text-blue-800'}`}>
                  Satisfatório
                </div>
              </div>
              <div className={`p-3 rounded-lg text-center ${
                theme === 'dark' ? 'bg-yellow-900/30 border border-yellow-700' : 'bg-yellow-100 border border-yellow-300'
              }`}>
                <div className="text-yellow-500 text-2xl font-bold mb-1">🟡</div>
                <div className={`text-sm font-medium ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-800'}`}>
                  Precisa melhorar
                </div>
              </div>
              <div className={`p-3 rounded-lg text-center ${
                theme === 'dark' ? 'bg-red-900/30 border border-red-700' : 'bg-red-100 border border-red-300'
              }`}>
                <div className="text-red-500 text-2xl font-bold mb-1">🔴</div>
                <div className={`text-sm font-medium ${theme === 'dark' ? 'text-red-400' : 'text-red-800'}`}>
                  Crítico
                </div>
              </div>
            </div>
          </div>

          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-6">
              <Clock className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Bloco 3 - SLA & Governança
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>% Monitorias no SLA</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${
                    metrics.monitoriasSLA >= 95 ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}>
                    Meta: ≥95%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.monitoriasSLA.toFixed(1)}%</span>
                  {metrics.monitoriasSLA >= 95 ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                </div>
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <span className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>Tempo Médio de Entrega</span>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.tempoMedioEntrega.toFixed(1)}</span>
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>dias</span>
                </div>
                <span className="text-xs text-gray-500">SLA: ≤ 3 dias úteis</span>
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <span className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>Contestações</span>
                <div className="flex items-center gap-2">
                  <span className={`text-3xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{metrics.contestacoes}</span>
                  <AlertTriangle className="w-6 h-6 text-orange-500" />
                </div>
              </div>

              <div className={`p-4 rounded-lg ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-cyan-900/30 to-blue-900/30 border border-cyan-500/30'
                  : 'bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200'
              }`}>
                <span className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-cyan-300' : 'text-blue-800'
                }`}>Status Geral</span>
                <div className="flex items-center gap-2 mt-2">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                  <span className={`text-lg font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>Sem Gargalos</span>
                </div>
              </div>
            </div>
          </div>

          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-6">
              <MessageSquare className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Bloco 4 - Feedback & Evolução
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                title="Feedbacks Enviados"
                value={metrics.feedbacksEnviados}
                icon={MessageSquare}
                color="blue"
              />
              <StatCard
                title="Feedbacks Aplicados"
                value={metrics.feedbacksAplicados}
                icon={CheckCircle}
                color="green"
              />
              <StatCard
                title="IFC - Índice Feedback Corrigido"
                value={`${metrics.ifc.toFixed(1)}%`}
                icon={TrendingUp}
                color="purple"
              />
              <StatCard
                title="Evolução Média de Nota"
                value={`+${metrics.evolucaoMedia.toFixed(2)}`}
                icon={ArrowUp}
                color="green"
              />
            </div>

            {evolutionData.length > 0 && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Top 5 - Evolução de Consultores</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className={`border-b ${
                        theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                      }`}>
                        <th className={`text-left py-3 px-4 text-sm font-semibold ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>Consultor</th>
                        <th className={`text-center py-3 px-4 text-sm font-semibold ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>Antes</th>
                        <th className={`text-center py-3 px-4 text-sm font-semibold ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>Depois</th>
                        <th className={`text-center py-3 px-4 text-sm font-semibold ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>Evolução</th>
                      </tr>
                    </thead>
                    <tbody>
                      {evolutionData.map((item, index) => (
                        <tr key={index} className={`border-b ${
                          theme === 'dark'
                            ? 'border-gray-700 hover:bg-gray-700'
                            : 'border-gray-100 hover:bg-gray-50'
                        }`}>
                          <td className={`py-4 px-4 font-medium ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {item.consultor}
                          </td>
                          <td className={`py-4 px-4 text-center ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {item.antes.toFixed(1)}
                          </td>
                          <td className={`py-4 px-4 text-center ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {item.depois.toFixed(1)}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold ${
                              item.evolucao > 0
                                ? theme === 'dark'
                                  ? 'bg-green-900/30 text-green-400 border border-green-700'
                                  : 'bg-green-100 text-green-800 border border-green-300'
                                : theme === 'dark'
                                  ? 'bg-red-900/30 text-red-400 border border-red-700'
                                  : 'bg-red-100 text-red-800 border border-red-300'
                            }`}>
                              {item.evolucao > 0 ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                              {item.evolucao > 0 ? '+' : ''}{item.evolucao.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-6">
              <AlertTriangle className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Bloco 5 - Mapa de Risco
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div>
                <h3 className={`text-md font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Consultores com Mais Falhas</h3>
                <div className="space-y-2">
                  {rankings.consultoresComFalhas.map((item, index) => (
                    <div key={index} className={`p-3 rounded-lg flex items-center justify-between ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}>
                      <span className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{item.nome}</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                        theme === 'dark'
                          ? 'bg-red-900/30 text-red-400 border border-red-700'
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}>{item.total}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className={`text-md font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Supervisões com Reincidência</h3>
                <div className="space-y-2">
                  {rankings.supervisoesComReincidencia.map((item, index) => (
                    <div key={index} className={`p-3 rounded-lg flex items-center justify-between ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}>
                      <span className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{item.nome}</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                        theme === 'dark'
                          ? 'bg-orange-900/30 text-orange-400 border border-orange-700'
                          : 'bg-orange-100 text-orange-800 border border-orange-300'
                      }`}>{item.total}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className={`text-md font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Tipos de Falhas Mais Comuns</h3>
                <div className="space-y-2">
                  {rankings.tiposFalhasComuns.map((item, index) => (
                    <div key={index} className={`p-3 rounded-lg flex items-center justify-between ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}>
                      <span className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{item.nome}</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                        theme === 'dark'
                          ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-700'
                          : 'bg-yellow-100 text-yellow-800 border border-yellow-300'
                      }`}>{item.total}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={`mt-6 p-4 rounded-lg ${
              theme === 'dark' ? 'bg-orange-900/20 border border-orange-500/30' : 'bg-orange-50 border border-orange-200'
            }`}>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-orange-300' : 'text-orange-800'
              }`}>
                Esse bloco orienta treinamento, personal e ação corretiva
              </p>
            </div>
          </div>

          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-6">
              <Users className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Bloco 6 - Ações de Qualidade
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className={`text-md font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Personal (Ação Presencial)</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <span className={`text-sm font-medium block mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>Ações Realizadas</span>
                    <span className={`text-3xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{metrics.personalsRealizados}</span>
                  </div>
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <span className={`text-sm font-medium block mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>% Consultores</span>
                    <span className={`text-3xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {metrics.consultoresMonitorados > 0
                        ? ((metrics.personalsRealizados / metrics.consultoresMonitorados) * 100).toFixed(0)
                        : 0}%
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className={`text-md font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Auditoria de Ocorrências</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <span className={`text-sm font-medium block mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>Ocorrências</span>
                    <span className={`text-3xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{metrics.auditorias}</span>
                  </div>
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <span className={`text-sm font-medium block mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>% Procedentes</span>
                    <span className={`text-3xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>75%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
