import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { TrendingUp, TrendingDown, Award, AlertTriangle, Calendar, Users } from 'lucide-react';
import { BarChart } from '../BarChart';
import { LineChart } from '../LineChart';

interface DashboardStats {
  totalEvaluations: number;
  averageScore: number;
  approvalRate: number;
  criticalFailureRate: number;
  topPerformers: Array<{ name: string; score: number }>;
  evaluationsByMonth: Array<{ month: string; count: number; avgScore: number }>;
  evaluationsByInstitution: Array<{ institution: string; count: number; avgScore: number }>;
}

interface MonitoringDashboardProps {
  filters?: {
    startDate?: string;
    endDate?: string;
    institution?: string;
    product?: string;
    consultantId?: string;
  };
}

export default function MonitoringDashboard({ filters = {} }: MonitoringDashboardProps) {
  const [stats, setStats] = useState<DashboardStats>({
    totalEvaluations: 0,
    averageScore: 0,
    approvalRate: 0,
    criticalFailureRate: 0,
    topPerformers: [],
    evaluationsByMonth: [],
    evaluationsByInstitution: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [filters]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('monitoring_evaluations')
        .select(`
          id,
          evaluation_date,
          total_score,
          max_possible_score,
          final_percentage,
          has_critical_failure,
          status,
          consultant_id,
          form_id
        `);

      if (filters.startDate) {
        query = query.gte('evaluation_date', filters.startDate);
      }
      if (filters.endDate) {
        query = query.lte('evaluation_date', filters.endDate);
      }
      if (filters.consultantId) {
        query = query.eq('consultant_id', filters.consultantId);
      }

      const { data: evaluations, error } = await query;

      if (error) throw error;

      if (!evaluations || evaluations.length === 0) {
        setStats({
          totalEvaluations: 0,
          averageScore: 0,
          approvalRate: 0,
          criticalFailureRate: 0,
          topPerformers: [],
          evaluationsByMonth: [],
          evaluationsByInstitution: []
        });
        setLoading(false);
        return;
      }

      const consultantIds = [...new Set(evaluations.map(e => e.consultant_id).filter(Boolean))];
      const formIds = [...new Set(evaluations.map(e => e.form_id).filter(Boolean))];

      const [consultantsData, formsData] = await Promise.all([
        consultantIds.length > 0
          ? supabase.from('consultants').select('id, profile:profile_id(full_name)').in('id', consultantIds)
          : Promise.resolve({ data: [] }),
        formIds.length > 0
          ? supabase.from('monitoring_forms').select('id, institution, product').in('id', formIds)
          : Promise.resolve({ data: [] })
      ]);

      const consultantsMap = new Map(
        consultantsData.data?.map(c => [c.id, (c as any).profile?.full_name || 'N/A'])
      );
      const formsMap = new Map(
        formsData.data?.map(f => [f.id, { institution: f.institution, product: f.product }])
      );

      let filteredEvaluations = evaluations;
      if (filters.institution) {
        filteredEvaluations = filteredEvaluations.filter(e => {
          const form = formsMap.get(e.form_id);
          return form?.institution === filters.institution;
        });
      }
      if (filters.product) {
        filteredEvaluations = filteredEvaluations.filter(e => {
          const form = formsMap.get(e.form_id);
          return form?.product === filters.product;
        });
      }

      const totalEvaluations = filteredEvaluations.length;
      const averageScore = filteredEvaluations.reduce((sum, e) => sum + Number(e.final_percentage), 0) / totalEvaluations;
      const approvedCount = filteredEvaluations.filter(e => e.status === 'aprovado').length;
      const approvalRate = (approvedCount / totalEvaluations) * 100;
      const criticalFailureCount = filteredEvaluations.filter(e => e.has_critical_failure).length;
      const criticalFailureRate = (criticalFailureCount / totalEvaluations) * 100;

      const consultantScores = new Map<string, { scores: number[]; name: string }>();
      filteredEvaluations.forEach(e => {
        if (!e.consultant_id) return;
        if (!consultantScores.has(e.consultant_id)) {
          consultantScores.set(e.consultant_id, {
            scores: [],
            name: consultantsMap.get(e.consultant_id) || 'N/A'
          });
        }
        consultantScores.get(e.consultant_id)!.scores.push(Number(e.final_percentage));
      });

      const topPerformers = Array.from(consultantScores.entries())
        .map(([_, data]) => ({
          name: data.name,
          score: data.scores.reduce((sum, s) => sum + s, 0) / data.scores.length
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      const monthlyData = new Map<string, { count: number; totalScore: number }>();
      filteredEvaluations.forEach(e => {
        const month = new Date(e.evaluation_date).toLocaleDateString('pt-BR', { year: 'numeric', month: 'short' });
        if (!monthlyData.has(month)) {
          monthlyData.set(month, { count: 0, totalScore: 0 });
        }
        const data = monthlyData.get(month)!;
        data.count++;
        data.totalScore += Number(e.final_percentage);
      });

      const evaluationsByMonth = Array.from(monthlyData.entries())
        .map(([month, data]) => ({
          month,
          count: data.count,
          avgScore: data.totalScore / data.count
        }))
        .sort((a, b) => a.month.localeCompare(b.month));

      const institutionData = new Map<string, { count: number; totalScore: number }>();
      filteredEvaluations.forEach(e => {
        const form = formsMap.get(e.form_id);
        const institution = form?.institution || 'N/A';
        if (!institutionData.has(institution)) {
          institutionData.set(institution, { count: 0, totalScore: 0 });
        }
        const data = institutionData.get(institution)!;
        data.count++;
        data.totalScore += Number(e.final_percentage);
      });

      const evaluationsByInstitution = Array.from(institutionData.entries())
        .map(([institution, data]) => ({
          institution,
          count: data.count,
          avgScore: data.totalScore / data.count
        }));

      setStats({
        totalEvaluations,
        averageScore,
        approvalRate,
        criticalFailureRate,
        topPerformers,
        evaluationsByMonth,
        evaluationsByInstitution
      });
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500 dark:text-gray-400">Carregando estatísticas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total de Avaliações</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats.totalEvaluations}</p>
            </div>
            <Calendar className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Média Geral</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {stats.averageScore.toFixed(1)}%
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-green-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Taxa de Aprovação</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {stats.approvalRate.toFixed(1)}%
              </p>
            </div>
            <Award className="w-12 h-12 text-yellow-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Falhas Críticas</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {stats.criticalFailureRate.toFixed(1)}%
              </p>
            </div>
            <AlertTriangle className="w-12 h-12 text-red-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Evolução Mensal
          </h3>
          {stats.evaluationsByMonth.length > 0 ? (
            <LineChart
              data={stats.evaluationsByMonth.map(m => ({
                label: m.month,
                value: m.avgScore
              }))}
            />
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">Sem dados disponíveis</p>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Award className="w-5 h-5" />
            Por Instituição
          </h3>
          {stats.evaluationsByInstitution.length > 0 ? (
            <BarChart
              data={stats.evaluationsByInstitution.map(i => ({
                label: i.institution,
                value: i.avgScore,
                color: 'rgb(34, 197, 94)'
              }))}
            />
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">Sem dados disponíveis</p>
          )}
        </div>
      </div>

      {stats.topPerformers.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Top 10 Colaboradores
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Posição</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Nome</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Média</th>
                </tr>
              </thead>
              <tbody>
                {stats.topPerformers.map((performer, index) => (
                  <tr key={index} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        index === 0 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                        index === 1 ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200' :
                        index === 2 ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' :
                        'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                      }`}>
                        {index + 1}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-900 dark:text-white">{performer.name}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        {performer.score.toFixed(1)}%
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
  );
}
