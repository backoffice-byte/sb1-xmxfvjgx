import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import {
  TrendingUp,
  Users,
  Target,
  Award,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Briefcase,
  DollarSign,
  BarChart3,
  Heart,
  MessageSquare,
  RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface DepartmentMetrics {
  department: string;
  departmentName: string;
  totalMetrics: number;
  onTarget: number;
  offTarget: number;
  attention: number;
  healthScore: number;
  icon: string;
  color: string;
}

const DEPARTMENT_INFO: Record<string, { name: string; icon: any; color: string; emoji: string }> = {
  'Comercial': { name: 'Comercial', icon: TrendingUp, color: '#3b82f6', emoji: '💼' },
  'Qualidade (QA)': { name: 'Qualidade (QA)', icon: Award, color: '#8b5cf6', emoji: '✅' },
  'CRM / Governança': { name: 'CRM / Governança', icon: BarChart3, color: '#06b6d4', emoji: '📊' },
  'Dados (BI / RevOps)': { name: 'Dados (BI / RevOps)', icon: Target, color: '#10b981', emoji: '📈' },
  'Financeiro': { name: 'Financeiro', icon: DollarSign, color: '#f59e0b', emoji: '💰' },
  'Fiscal': { name: 'Fiscal', icon: Briefcase, color: '#ef4444', emoji: '📋' },
  'Departamento Pessoal': { name: 'Departamento Pessoal', icon: Users, color: '#ec4899', emoji: '👥' },
  'Gente & Cultura': { name: 'Gente & Cultura', icon: Heart, color: '#a855f7', emoji: '❤️' },
  'Marketing': { name: 'Marketing', icon: MessageSquare, color: '#14b8a6', emoji: '📣' }
};

export function IndicadoresAreas() {
  const { theme } = useTheme();
  const [departmentMetrics, setDepartmentMetrics] = useState<DepartmentMetrics[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDepartmentMetrics();
  }, []);

  const loadDepartmentMetrics = async () => {
    setLoading(true);
    try {
      const { data: metrics, error } = await supabase
        .from('metrics')
        .select('*')
        .eq('is_active', true);

      if (error) throw error;

      const departmentGroups: Record<string, any[]> = {};
      metrics?.forEach(metric => {
        const dept = metric.department || 'Outros';
        if (!departmentGroups[dept]) {
          departmentGroups[dept] = [];
        }
        departmentGroups[dept].push(metric);
      });

      const deptMetrics: DepartmentMetrics[] = Object.entries(departmentGroups).map(([dept, deptMetrics]) => {
        const onTarget = deptMetrics.filter(m => m.status === 'dentro_meta').length;
        const offTarget = deptMetrics.filter(m => m.status === 'fora_meta').length;
        const attention = deptMetrics.filter(m => m.status === 'atencao').length;
        const total = deptMetrics.length;
        const healthScore = total > 0 ? Math.round((onTarget / total) * 100) : 0;

        const deptInfo = DEPARTMENT_INFO[dept] || {
          name: dept,
          icon: Target,
          color: '#6b7280',
          emoji: '📁'
        };

        return {
          department: dept,
          departmentName: deptInfo.name,
          totalMetrics: total,
          onTarget,
          offTarget,
          attention,
          healthScore,
          icon: deptInfo.emoji,
          color: deptInfo.color
        };
      });

      deptMetrics.sort((a, b) => b.healthScore - a.healthScore);
      setDepartmentMetrics(deptMetrics);
    } catch (error) {
      console.error('Erro ao carregar métricas por área:', error);
    } finally {
      setLoading(false);
    }
  };

  const overallMetrics = departmentMetrics.reduce(
    (acc, dept) => ({
      total: acc.total + dept.totalMetrics,
      onTarget: acc.onTarget + dept.onTarget,
      offTarget: acc.offTarget + dept.offTarget,
      attention: acc.attention + dept.attention
    }),
    { total: 0, onTarget: 0, offTarget: 0, attention: 0 }
  );

  const overallHealth = overallMetrics.total > 0
    ? Math.round((overallMetrics.onTarget / overallMetrics.total) * 100)
    : 0;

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
              Indicadores por Área
            </h1>
            <p className={`mt-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              Visão consolidada de performance por departamento
            </p>
          </div>
          <button
            onClick={loadDepartmentMetrics}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              theme === 'dark'
                ? 'border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10'
                : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RefreshCw className="h-4 w-4" />
            Atualizar
          </button>
        </div>

        <div
          className={`rounded-3xl p-8 mb-8 text-white`}
          style={{
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-1">
              <p className="text-white/70 text-sm font-medium uppercase tracking-wide mb-2">
                Saúde Geral
              </p>
              <div className="flex items-end gap-2">
                <span className="text-6xl font-bold">{overallHealth}</span>
                <span className="text-2xl font-medium mb-2">%</span>
              </div>
              <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-white rounded-full transition-all"
                  style={{ width: `${overallHealth}%` }}
                />
              </div>
            </div>

            <div className="md:col-span-3 grid grid-cols-3 gap-4">
              <div className="bg-white/10 backdrop-blur rounded-2xl p-6 text-center">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-emerald-300" />
                <p className="text-3xl font-bold">{overallMetrics.onTarget}</p>
                <p className="text-white/70 text-sm">Na Meta</p>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-2xl p-6 text-center">
                <Clock className="h-8 w-8 mx-auto mb-2 text-amber-300" />
                <p className="text-3xl font-bold">{overallMetrics.attention}</p>
                <p className="text-white/70 text-sm">Atenção</p>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-2xl p-6 text-center">
                <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-red-300" />
                <p className="text-3xl font-bold">{overallMetrics.offTarget}</p>
                <p className="text-white/70 text-sm">Fora da Meta</p>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-cyan-500 mb-3" />
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Carregando métricas das áreas...
            </p>
          </div>
        ) : departmentMetrics.length === 0 ? (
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
              Nenhuma área encontrada
            </h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Cadastre métricas para começar a visualizar os indicadores
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {departmentMetrics.map((dept) => {
              const DeptIcon = DEPARTMENT_INFO[dept.department]?.icon || Target;

              return (
                <div
                  key={dept.department}
                  className={`rounded-2xl border p-6 hover:shadow-lg transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 hover:border-cyan-500/40'
                      : 'bg-white border-slate-100 hover:border-cyan-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl"
                        style={{ backgroundColor: `${dept.color}15` }}
                      >
                        {dept.icon}
                      </div>
                      <div>
                        <h2 className={`text-lg font-semibold ${
                          theme === 'dark' ? 'text-white' : 'text-slate-900'
                        }`}>
                          {dept.departmentName}
                        </h2>
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                        }`}>
                          {dept.totalMetrics} métricas
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className="text-3xl font-bold"
                        style={{ color: dept.color }}
                      >
                        {dept.healthScore}%
                      </div>
                      <p className={`text-xs ${
                        theme === 'dark' ? 'text-gray-500' : 'text-slate-500'
                      }`}>
                        Saúde
                      </p>
                    </div>
                  </div>

                  <div className={`mb-4 h-3 rounded-full overflow-hidden ${
                    theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'
                  }`}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${dept.healthScore}%`,
                        backgroundColor: dept.color
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className={`p-4 rounded-xl text-center ${
                      theme === 'dark' ? 'bg-emerald-500/10' : 'bg-emerald-50'
                    }`}>
                      <CheckCircle2 className={`h-5 w-5 mx-auto mb-1 ${
                        theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
                      }`} />
                      <div className={`text-xl font-bold ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>
                        {dept.onTarget}
                      </div>
                      <div className={`text-xs ${
                        theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
                      }`}>
                        Na Meta
                      </div>
                    </div>

                    <div className={`p-4 rounded-xl text-center ${
                      theme === 'dark' ? 'bg-amber-500/10' : 'bg-amber-50'
                    }`}>
                      <Clock className={`h-5 w-5 mx-auto mb-1 ${
                        theme === 'dark' ? 'text-amber-400' : 'text-amber-600'
                      }`} />
                      <div className={`text-xl font-bold ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>
                        {dept.attention}
                      </div>
                      <div className={`text-xs ${
                        theme === 'dark' ? 'text-amber-400' : 'text-amber-700'
                      }`}>
                        Atenção
                      </div>
                    </div>

                    <div className={`p-4 rounded-xl text-center ${
                      theme === 'dark' ? 'bg-red-500/10' : 'bg-red-50'
                    }`}>
                      <AlertTriangle className={`h-5 w-5 mx-auto mb-1 ${
                        theme === 'dark' ? 'text-red-400' : 'text-red-600'
                      }`} />
                      <div className={`text-xl font-bold ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>
                        {dept.offTarget}
                      </div>
                      <div className={`text-xs ${
                        theme === 'dark' ? 'text-red-400' : 'text-red-700'
                      }`}>
                        Fora
                      </div>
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
