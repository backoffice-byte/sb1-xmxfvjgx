import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Check, X, AlertTriangle, Save } from 'lucide-react';
import { useCollaborators } from '../../hooks/useCollaborators';

interface Category {
  id: string;
  category_name: string;
  section: string;
  display_order: number;
}

interface Item {
  id: string;
  category_id: string;
  item_name: string;
  description: string;
  detailed_criteria: string;
  weight: number;
  scoring_type: string;
  is_critical: boolean;
  affects_eligibility: boolean;
  display_order: number;
  partial_options?: any;
}

interface MonitoringForm {
  id: string;
  form_name: string;
  institution: string;
  product: string;
  passing_percentage: number;
  automatic_messages: {
    excellent: string;
    good: string;
    needs_improvement: string;
  };
}


interface Score {
  item_id: string;
  score_given?: number;
  notes: string;
  conversation_link?: string;
}

interface EvaluationFormProps {
  onSaved?: () => void;
}

export default function EvaluationForm({ onSaved }: EvaluationFormProps) {
  const { collaborators, loading: loadingCollaborators } = useCollaborators({ filterActive: true });
  const [forms, setForms] = useState<MonitoringForm[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [selectedConsultantId, setSelectedConsultantId] = useState<string>('');
  const [evaluationDate, setEvaluationDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [scores, setScores] = useState<Record<string, Score>>({});
  const [generalNotes, setGeneralNotes] = useState<string>('');
  const [conversationLink, setConversationLink] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    loadForms();
  }, []);

  useEffect(() => {
    if (selectedFormId) {
      loadFormData();
    }
  }, [selectedFormId]);

  const loadForms = async () => {
    const { data } = await supabase
      .from('monitoring_forms')
      .select('*')
      .eq('is_active', true)
      .order('institution', { ascending: true });
    if (data) setForms(data);
  };


  const loadFormData = async () => {
    setLoading(true);
    try {
      const [categoriesRes, itemsRes] = await Promise.all([
        supabase
          .from('monitoring_categories')
          .select('*')
          .eq('form_id', selectedFormId)
          .order('display_order', { ascending: true }),
        supabase
          .from('monitoring_items')
          .select('*')
          .order('display_order', { ascending: true })
      ]);

      if (categoriesRes.data) setCategories(categoriesRes.data);
      if (itemsRes.data) {
        const categoryIds = categoriesRes.data?.map(c => c.id) || [];
        const filteredItems = itemsRes.data.filter(item => categoryIds.includes(item.category_id));
        setItems(filteredItems);

        const initialScores: Record<string, Score> = {};
        filteredItems.forEach(item => {
          initialScores[item.id] = {
            item_id: item.id,
            notes: '',
            conversation_link: ''
          };
        });
        setScores(initialScores);
      }
    } catch (error) {
      console.error('Erro ao carregar dados do formulário:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScoreChange = (itemId: string, score: number) => {
    setScores(prev => {
      const updated = {
        ...prev,
        [itemId]: {
          ...prev[itemId],
          item_id: itemId,
          score_given: score,
          notes: prev[itemId]?.notes || '',
          conversation_link: prev[itemId]?.conversation_link || ''
        }
      };
      return updated;
    });
  };

  const handleNotesChange = (itemId: string, notes: string) => {
    setScores(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        notes
      }
    }));
  };

  const handleConversationLinkChange = (itemId: string, link: string) => {
    setScores(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        conversation_link: link
      }
    }));
  };

  const calculateResults = () => {
    let totalScore = 0;
    let maxPossibleScore = 0;
    let hasCriticalFailure = false;
    const criticalFailureItems: string[] = [];
    let evaluatedItems = 0;

    items.forEach(item => {
      const score = scores[item.id]?.score_given;
      const hasBeenEvaluated = score !== undefined && score !== null;

      // Conta apenas itens que foram avaliados
      if (hasBeenEvaluated) {
        evaluatedItems++;
        totalScore += score;
      }

      // Sempre soma o peso máximo possível
      maxPossibleScore += item.weight;

      // Verifica se há falha crítica (item crítico não atendido)
      // Apenas considera falha crítica se o item foi avaliado e recebeu pontuação 0
      if (item.is_critical && hasBeenEvaluated && score === 0) {
        hasCriticalFailure = true;
        criticalFailureItems.push(item.item_name);
      }
    });

    const allItemsEvaluated = evaluatedItems === items.length;
    const finalPercentage = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;

    const selectedForm = forms.find(f => f.id === selectedFormId);
    const passingPercentage = selectedForm?.passing_percentage || 70;

    let status = 'em_revisao';
    let automaticMessage = '';

    // Define o status apenas se TODOS os itens foram avaliados
    if (!allItemsEvaluated) {
      status = 'em_revisao';
      automaticMessage = 'Aguardando preenchimento da avaliação.';
    } else if (hasCriticalFailure) {
      status = 'reprovado';
      automaticMessage = selectedForm?.automatic_messages?.needs_improvement ||
        'Necessário reforçar os critérios do manual de monitoria.';
    } else if (finalPercentage >= passingPercentage + 10) {
      status = 'aprovado';
      automaticMessage = selectedForm?.automatic_messages?.excellent ||
        'Excelente aplicação dos critérios de qualidade.';
    } else if (finalPercentage >= passingPercentage) {
      status = 'aprovado';
      automaticMessage = selectedForm?.automatic_messages?.good ||
        'Bom resultado, com oportunidades de melhoria.';
    } else {
      status = 'reprovado';
      automaticMessage = selectedForm?.automatic_messages?.needs_improvement ||
        'Necessário reforçar os critérios do manual de monitoria.';
    }

    return {
      totalScore,
      maxPossibleScore,
      finalPercentage,
      hasCriticalFailure,
      criticalFailureItems,
      status,
      automaticMessage,
      affectsBonus: !hasCriticalFailure && finalPercentage >= passingPercentage,
      allItemsEvaluated
    };
  };

  const handleSave = async () => {
    if (!selectedFormId || !selectedConsultantId) {
      alert('Por favor, selecione o formulário e o consultor.');
      return;
    }

    const results = calculateResults();

    setSaving(true);
    try {

      const { data: profile } = await supabase.auth.getUser();
      const evaluatorId = profile?.user?.id;

      if (!evaluatorId) {
        throw new Error('Usuário não autenticado');
      }

      const { data: evaluatorProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', evaluatorId)
        .single();

      const { data: evaluation, error: evalError } = await supabase
        .from('monitoring_evaluations')
        .insert({
          form_id: selectedFormId,
          consultant_id: selectedConsultantId,
          evaluator_id: evaluatorProfile?.id,
          evaluation_date: evaluationDate,
          total_score: results.totalScore,
          max_possible_score: results.maxPossibleScore,
          final_percentage: results.finalPercentage,
          has_critical_failure: results.hasCriticalFailure,
          critical_failure_items: results.criticalFailureItems,
          status: results.status,
          automatic_message: results.automaticMessage,
          affects_bonus: results.affectsBonus,
          notes: generalNotes,
          conversation_link: conversationLink
        })
        .select()
        .single();

      if (evalError) throw evalError;

      const scoresData = Object.values(scores)
        .filter(score => score.score_given !== undefined && score.score_given !== null)
        .map(score => ({
          evaluation_id: evaluation.id,
          item_id: score.item_id,
          score_given: score.score_given!,
          max_score: items.find(i => i.id === score.item_id)?.weight || 0,
          notes: score.notes
        }));

      const { error: scoresError } = await supabase
        .from('monitoring_scores')
        .insert(scoresData);

      if (scoresError) throw scoresError;

      alert('Avaliação salva com sucesso!');
      resetForm();
      if (onSaved) onSaved();
    } catch (error) {
      console.error('Erro ao salvar avaliação:', error);
      alert('Erro ao salvar avaliação. Verifique o console.');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedFormId('');
    setSelectedConsultantId('');
    setEvaluationDate(new Date().toISOString().split('T')[0]);
    setCategories([]);
    setItems([]);
    setScores({});
    setGeneralNotes('');
    setConversationLink('');
  };

  const results = calculateResults();

  const getStatusColor = () => {
    // Se está em revisão (sem todos os itens avaliados), usar cor azul
    if (!results.allItemsEvaluated || results.status === 'em_revisao') {
      return 'bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-300';
    }

    if (results.hasCriticalFailure) return 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-800 dark:text-red-300';
    if (results.finalPercentage >= 80) return 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700 text-green-800 dark:text-green-300';
    if (results.finalPercentage >= 70) return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300';
    return 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-800 dark:text-red-300';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Nova Avaliação de Monitoria</h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Formulário
            </label>
            <select
              value={selectedFormId}
              onChange={(e) => setSelectedFormId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Selecione o formulário</option>
              {forms.map(form => (
                <option key={form.id} value={form.id}>
                  {form.institution} - {form.product}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Consultor
            </label>
            <select
              value={selectedConsultantId}
              onChange={(e) => setSelectedConsultantId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Selecione o consultor</option>
              {collaborators
                .filter(collaborator => collaborator.consultant_id)
                .map(collaborator => (
                  <option key={collaborator.id} value={collaborator.consultant_id!}>
                    {collaborator.full_name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Data da Avaliação
            </label>
            <input
              type="date"
              value={evaluationDate}
              onChange={(e) => setEvaluationDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filtro Mensal
            </label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Link da Conversa
          </label>
          <input
            type="url"
            value={conversationLink}
            onChange={(e) => setConversationLink(e.target.value)}
            placeholder="Cole aqui o link da conversa avaliada"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400"
          />
        </div>

        {loading && (
          <div className="text-center py-8">
            <p className="text-gray-500">Carregando formulário...</p>
          </div>
        )}

        {!loading && selectedFormId && categories.length > 0 && (
          <>
            <div className="space-y-6 mb-6">
              {categories.map(category => {
                const categoryItems = items.filter(item => item.category_id === category.id);
                if (categoryItems.length === 0) return null;

                return (
                  <div key={category.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <h3 className={`text-lg font-semibold mb-4 ${
                      category.section === 'critica'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-gray-900 dark:text-white'
                    }`}>
                      {category.category_name}
                      {category.section === 'critica' && (
                        <AlertTriangle className="inline-block ml-2 w-5 h-5" />
                      )}
                    </h3>

                    <div className="space-y-4">
                      {categoryItems.map(item => (
                        <div key={item.id} className={`border-l-4 pl-4 py-2 ${
                          item.is_critical
                            ? 'border-red-500 dark:border-red-400'
                            : 'border-blue-500 dark:border-blue-400'
                        }`}>
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900 dark:text-white">
                                {item.item_name}
                              </h4>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.description}</p>
                              {item.detailed_criteria && (
                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1 italic">
                                  {item.detailed_criteria}
                                </p>
                              )}
                            </div>
                            {!item.is_critical && (
                              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 ml-4">
                                Peso: {item.weight}
                              </span>
                            )}
                          </div>

                          <div className="space-y-3 mt-3">
                            {item.is_critical ? (
                              <div className="space-y-3">
                                <div className="flex items-center p-3">
                                  <div className="flex items-center gap-3">
                                    <input
                                      type="checkbox"
                                      id={`critical-${item.id}`}
                                      checked={(scores[item.id]?.score_given ?? 0) === item.weight}
                                      onChange={(e) => {
                                        const newScore = e.target.checked ? item.weight : 0;
                                        handleScoreChange(item.id, newScore);
                                      }}
                                      className="w-5 h-5 text-blue-600 bg-white dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                    />
                                    <label
                                      htmlFor={`critical-${item.id}`}
                                      className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none"
                                    >
                                      Atende
                                    </label>
                                  </div>
                                </div>
                                <input
                                  type="text"
                                  placeholder="Observações (opcional)"
                                  value={scores[item.id]?.notes || ''}
                                  onChange={(e) => handleNotesChange(item.id, e.target.value)}
                                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                  {item.scoring_type === 'parcial' ? (
                                    <>
                                      {[0, item.weight / 2, item.weight].map(value => (
                                        <button
                                          key={value}
                                          onClick={() => handleScoreChange(item.id, value)}
                                          className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                            scores[item.id]?.score_given === value
                                              ? 'bg-blue-600 text-white'
                                              : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                                          }`}
                                        >
                                          {value}
                                        </button>
                                      ))}
                                    </>
                                  ) : (
                                    <div className="flex items-center gap-3">
                                      <input
                                        type="checkbox"
                                        id={`item-${item.id}`}
                                        checked={scores[item.id]?.score_given === item.weight}
                                        onChange={(e) => handleScoreChange(item.id, e.target.checked ? item.weight : 0)}
                                        className="w-5 h-5 text-blue-600 bg-white dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                      />
                                      <label
                                        htmlFor={`item-${item.id}`}
                                        className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none"
                                      >
                                        {scores[item.id]?.score_given === item.weight ? 'Atende' : 'Não atende'}
                                      </label>
                                    </div>
                                  )}
                                </div>

                                <input
                                  type="text"
                                  placeholder="Observações (opcional)"
                                  value={scores[item.id]?.notes || ''}
                                  onChange={(e) => handleNotesChange(item.id, e.target.value)}
                                  className="flex-1 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Observações Gerais
              </label>
              <textarea
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Observações gerais sobre o atendimento avaliado..."
              />
            </div>

            <div className={`border-2 rounded-lg p-6 mb-6 ${getStatusColor()}`}>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium opacity-75">Pontuação Total</p>
                  <p className="text-2xl font-bold">{results.totalScore.toFixed(2)} / {results.maxPossibleScore.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium opacity-75">Percentual</p>
                  <p className="text-2xl font-bold">{results.finalPercentage.toFixed(2)}%</p>
                </div>
                <div>
                  <p className="text-sm font-medium opacity-75">Status</p>
                  <p className="text-2xl font-bold capitalize">
                    {results.status === 'em_revisao' ? 'Em Revisão' :
                     results.status === 'aprovado' ? 'Aprovado' :
                     results.status === 'reprovado' ? 'Reprovado' :
                     results.status}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium opacity-75">Falha Crítica</p>
                  <p className="text-2xl font-bold">
                    {results.hasCriticalFailure
                      ? `Sim${results.criticalFailureItems.length > 1 ? ` (${results.criticalFailureItems.length})` : ''}`
                      : '—'}
                  </p>
                </div>
              </div>
              {!results.allItemsEvaluated ? (
                <div className="mt-4 pt-4 border-t border-current">
                  <p className="font-medium">{results.automaticMessage}</p>
                </div>
              ) : (
                <>
                  {results.automaticMessage && (
                    <div className="mt-4 pt-4 border-t border-current">
                      <p className="font-medium">{results.automaticMessage}</p>
                    </div>
                  )}
                  {results.hasCriticalFailure && results.criticalFailureItems.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-current">
                      <p className="font-medium mb-2">Itens Críticos Não Atendidos:</p>
                      <ul className="list-disc list-inside text-sm">
                        {results.criticalFailureItems.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex justify-end gap-4">
              <button
                onClick={resetForm}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Save className="w-5 h-5" />
                {saving ? 'Salvando...' : 'Salvar Avaliação'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
