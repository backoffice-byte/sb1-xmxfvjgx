import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import {
  BarChart3,
  TrendingUp,
  Users,
  Target,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Plus,
  ArrowRight,
  Award,
  FileText,
  ChevronRight,
  Activity
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MetricData {
  id: string;
  name: string;
  department: string;
  status: string;
  current_value: number;
  target_value: number;
  category: string;
}

interface DepartmentData {
  name: string;
  icon: string;
  color: string;
  total: number;
  ok: number;
  attention: number;
  critical: number;
  health: number;
}

const DEPARTMENT_CONFIG: Record<string, { icon: string; color: string; bgColor: string }> = {
  'Comercial': { icon: '💼', color: '#3b82f6', bgColor: '#dbeafe' },
  'Qualidade (QA)': { icon: '✅', color: '#8b5cf6', bgColor: '#ede9fe' },
  'CRM / Governança': { icon: '🔄', color: '#06b6d4', bgColor: '#cffafe' },
  'Dados (BI / RevOps)': { icon: '📊', color: '#10b981', bgColor: '#d1fae5' }
};

export function Indicadores() {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [actionPlans, setActionPlans] = useState<any[]>([]);

  useEffect(() => {
    loadGovernanceData();
  }, []);

  const loadGovernanceData = async () => {
    setLoading(true);
    try {
      const [metricsRes, plansRes] = await Promise.all([
        supabase.from('metrics').select('*').eq('is_active', true),
        supabase.from('action_plans').select('*').eq('status', 'em_andamento').limit(3)
      ]);

      if (metricsRes.error) throw metricsRes.error;

      const metricsData = metricsRes.data || [];
      setMetrics(metricsData);
      setActionPlans(plansRes.data || []);

      const deptGroups: Record<string, MetricData[]> = {};
      metricsData.forEach(m => {
        const dept = m.department || 'Outros';
        if (!deptGroups[dept]) deptGroups[dept] = [];
        deptGroups[dept].push(m);
      });

      const deptData: DepartmentData[] = Object.entries(deptGroups).map(([dept, deptMetrics]) => {
        const ok = deptMetrics.filter(m => m.status === 'dentro_meta').length;
        const attention = deptMetrics.filter(m => m.status === 'atencao').length;
        const critical = deptMetrics.filter(m => m.status === 'fora_meta').length;
        const total = deptMetrics.length;
        const health = total > 0 ? Math.round((ok / total) * 100) : 0;

        const config = DEPARTMENT_CONFIG[dept] || { icon: '📁', color: '#64748b', bgColor: '#f1f5f9' };

        return {
          name: dept,
          icon: config.icon,
          color: config.color,
          total,
          ok,
          attention,
          critical,
          health
        };
      });

      setDepartments(deptData);
    } catch (error) {
      console.error('Erro ao carregar dados de governança:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalKPIs = metrics.length;
  const totalMetas = departments.reduce((sum, d) => sum + d.total, 0);
  const criticalAnalysis = metrics.filter(m => m.status === 'fora_meta').length;
  const totalMetricsCount = departments.reduce((sum, d) => sum + d.total, 0);

  const categoryDistribution = {
    produtividade: metrics.filter(m => m.category === 'produtividade').length,
    qualidade: metrics.filter(m => m.category === 'qualidade').length,
    resultado: metrics.filter(m => m.category === 'resultado').length,
    saude: metrics.filter(m => m.category === 'saude').length
  };

  const criticalMetrics = metrics
    .filter(m => m.status === 'fora_meta')
    .slice(0, 2)
    .map(m => ({
      ...m,
      performance: m.target_value > 0 ? (m.current_value / m.target_value) * 100 : 0
    }));

  const offTargetMetrics = metrics.filter(m => m.status === 'fora_meta').slice(0, 2);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 ${theme === 'dark' ? 'bg-gray-950' : 'bg-slate-50'}`}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Governança Operacional
            </h1>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}`}>
              Visão consolidada dos indicadores de todas as áreas
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadGovernanceData}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                theme === 'dark'
                  ? 'bg-gray-800 text-cyan-400 hover:bg-gray-700 border border-cyan-500/30'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </button>
            <button
              onClick={() => navigate('/indicadores/metricas')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-600 hover:to-blue-600 transition-all text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              Nova Métrica
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className={`p-4 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className={`text-[10px] uppercase font-bold mb-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
            }`}>
              Nº de KPIs
            </div>
            <div className="flex items-center justify-between">
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                {totalKPIs}
              </div>
              <div className="bg-cyan-100 dark:bg-cyan-500/20 p-3 rounded-lg">
                <Target className="h-6 w-6 text-cyan-600 dark:text-cyan-400" />
              </div>
            </div>
          </div>

          <div className={`p-4 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className={`text-[10px] uppercase font-bold mb-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
            }`}>
              Total de Metas
            </div>
            <div className="flex items-center justify-between">
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                {totalMetas}
              </div>
              <div className="bg-rose-100 dark:bg-rose-500/20 p-3 rounded-lg">
                <Award className="h-6 w-6 text-rose-600 dark:text-rose-400" />
              </div>
            </div>
          </div>

          <div className={`p-4 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className={`text-[10px] uppercase font-bold mb-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
            }`}>
              Análise (Crítico)
            </div>
            <div className="flex items-center justify-between">
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                {criticalAnalysis}
              </div>
              <div className="bg-purple-100 dark:bg-purple-500/20 p-3 rounded-lg">
                <BarChart3 className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>

          <div className={`p-4 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className={`text-[10px] uppercase font-bold mb-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
            }`}>
              Total de Métricas
            </div>
            <div className="flex items-center justify-between">
              <div className={`text-3xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                {totalMetricsCount}
              </div>
              <div className="bg-blue-100 dark:bg-blue-500/20 p-3 rounded-lg">
                <Activity className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {departments.map((dept) => (
            <div
              key={dept.name}
              className={`p-5 rounded-xl border ${
                theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
                    style={{ backgroundColor: DEPARTMENT_CONFIG[dept.name]?.bgColor || '#f1f5f9' }}
                  >
                    {dept.icon}
                  </div>
                  <div>
                    <h3 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {dept.name}
                    </h3>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-slate-500'}`}>
                      {dept.total} métricas monitoradas
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/indicadores/areas')}
                  className={`text-xs font-medium flex items-center gap-1 ${
                    theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
                  }`}
                >
                  Ver todas <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}`}>
                    Saúde do Departamento
                  </span>
                  <span className={`text-lg font-bold ${
                    dept.health >= 80 ? 'text-emerald-500' : dept.health >= 50 ? 'text-amber-500' : 'text-rose-500'
                  }`}>
                    {dept.health}%
                  </span>
                </div>

                <div className={`h-2 rounded-full overflow-hidden ${
                  theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'
                }`}>
                  <div
                    className={`h-full rounded-full ${
                      dept.health >= 80 ? 'bg-emerald-500' : dept.health >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${dept.health}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className={`text-center p-3 rounded-lg ${
                    theme === 'dark' ? 'bg-emerald-500/10' : 'bg-emerald-50'
                  }`}>
                    <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
                      {dept.ok}
                    </div>
                    <div className={`text-[10px] font-medium ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'}`}>
                      OK
                    </div>
                  </div>
                  <div className={`text-center p-3 rounded-lg ${
                    theme === 'dark' ? 'bg-amber-500/10' : 'bg-amber-50'
                  }`}>
                    <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>
                      {dept.attention}
                    </div>
                    <div className={`text-[10px] font-medium ${theme === 'dark' ? 'text-amber-400' : 'text-amber-700'}`}>
                      Atenção
                    </div>
                  </div>
                  <div className={`text-center p-3 rounded-lg ${
                    theme === 'dark' ? 'bg-rose-500/10' : 'bg-rose-50'
                  }`}>
                    <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-rose-400' : 'text-rose-600'}`}>
                      {dept.critical}
                    </div>
                    <div className={`text-[10px] font-medium ${theme === 'dark' ? 'text-rose-400' : 'text-rose-700'}`}>
                      Crítico
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`p-6 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center justify-between mb-6">
              <h3 className={`font-semibold flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                <BarChart3 className="h-5 w-5 text-cyan-500" />
                Metas das Métricas
              </h3>
              <button className={`text-xs font-medium ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                Ver mais
              </button>
            </div>
            <div className="space-y-4">
              {departments.slice(0, 3).map((dept) => (
                <div key={dept.name}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-slate-700'}`}>
                      {dept.name}
                    </span>
                    <span className={`text-sm font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                      {dept.ok}/{dept.total}
                    </span>
                  </div>
                  <div className={`h-8 rounded-lg overflow-hidden ${theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'}`}>
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-end px-3 text-white text-xs font-semibold"
                      style={{ width: `${dept.health}%` }}
                    >
                      {dept.health}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`p-6 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center justify-between mb-6">
              <h3 className={`font-semibold flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                <Target className="h-5 w-5 text-cyan-500" />
                Distribuição por Categoria
              </h3>
            </div>
            <div className="flex items-center justify-center h-48">
              <div className="relative w-48 h-48">
                <svg viewBox="0 0 100 100" className="transform -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="20"
                    strokeDasharray={`${(categoryDistribution.produtividade / metrics.length) * 251.2} 251.2`}
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#8b5cf6"
                    strokeWidth="20"
                    strokeDasharray={`${(categoryDistribution.qualidade / metrics.length) * 251.2} 251.2`}
                    strokeDashoffset={`${-((categoryDistribution.produtividade / metrics.length) * 251.2)}`}
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="20"
                    strokeDasharray={`${(categoryDistribution.resultado / metrics.length) * 251.2} 251.2`}
                    strokeDashoffset={`${-(((categoryDistribution.produtividade + categoryDistribution.qualidade) / metrics.length) * 251.2)}`}
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="20"
                    strokeDasharray={`${(categoryDistribution.saude / metrics.length) * 251.2} 251.2`}
                    strokeDashoffset={`${-(((categoryDistribution.produtividade + categoryDistribution.qualidade + categoryDistribution.resultado) / metrics.length) * 251.2)}`}
                  />
                </svg>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}`}>
                  Produtividade
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-500" />
                <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}`}>
                  Qualidade
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}`}>
                  Resultado
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}`}>
                  Saúde
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`p-6 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-rose-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center justify-between mb-6">
              <h3 className={`font-semibold flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                <AlertTriangle className="h-5 w-5 text-rose-500" />
                Métricas Críticas
              </h3>
              <span className={`text-xs px-2 py-1 rounded-full ${
                theme === 'dark' ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-50 text-rose-600'
              }`}>
                Requerem atenção urgente
              </span>
            </div>
            <div className="space-y-4">
              {criticalMetrics.length > 0 ? (
                criticalMetrics.map((metric) => (
                  <div key={metric.id} className={`p-4 rounded-lg border ${
                    theme === 'dark' ? 'bg-rose-500/5 border-rose-500/20' : 'bg-rose-50 border-rose-100'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-medium text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {metric.name}
                      </span>
                      <span className={`text-lg font-bold ${theme === 'dark' ? 'text-rose-400' : 'text-rose-600'}`}>
                        {Math.round(metric.performance)}%
                      </span>
                    </div>
                    <div className={`text-xs mb-2 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}`}>
                      Meta: {metric.target_value} | Atual: {metric.current_value}
                    </div>
                    <div className={`h-2 rounded-full overflow-hidden ${
                      theme === 'dark' ? 'bg-gray-800' : 'bg-slate-200'
                    }`}>
                      <div
                        className="h-full bg-rose-500"
                        style={{ width: `${Math.min(metric.performance, 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-400 text-sm">
                  Nenhuma métrica crítica no momento
                </div>
              )}
            </div>
          </div>

          <div className={`p-6 rounded-xl border ${
            theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center justify-between mb-6">
              <h3 className={`font-semibold flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                <FileText className="h-5 w-5 text-blue-500" />
                Planos de Ação Ativos
              </h3>
              <button
                onClick={() => navigate('/indicadores/planos')}
                className={`text-xs font-medium ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}
              >
                Ver todos
              </button>
            </div>
            <div className="space-y-3">
              {actionPlans.length > 0 ? (
                actionPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`p-4 rounded-lg border ${
                      theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className={`font-medium text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {plan.title}
                      </h4>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        plan.priority === 'alta' || plan.priority === 'critica'
                          ? theme === 'dark' ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-50 text-rose-600'
                          : theme === 'dark' ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {plan.priority}
                      </span>
                    </div>
                    <p className={`text-xs mb-2 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}`}>
                      {plan.metric_name || 'Plano geral'}
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <span className={theme === 'dark' ? 'text-gray-500' : 'text-slate-500'}>
                        Prazo: {plan.deadline ? new Date(plan.deadline).toLocaleDateString() : 'Não definido'}
                      </span>
                      <button className={`font-medium ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                        Detalhes <ArrowRight className="inline h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-400 text-sm">
                  Nenhum plano de ação ativo
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`p-6 rounded-xl border ${
          theme === 'dark' ? 'bg-gray-900 border-cyan-500/20' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h3 className={`font-semibold flex items-center gap-2 ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>
              <TrendingUp className="h-5 w-5 text-amber-500" />
              Métricas Fora de Meta
            </h3>
            <button
              onClick={() => navigate('/indicadores/metricas')}
              className={`text-xs font-medium ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}
            >
              Ver todas
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offTargetMetrics.length > 0 ? (
              offTargetMetrics.map((metric) => (
                <div
                  key={metric.id}
                  className={`p-4 rounded-lg border ${
                    theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className={`font-medium text-sm mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {metric.name}
                      </h4>
                      <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}`}>
                        {metric.department}
                      </p>
                    </div>
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                  </div>
                  <div className="flex items-center gap-4">
                    <div>
                      <p className={`text-[10px] ${theme === 'dark' ? 'text-gray-500' : 'text-slate-400'}`}>
                        Atual
                      </p>
                      <p className={`text-lg font-bold ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`}>
                        {metric.current_value}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                    <div>
                      <p className={`text-[10px] ${theme === 'dark' ? 'text-gray-500' : 'text-slate-400'}`}>
                        Meta
                      </p>
                      <p className={`text-lg font-bold ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
                        {metric.target_value}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-2 text-center py-8 text-slate-400 text-sm">
                Todas as métricas estão dentro da meta
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
