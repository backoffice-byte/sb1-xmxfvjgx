import { useState, useEffect } from 'react';
import { ClipboardCheck, Plus, BarChart3, List, Eye, Trash2, Calendar, User, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { ExportButton } from '../components/ExportButton';
import EvaluationForm from '../components/monitoring/EvaluationForm';
import MonitoringDashboard from '../components/monitoring/MonitoringDashboard';

interface Evaluation {
  id: string;
  evaluation_date: string;
  consultant_name: string;
  evaluator_name: string;
  total_score: number;
  final_percentage: number;
  has_critical_failure: boolean;
  status: string;
  form_name: string;
  notes?: string;
  automatic_message?: string;
  max_possible_score: number;
}

export default function Monitoria() {
  const { profile } = useAuth();
  const { selectedProduct } = useProduct();
  const [activeTab, setActiveTab] = useState<'new' | 'history' | 'dashboard'>('dashboard');
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvaluation, setSelectedEvaluation] = useState<Evaluation | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    institution: '',
    product: '',
    consultantId: ''
  });

  useEffect(() => {
    loadEvaluations();
  }, [selectedProduct]);

  const loadEvaluations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('monitoring_evaluations')
        .select(`
          id,
          evaluation_date,
          total_score,
          final_percentage,
          has_critical_failure,
          status,
          notes,
          automatic_message,
          max_possible_score,
          consultant_id,
          evaluator_id,
          form_id
        `)
        .order('evaluation_date', { ascending: false });

      if (error) throw error;

      const consultantIds = [...new Set(data?.map(e => e.consultant_id).filter(Boolean))] as string[];
      const evaluatorIds = [...new Set(data?.map(e => e.evaluator_id).filter(Boolean))] as string[];
      const formIds = [...new Set(data?.map(e => e.form_id).filter(Boolean))] as string[];

      const [consultantsData, evaluatorsData, formsData] = await Promise.all([
        consultantIds.length > 0
          ? supabase.from('consultants').select('id, profile:profile_id(full_name)').in('id', consultantIds)
          : Promise.resolve({ data: [] }),
        evaluatorIds.length > 0
          ? supabase.from('profiles').select('id, full_name').in('id', evaluatorIds)
          : Promise.resolve({ data: [] }),
        formIds.length > 0
          ? supabase.from('monitoring_forms').select('id, form_name').in('id', formIds)
          : Promise.resolve({ data: [] })
      ]);

      const consultantsMap = new Map(consultantsData.data?.map(c => [c.id, (c as any).profile?.full_name || 'N/A']));
      const evaluatorsMap = new Map(evaluatorsData.data?.map(e => [e.id, e.full_name]));
      const formsMap = new Map(formsData.data?.map(f => [f.id, f.form_name]));

      const formattedEvaluations = (data || []).map((evaluation: any) => ({
        id: evaluation.id,
        evaluation_date: evaluation.evaluation_date,
        consultant_name: consultantsMap.get(evaluation.consultant_id) || 'N/A',
        evaluator_name: evaluatorsMap.get(evaluation.evaluator_id) || 'N/A',
        total_score: evaluation.total_score,
        final_percentage: evaluation.final_percentage,
        has_critical_failure: evaluation.has_critical_failure,
        status: evaluation.status,
        form_name: formsMap.get(evaluation.form_id) || 'N/A',
        notes: evaluation.notes,
        automatic_message: evaluation.automatic_message,
        max_possible_score: evaluation.max_possible_score
      }));

      setEvaluations(formattedEvaluations);
    } catch (error) {
      console.error('Erro ao carregar avaliações:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvaluation = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta avaliação?')) return;

    try {
      const { error } = await supabase
        .from('monitoring_evaluations')
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Avaliação excluída com sucesso!');
      loadEvaluations();
    } catch (error) {
      console.error('Erro ao excluir avaliação:', error);
      alert('Erro ao excluir avaliação.');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      aprovado: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      reprovado: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      em_revisao: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
    };
    return styles[status as keyof typeof styles] || styles.em_revisao;
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600 dark:text-green-400';
    if (percentage >= 70) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Monitoria de Qualidade</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">Sistema de avaliação de atendimento</p>
          </div>
        </div>
        {activeTab === 'history' && (
          <ExportButton
            data={evaluations}
            filename="monitorias"
            sheetName="Avaliações"
          />
        )}
      </div>

      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-4">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`pb-4 px-2 border-b-2 font-medium text-sm transition-colors flex items-center gap-2 ${
              activeTab === 'dashboard'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('new')}
            className={`pb-4 px-2 border-b-2 font-medium text-sm transition-colors flex items-center gap-2 ${
              activeTab === 'new'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            Nova Avaliação
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-4 px-2 border-b-2 font-medium text-sm transition-colors flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <List className="w-4 h-4" />
            Histórico ({evaluations.length})
          </button>
        </nav>
      </div>

      {activeTab === 'dashboard' && (
        <MonitoringDashboard filters={filters} />
      )}

      {activeTab === 'new' && (
        <EvaluationForm onSaved={() => {
          loadEvaluations();
          setActiveTab('history');
        }} />
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">Carregando avaliações...</p>
            </div>
          ) : evaluations.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <ClipboardCheck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-4">Nenhuma avaliação registrada ainda</p>
              <button
                onClick={() => setActiveTab('new')}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Criar primeira avaliação
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Data
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Consultor
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Avaliador
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Formulário
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Nota
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        %
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Status
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {evaluations.map((evaluation) => (
                      <tr
                        key={evaluation.id}
                        className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                          {new Date(evaluation.evaluation_date).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                          {evaluation.consultant_name}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {evaluation.evaluator_name}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                          {evaluation.form_name}
                        </td>
                        <td className="py-3 px-4 text-center text-sm">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {evaluation.total_score.toFixed(1)} / {evaluation.max_possible_score.toFixed(1)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center text-sm">
                          <span className={`font-bold ${getScoreColor(evaluation.final_percentage)}`}>
                            {evaluation.final_percentage.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(evaluation.status)}`}>
                            {evaluation.status.replace('_', ' ').toUpperCase()}
                            {evaluation.has_critical_failure && ' ⚠️'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => {
                                setSelectedEvaluation(evaluation);
                                setShowDetails(true);
                              }}
                              className="p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded transition-colors"
                              title="Ver detalhes"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteEvaluation(evaluation.id)}
                              className="p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 rounded transition-colors"
                              title="Excluir"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {showDetails && selectedEvaluation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Detalhes da Avaliação</h2>
                <button
                  onClick={() => setShowDetails(false)}
                  className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                >
                  <Eye className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Data
                  </label>
                  <p className="text-gray-900 dark:text-white">
                    {new Date(selectedEvaluation.evaluation_date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <User className="w-4 h-4 inline mr-1" />
                    Consultor
                  </label>
                  <p className="text-gray-900 dark:text-white">{selectedEvaluation.consultant_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <User className="w-4 h-4 inline mr-1" />
                    Avaliador
                  </label>
                  <p className="text-gray-900 dark:text-white">{selectedEvaluation.evaluator_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <FileText className="w-4 h-4 inline mr-1" />
                    Formulário
                  </label>
                  <p className="text-gray-900 dark:text-white">{selectedEvaluation.form_name}</p>
                </div>
              </div>

              <div className={`border-2 rounded-lg p-4 ${
                selectedEvaluation.has_critical_failure
                  ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
                  : selectedEvaluation.final_percentage >= 80
                  ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800'
                  : 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800'
              }`}>
                <div className="grid grid-cols-3 gap-4 mb-3">
                  <div>
                    <p className="text-sm font-medium opacity-75">Pontuação</p>
                    <p className="text-xl font-bold">
                      {selectedEvaluation.total_score.toFixed(1)} / {selectedEvaluation.max_possible_score.toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium opacity-75">Percentual</p>
                    <p className="text-xl font-bold">{selectedEvaluation.final_percentage.toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium opacity-75">Status</p>
                    <p className="text-xl font-bold capitalize">{selectedEvaluation.status.replace('_', ' ')}</p>
                  </div>
                </div>
                {selectedEvaluation.automatic_message && (
                  <div className="pt-3 border-t border-current">
                    <p className="font-medium">{selectedEvaluation.automatic_message}</p>
                  </div>
                )}
              </div>

              {selectedEvaluation.notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Observações
                  </label>
                  <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{selectedEvaluation.notes}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setShowDetails(false)}
                className="w-full px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
