import { useEffect, useState } from 'react';
import { Plus, Users, Calendar, CheckCircle, FileText, MessageSquare, Star, X, Clock, Trash2, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

interface OnboardingProcess {
  id: string;
  consultant_name: string;
  supervisor_name: string;
  start_date: string;
  expected_end_date: string;
  status: string;
  initial_report: string | null;
  checklist_progress: number;
  total_items: number;
}

interface ChecklistItem {
  id: string;
  title: string;
  category: string;
  scheduled_date: string | null;
  is_completed: boolean;
  completed_date: string | null;
}

interface TeamForm {
  id: string;
  filled_by_name: string;
  form_date: string;
  understanding_role: number;
  team_integration: number;
  knowledge_acquisition: number;
  performance_expectation: number;
  observations: string | null;
}

interface SupervisorFeedback {
  id: string;
  supervisor_name: string;
  feedback_date: string;
  week_number: number;
  positive_points: string;
  improvement_points: string;
  next_steps: string;
  overall_rating: number;
}

export function Integracao() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const [processes, setProcesses] = useState<OnboardingProcess[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProcess, setSelectedProcess] = useState<string | null>(null);
  const [showNewProcessModal, setShowNewProcessModal] = useState(false);
  const [showInitialReportModal, setShowInitialReportModal] = useState(false);
  const [showTeamFormModal, setShowTeamFormModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [consultants, setConsultants] = useState<Array<{ id: string; name: string }>>([]);
  const [trainings, setTrainings] = useState<Array<{ id: string; title: string }>>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [teamForms, setTeamForms] = useState<TeamForm[]>([]);
  const [feedbacks, setFeedbacks] = useState<SupervisorFeedback[]>([]);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [newProcessForm, setNewProcessForm] = useState({
    consultant_id: '',
    expected_end_date: '',
  });

  const [initialReportForm, setInitialReportForm] = useState('');

  const [teamFormData, setTeamFormData] = useState({
    understanding_role: 3,
    team_integration: 3,
    knowledge_acquisition: 3,
    performance_expectation: 3,
    observations: ''
  });

  const [feedbackForm, setFeedbackForm] = useState({
    week_number: 1,
    positive_points: '',
    improvement_points: '',
    next_steps: '',
    overall_rating: 3
  });

  const [checklistForm, setChecklistForm] = useState({
    title: '',
    category: 'treinamento_inicial',
    training_id: '',
    scheduled_date: ''
  });

  useEffect(() => {
    loadProcesses();
    loadConsultants();
    loadTrainings();
  }, [profile]);

  useEffect(() => {
    if (selectedProcess) {
      loadProcessDetails(selectedProcess);
    }
  }, [selectedProcess]);

  const loadProcesses = async () => {
    try {
      const { data, error } = await supabase
        .from('onboarding_processes')
        .select(`
          id,
          start_date,
          expected_end_date,
          status,
          initial_report,
          consultant_id,
          supervisor_id
        `)
        .order('start_date', { ascending: false });

      if (error) throw error;

      const processesWithProgress = await Promise.all(
        (data || []).map(async (process: any) => {
          const { data: items } = await supabase
            .from('onboarding_checklist_items')
            .select('id, is_completed')
            .eq('onboarding_id', process.id);

          const { data: consultant } = await supabase
            .from('consultants')
            .select('profile_id, profiles(full_name)')
            .eq('id', process.consultant_id)
            .maybeSingle();

          const { data: supervisor } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', process.supervisor_id)
            .maybeSingle();

          const completed = items?.filter(item => item.is_completed).length || 0;
          const total = items?.length || 0;

          return {
            id: process.id,
            consultant_name: consultant?.profiles?.full_name || 'Desconhecido',
            supervisor_name: supervisor?.full_name || 'Não atribuído',
            start_date: process.start_date,
            expected_end_date: process.expected_end_date,
            status: process.status,
            initial_report: process.initial_report,
            checklist_progress: completed,
            total_items: total
          };
        })
      );

      setProcesses(processesWithProgress);
    } catch (error) {
      console.error('Error loading processes:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConsultants = async () => {
    try {
      let query = supabase
        .from('collaborator_consolidated_stats')
        .select('consultant_id, full_name')
        .eq('status', 'ativo')
        .not('consultant_id', 'is', null);

      const { data } = await query;

      setConsultants(data?.map((c: any) => ({
        id: c.consultant_id,
        name: c.full_name
      })).sort((a, b) => a.name.localeCompare(b.name)) || []);
    } catch (error) {
      console.error('Error loading consultants:', error);
    }
  };

  const loadTrainings = async () => {
    try {
      const { data } = await supabase
        .from('trainings')
        .select('id, title')
        .order('training_date', { ascending: false });

      setTrainings(data || []);
    } catch (error) {
      console.error('Error loading trainings:', error);
    }
  };

  const loadProcessDetails = async (processId: string) => {
    try {
      const [checklistData, formsData, feedbacksData] = await Promise.all([
        supabase
          .from('onboarding_checklist_items')
          .select('*')
          .eq('onboarding_id', processId)
          .order('order_index'),
        supabase
          .from('onboarding_team_forms')
          .select('*, filled_by:profiles!onboarding_team_forms_filled_by_fkey(full_name)')
          .eq('onboarding_id', processId)
          .order('form_date', { ascending: false }),
        supabase
          .from('onboarding_supervisor_feedbacks')
          .select('*, supervisor:profiles!onboarding_supervisor_feedbacks_supervisor_id_fkey(full_name)')
          .eq('onboarding_id', processId)
          .order('week_number')
      ]);

      setChecklist(checklistData.data || []);
      setTeamForms(formsData.data?.map((f: any) => ({
        ...f,
        filled_by_name: f.filled_by?.full_name || 'Desconhecido'
      })) || []);
      setFeedbacks(feedbacksData.data?.map((f: any) => ({
        ...f,
        supervisor_name: f.supervisor?.full_name || 'Desconhecido'
      })) || []);
    } catch (error) {
      console.error('Error loading process details:', error);
    }
  };

  const handleCreateProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const expectedEnd = new Date();
      expectedEnd.setDate(expectedEnd.getDate() + 30);

      const { data, error } = await supabase
        .from('onboarding_processes')
        .insert({
          consultant_id: newProcessForm.consultant_id,
          supervisor_id: profile.id,
          expected_end_date: newProcessForm.expected_end_date || expectedEnd.toISOString().split('T')[0]
        })
        .select()
        .single();

      if (error) throw error;

      const defaultItems = [
        { title: 'Apresentação da empresa e cultura', category: 'treinamento_inicial', order_index: 1 },
        { title: 'Treinamento de produtos e serviços', category: 'treinamento_inicial', order_index: 2 },
        { title: 'Técnicas de abordagem e vendas', category: 'treinamento_inicial', order_index: 3 },
        { title: 'Processos e fluxos de trabalho', category: 'treinamento_inicial', order_index: 4 },
        { title: 'Sistemas e ferramentas', category: 'treinamento_inicial', order_index: 5 },
        { title: 'Mentor designado', category: 'acompanhamento', order_index: 6 },
        { title: 'Primeira semana de shadowing', category: 'acompanhamento', order_index: 7 },
        { title: 'Primeira avaliação (7 dias)', category: 'avaliacao', order_index: 8 },
        { title: 'Feedback de 15 dias', category: 'avaliacao', order_index: 9 },
        { title: 'Avaliação de fim de integração (30 dias)', category: 'avaliacao', order_index: 10 },
      ];

      await supabase.from('onboarding_checklist_items').insert(
        defaultItems.map(item => ({
          ...item,
          onboarding_id: data.id
        }))
      );

      setShowNewProcessModal(false);
      setNewProcessForm({ consultant_id: '', expected_end_date: '' });
      loadProcesses();
    } catch (error) {
      console.error('Error creating process:', error);
      alert('Erro ao criar processo de integração');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInitialReport = async () => {
    if (!selectedProcess || !profile) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('onboarding_processes')
        .update({ initial_report: initialReportForm })
        .eq('id', selectedProcess);

      if (error) throw error;

      setShowInitialReportModal(false);
      setInitialReportForm('');
      loadProcesses();
    } catch (error) {
      console.error('Error saving initial report:', error);
      alert('Erro ao salvar relatório');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTeamForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcess || !profile) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('onboarding_team_forms')
        .insert({
          onboarding_id: selectedProcess,
          filled_by: profile.id,
          ...teamFormData
        });

      if (error) throw error;

      setShowTeamFormModal(false);
      setTeamFormData({
        understanding_role: 3,
        team_integration: 3,
        knowledge_acquisition: 3,
        performance_expectation: 3,
        observations: ''
      });
      loadProcessDetails(selectedProcess);
    } catch (error) {
      console.error('Error adding team form:', error);
      alert('Erro ao adicionar formulário');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcess || !profile) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('onboarding_supervisor_feedbacks')
        .insert({
          onboarding_id: selectedProcess,
          supervisor_id: profile.id,
          ...feedbackForm
        });

      if (error) throw error;

      setShowFeedbackModal(false);
      setFeedbackForm({
        week_number: 1,
        positive_points: '',
        improvement_points: '',
        next_steps: '',
        overall_rating: 3
      });
      loadProcessDetails(selectedProcess);
    } catch (error) {
      console.error('Error adding feedback:', error);
      alert('Erro ao adicionar feedback');
    } finally {
      setSaving(false);
    }
  };

  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcess) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('onboarding_checklist_items')
        .insert({
          onboarding_id: selectedProcess,
          title: checklistForm.title,
          category: checklistForm.category,
          training_id: checklistForm.training_id || null,
          scheduled_date: checklistForm.scheduled_date || null,
          order_index: checklist.length + 1
        });

      if (error) throw error;

      setShowChecklistModal(false);
      setChecklistForm({
        title: '',
        category: 'treinamento_inicial',
        training_id: '',
        scheduled_date: ''
      });
      loadProcessDetails(selectedProcess);
    } catch (error) {
      console.error('Error adding checklist item:', error);
      alert('Erro ao adicionar item');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleChecklistItem = async (itemId: string, currentStatus: boolean) => {
    if (!selectedProcess) return;

    try {
      const { error } = await supabase
        .from('onboarding_checklist_items')
        .update({
          is_completed: !currentStatus,
          completed_date: !currentStatus ? new Date().toISOString().split('T')[0] : null,
          completed_by: !currentStatus ? profile?.id : null
        })
        .eq('id', itemId);

      if (error) throw error;

      loadProcessDetails(selectedProcess);
      loadProcesses();
    } catch (error) {
      console.error('Error toggling checklist item:', error);
    }
  };

  const handleDeleteProcess = async (processId: string) => {
    if (!confirm('Tem certeza que deseja excluir este processo de integração? Esta ação não pode ser desfeita.')) return;

    try {
      const { error } = await supabase
        .from('onboarding_processes')
        .delete()
        .eq('id', processId);

      if (error) throw error;

      if (selectedProcess === processId) {
        setSelectedProcess(null);
      }
      loadProcesses();
      alert('Processo excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting process:', error);
      alert('Erro ao excluir processo');
    }
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return;
    if (!selectedProcess) return;

    try {
      const { error } = await supabase
        .from('onboarding_checklist_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      loadProcessDetails(selectedProcess);
      loadProcesses();
      alert('Item excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting checklist item:', error);
      alert('Erro ao excluir item');
    }
  };

  const handleDeleteTeamForm = async (formId: string) => {
    if (!confirm('Tem certeza que deseja excluir este formulário?')) return;
    if (!selectedProcess) return;

    try {
      const { error } = await supabase
        .from('onboarding_team_forms')
        .delete()
        .eq('id', formId);

      if (error) throw error;

      loadProcessDetails(selectedProcess);
      alert('Formulário excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting team form:', error);
      alert('Erro ao excluir formulário');
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    if (!confirm('Tem certeza que deseja excluir este feedback?')) return;
    if (!selectedProcess) return;

    try {
      const { error } = await supabase
        .from('onboarding_supervisor_feedbacks')
        .delete()
        .eq('id', feedbackId);

      if (error) throw error;

      loadProcessDetails(selectedProcess);
      alert('Feedback excluído com sucesso!');
    } catch (error) {
      console.error('Error deleting feedback:', error);
      alert('Erro ao excluir feedback');
    }
  };

  const handleSyncBitrix = async () => {
    if (!profile) return;

    setSyncing(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-bitrix-collaborators`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`Erro na sincronização: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error('Resposta inválida da sincronização');
      }

      let inserted = 0;
      let updated = 0;
      let errors = 0;

      for (const collab of result.data) {
        try {
          const { data: existingConsultant } = await supabase
            .from('consultants')
            .select('id, profile_id')
            .eq('bitrix_id', collab.id_bitrix)
            .maybeSingle();

          if (existingConsultant) {
            const { error: updateError } = await supabase
              .from('consultants')
              .update({
                status: collab.status.toLowerCase() === 'ativo' ? 'ativo' : 'inativo',
                product: collab.produto,
                updated_at: new Date().toISOString()
              })
              .eq('id', existingConsultant.id);

            if (updateError) {
              console.error(`Erro ao atualizar consultor ${collab.nome}:`, updateError);
              errors++;
            } else {
              updated++;
            }

            if (existingConsultant.profile_id) {
              await supabase
                .from('profiles')
                .update({
                  full_name: collab.nome,
                  department: collab.departamento,
                  job_title: collab.cargo,
                  product: collab.produto
                })
                .eq('id', existingConsultant.profile_id);
            }
          } else {
            if (collab.email) {
              const { data: existingProfile } = await supabase
                .from('profiles')
                .select('id')
                .eq('email', collab.email.toLowerCase())
                .maybeSingle();

              if (existingProfile) {
                await supabase
                  .from('profiles')
                  .update({
                    full_name: collab.nome,
                    department: collab.departamento,
                    job_title: collab.cargo,
                    product: collab.produto
                  })
                  .eq('id', existingProfile.id);

                const { error: insertError } = await supabase
                  .from('consultants')
                  .insert({
                    profile_id: existingProfile.id,
                    bitrix_id: collab.id_bitrix,
                    status: collab.status.toLowerCase() === 'ativo' ? 'ativo' : 'inativo',
                    product: collab.produto
                  });

                if (insertError) {
                  console.error(`Erro ao vincular consultor ${collab.nome}:`, insertError);
                  errors++;
                } else {
                  inserted++;
                }
              } else {
                console.warn(`Colaborador ${collab.nome} tem email mas não há perfil correspondente, pulando...`);
              }
            } else {
              const { error: insertError } = await supabase
                .from('consultants')
                .insert({
                  profile_id: null,
                  bitrix_id: collab.id_bitrix,
                  status: collab.status.toLowerCase() === 'ativo' ? 'ativo' : 'inativo',
                  product: collab.produto
                });

              if (insertError) {
                console.error(`Erro ao criar consultor sem email ${collab.nome}:`, insertError);
                errors++;
              } else {
                inserted++;
              }
            }
          }
        } catch (error) {
          console.error(`Erro ao processar colaborador ${collab.nome}:`, error);
          errors++;
        }
      }

      alert(`Sincronização concluída!\n\nInseridos: ${inserted}\nAtualizados: ${updated}\nErros: ${errors}\nTotal processado: ${result.total}`);
      loadConsultants();
    } catch (error) {
      console.error('Error syncing with Bitrix:', error);
      alert(`Erro ao sincronizar com Bitrix: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      setSyncing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      em_andamento: 'bg-blue-50 text-blue-700',
      concluido: 'bg-green-50 text-green-700',
      cancelado: 'bg-red-50 text-red-700',
    };
    const labels: Record<string, string> = {
      em_andamento: 'Em Andamento',
      concluido: 'Concluído',
      cancelado: 'Cancelado',
    };
    return { style: styles[status] || '', label: labels[status] || status };
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      treinamento_inicial: 'Treinamento Inicial',
      acompanhamento: 'Acompanhamento',
      avaliacao: 'Avaliação'
    };
    return labels[category] || category;
  };

  const selectedProcessData = processes.find(p => p.id === selectedProcess);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Integração</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Processo de onboarding e acompanhamento de novos colaboradores
          </p>
        </div>

        {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
          <div className="flex gap-2">
            <button
              onClick={handleSyncBitrix}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              title="Sincronizar colaboradores do Bitrix24"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Sincronizando...' : 'Sync Bitrix'}
            </button>
            <button
              onClick={() => setShowNewProcessModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Novo Processo
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
            theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
          }`}></div>
        </div>
      ) : processes.length === 0 ? (
        <div className={`rounded-xl shadow-sm p-12 text-center ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <Users className={`w-12 h-12 mx-auto mb-4 ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
          }`} />
          <h3 className={`text-lg font-medium mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Nenhum processo de integração</h3>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Crie um novo processo para começar o onboarding de um colaborador.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Processos Ativos</h3>
            <div className="space-y-3">
              {processes.map((process) => {
                const statusBadge = getStatusBadge(process.status);
                return (
                  <div
                    key={process.id}
                    className={`p-4 rounded-lg transition-all ${
                      selectedProcess === process.id
                        ? theme === 'dark'
                          ? 'bg-cyan-600 border-2 border-cyan-400'
                          : 'bg-blue-50 border-2 border-blue-500'
                        : theme === 'dark'
                          ? 'border border-gray-700 hover:border-cyan-500/40'
                          : 'border border-gray-200 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4
                        onClick={() => setSelectedProcess(process.id)}
                        className={`font-semibold cursor-pointer flex-1 ${
                          selectedProcess === process.id
                            ? theme === 'dark' ? 'text-white' : 'text-blue-900'
                            : theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}
                      >
                        {process.consultant_name}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${statusBadge.style}`}>
                          {statusBadge.label}
                        </span>
                        {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteProcess(process.id);
                            }}
                            className={`p-1 rounded transition-colors ${
                              theme === 'dark'
                                ? 'hover:bg-red-900/30 text-red-400'
                                : 'hover:bg-red-50 text-red-600'
                            }`}
                            title="Excluir processo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className={`text-sm mb-2 ${
                      selectedProcess === process.id
                        ? theme === 'dark' ? 'text-cyan-100' : 'text-blue-700'
                        : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Supervisor: {process.supervisor_name}
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <span className={
                        selectedProcess === process.id
                          ? theme === 'dark' ? 'text-cyan-200' : 'text-blue-600'
                          : theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                      }>
                        Início: {new Date(process.start_date).toLocaleDateString('pt-BR')}
                      </span>
                      <span className={`font-medium ${
                        selectedProcess === process.id
                          ? theme === 'dark' ? 'text-white' : 'text-blue-900'
                          : theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                      }`}>
                        {process.checklist_progress}/{process.total_items}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {selectedProcess && selectedProcessData ? (
            <div className="lg:col-span-2 space-y-6">
              <div className={`rounded-xl shadow-sm p-6 ${
                theme === 'dark'
                  ? 'bg-gray-800 border border-cyan-500/20'
                  : 'bg-white border border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-lg font-semibold flex items-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    <CheckCircle className="w-5 h-5" />
                    Checklist de Integração
                  </h3>
                  {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                    <button
                      onClick={() => setShowChecklistModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar Item
                    </button>
                  )}
                </div>

                <div className={`mb-4 p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                }`}>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                      Progresso Geral
                    </span>
                    <span className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {selectedProcessData.checklist_progress}/{selectedProcessData.total_items}
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${
                    theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                  }`}>
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{
                        width: `${selectedProcessData.total_items > 0
                          ? (selectedProcessData.checklist_progress / selectedProcessData.total_items) * 100
                          : 0}%`
                      }}
                    ></div>
                  </div>
                </div>

                <div className="space-y-2">
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
                        theme === 'dark'
                          ? 'hover:bg-gray-700'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.is_completed}
                        onChange={() => handleToggleChecklistItem(item.id, item.is_completed)}
                        className={`mt-1 w-5 h-5 rounded focus:ring-2 cursor-pointer ${
                          theme === 'dark'
                            ? 'text-cyan-500 border-gray-600 focus:ring-cyan-500 bg-gray-700'
                            : 'text-blue-600 border-gray-300 focus:ring-blue-500'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`${
                            item.is_completed
                              ? theme === 'dark' ? 'text-gray-500 line-through' : 'text-gray-500 line-through'
                              : theme === 'dark' ? 'text-gray-200' : 'text-gray-900'
                          }`}>
                            {item.title}
                          </span>
                          <span className={`px-2 py-0.5 text-xs rounded ${
                            theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {getCategoryLabel(item.category)}
                          </span>
                          {item.scheduled_date && (
                            <span className={`inline-flex items-center gap-1 text-xs ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              <Calendar className="w-3 h-3" />
                              {new Date(item.scheduled_date).toLocaleDateString('pt-BR')}
                            </span>
                          )}
                        </div>
                        {item.completed_date && (
                          <span className={`text-xs ${
                            theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                          }`}>
                            Concluído em {new Date(item.completed_date).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                      {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                        <button
                          onClick={() => handleDeleteChecklistItem(item.id)}
                          className={`p-1 rounded transition-colors ${
                            theme === 'dark'
                              ? 'hover:bg-red-900/30 text-red-400'
                              : 'hover:bg-red-50 text-red-600'
                          }`}
                          title="Excluir item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-xl shadow-sm p-6 ${
                theme === 'dark'
                  ? 'bg-gray-800 border border-cyan-500/20'
                  : 'bg-white border border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-lg font-semibold flex items-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    <FileText className="w-5 h-5" />
                    Relatório Inicial da Supervisão
                  </h3>
                  {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                    <button
                      onClick={() => {
                        setInitialReportForm(selectedProcessData.initial_report || '');
                        setShowInitialReportModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      {selectedProcessData.initial_report ? 'Editar' : 'Adicionar'} Relatório
                    </button>
                  )}
                </div>
                {selectedProcessData.initial_report ? (
                  <div className={`p-4 rounded-lg whitespace-pre-wrap ${
                    theme === 'dark' ? 'bg-gray-700 text-gray-200' : 'bg-gray-50 text-gray-800'
                  }`}>
                    {selectedProcessData.initial_report}
                  </div>
                ) : (
                  <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
                    Nenhum relatório inicial cadastrado
                  </p>
                )}
              </div>

              <div className={`rounded-xl shadow-sm p-6 ${
                theme === 'dark'
                  ? 'bg-gray-800 border border-cyan-500/20'
                  : 'bg-white border border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-lg font-semibold flex items-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    <Users className="w-5 h-5" />
                    Formulários da Liderança
                  </h3>
                  {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                    <button
                      onClick={() => setShowTeamFormModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Novo Formulário
                    </button>
                  )}
                </div>
                {teamForms.length === 0 ? (
                  <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
                    Nenhum formulário preenchido
                  </p>
                ) : (
                  <div className="space-y-3">
                    {teamForms.map((form) => (
                      <div
                        key={form.id}
                        className={`p-4 rounded-lg ${
                          theme === 'dark'
                            ? 'bg-gray-700 border border-gray-600'
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex-1">
                            <span className={`text-sm font-medium ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>
                              {form.filled_by_name}
                            </span>
                            <span className={`text-xs ml-3 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              {new Date(form.form_date).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                          {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                            <button
                              onClick={() => handleDeleteTeamForm(form.id)}
                              className={`p-1 rounded transition-colors ${
                                theme === 'dark'
                                  ? 'hover:bg-red-900/30 text-red-400'
                                  : 'hover:bg-red-50 text-red-600'
                              }`}
                              title="Excluir formulário"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              Entendimento do papel
                            </p>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= form.understanding_role
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              Integração à equipe
                            </p>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= form.team_integration
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              Aquisição de conhecimento
                            </p>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= form.knowledge_acquisition
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              Expectativa de desempenho
                            </p>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= form.performance_expectation
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        {form.observations && (
                          <p className={`mt-3 text-sm ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {form.observations}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`rounded-xl shadow-sm p-6 ${
                theme === 'dark'
                  ? 'bg-gray-800 border border-cyan-500/20'
                  : 'bg-white border border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-lg font-semibold flex items-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    <MessageSquare className="w-5 h-5" />
                    Feedbacks Semanais do Supervisor
                  </h3>
                  {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                    <button
                      onClick={() => setShowFeedbackModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Novo Feedback
                    </button>
                  )}
                </div>
                {feedbacks.length === 0 ? (
                  <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
                    Nenhum feedback registrado
                  </p>
                ) : (
                  <div className="space-y-4">
                    {feedbacks.map((feedback) => (
                      <div
                        key={feedback.id}
                        className={`p-4 rounded-lg ${
                          theme === 'dark'
                            ? 'bg-gray-700 border border-gray-600'
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 flex-1">
                            <span className={`px-2 py-1 text-xs font-medium rounded ${
                              theme === 'dark'
                                ? 'bg-blue-500/20 text-blue-400'
                                : 'bg-blue-50 text-blue-700'
                            }`}>
                              Semana {feedback.week_number}
                            </span>
                            <span className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {feedback.supervisor_name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= feedback.overall_rating
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            {(profile?.role === 'supervisor' || profile?.role === 'administrador') && (
                              <button
                                onClick={() => handleDeleteFeedback(feedback.id)}
                                className={`p-1 rounded transition-colors ${
                                  theme === 'dark'
                                    ? 'hover:bg-red-900/30 text-red-400'
                                    : 'hover:bg-red-50 text-red-600'
                                }`}
                                title="Excluir feedback"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <p className={`text-xs font-medium mb-1 ${
                              theme === 'dark' ? 'text-green-400' : 'text-green-700'
                            }`}>
                              Pontos Positivos
                            </p>
                            <p className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {feedback.positive_points}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-medium mb-1 ${
                              theme === 'dark' ? 'text-orange-400' : 'text-orange-700'
                            }`}>
                              Pontos de Melhoria
                            </p>
                            <p className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {feedback.improvement_points}
                            </p>
                          </div>
                          <div>
                            <p className={`text-xs font-medium mb-1 ${
                              theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                            }`}>
                              Próximos Passos
                            </p>
                            <p className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {feedback.next_steps}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`lg:col-span-2 rounded-xl shadow-sm p-12 text-center ${
              theme === 'dark'
                ? 'bg-gray-800 border border-cyan-500/20'
                : 'bg-white border border-gray-200'
            }`}>
              <Clock className={`w-12 h-12 mx-auto mb-4 ${
                theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
              }`} />
              <h3 className={`text-lg font-medium mb-2 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Selecione um processo</h3>
              <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                Escolha um processo de integração para ver os detalhes
              </p>
            </div>
          )}
        </div>
      )}

      {showNewProcessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-md w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Novo Processo de Integração</h2>
              <button
                onClick={() => setShowNewProcessModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateProcess} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Colaborador *
                </label>
                <select
                  required
                  value={newProcessForm.consultant_id}
                  onChange={(e) => setNewProcessForm({ ...newProcessForm, consultant_id: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione um colaborador</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data prevista de conclusão
                </label>
                <input
                  type="date"
                  value={newProcessForm.expected_end_date}
                  onChange={(e) => setNewProcessForm({ ...newProcessForm, expected_end_date: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                />
                <p className={`text-xs mt-1 ${
                  theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                }`}>
                  Padrão: 30 dias a partir de hoje
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewProcessModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Criando...' : 'Criar Processo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showInitialReportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Relatório Inicial da Supervisão</h2>
              <button
                onClick={() => setShowInitialReportModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Observações e avaliação inicial
                </label>
                <textarea
                  value={initialReportForm}
                  onChange={(e) => setInitialReportForm(e.target.value)}
                  rows={10}
                  placeholder="Descreva a avaliação inicial do colaborador, expectativas, pontos de atenção e plano de integração..."
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowInitialReportModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveInitialReport}
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Salvar Relatório'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTeamFormModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Formulário da Liderança</h2>
              <button
                onClick={() => setShowTeamFormModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddTeamForm} className="p-6 space-y-6">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Entendimento do papel (1-5)
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={teamFormData.understanding_role}
                  onChange={(e) => setTeamFormData({ ...teamFormData, understanding_role: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span>Muito baixo</span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {teamFormData.understanding_role}
                  </span>
                  <span>Excelente</span>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Integração à equipe (1-5)
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={teamFormData.team_integration}
                  onChange={(e) => setTeamFormData({ ...teamFormData, team_integration: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span>Muito baixo</span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {teamFormData.team_integration}
                  </span>
                  <span>Excelente</span>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Aquisição de conhecimento (1-5)
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={teamFormData.knowledge_acquisition}
                  onChange={(e) => setTeamFormData({ ...teamFormData, knowledge_acquisition: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span>Muito baixo</span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {teamFormData.knowledge_acquisition}
                  </span>
                  <span>Excelente</span>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Expectativa de desempenho (1-5)
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={teamFormData.performance_expectation}
                  onChange={(e) => setTeamFormData({ ...teamFormData, performance_expectation: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span>Muito baixo</span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {teamFormData.performance_expectation}
                  </span>
                  <span>Excelente</span>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Observações
                </label>
                <textarea
                  value={teamFormData.observations}
                  onChange={(e) => setTeamFormData({ ...teamFormData, observations: e.target.value })}
                  rows={4}
                  placeholder="Comentários adicionais sobre o colaborador..."
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowTeamFormModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Salvar Formulário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Feedback Semanal do Supervisor</h2>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddFeedback} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Semana da Integração *
                </label>
                <select
                  required
                  value={feedbackForm.week_number}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, week_number: parseInt(e.target.value) })}
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="1">Semana 1</option>
                  <option value="2">Semana 2</option>
                  <option value="3">Semana 3</option>
                  <option value="4">Semana 4</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Pontos Positivos *
                </label>
                <textarea
                  required
                  value={feedbackForm.positive_points}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, positive_points: e.target.value })}
                  rows={3}
                  placeholder="Descreva os pontos fortes observados nesta semana..."
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Pontos de Melhoria *
                </label>
                <textarea
                  required
                  value={feedbackForm.improvement_points}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, improvement_points: e.target.value })}
                  rows={3}
                  placeholder="Descreva os pontos que precisam ser desenvolvidos..."
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Próximos Passos *
                </label>
                <textarea
                  required
                  value={feedbackForm.next_steps}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, next_steps: e.target.value })}
                  rows={3}
                  placeholder="Descreva as ações planejadas para a próxima semana..."
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Avaliação Geral (1-5) *
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  required
                  value={feedbackForm.overall_rating}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, overall_rating: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span>Insatisfatório</span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {feedbackForm.overall_rating}
                  </span>
                  <span>Excelente</span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowFeedbackModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Salvar Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showChecklistModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-md w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Adicionar Item ao Checklist</h2>
              <button
                onClick={() => setShowChecklistModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddChecklistItem} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={checklistForm.title}
                  onChange={(e) => setChecklistForm({ ...checklistForm, title: e.target.value })}
                  placeholder="Ex: Treinamento de Sistema X"
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Categoria *
                </label>
                <select
                  required
                  value={checklistForm.category}
                  onChange={(e) => setChecklistForm({ ...checklistForm, category: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="treinamento_inicial">Treinamento Inicial</option>
                  <option value="acompanhamento">Acompanhamento</option>
                  <option value="avaliacao">Avaliação</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Vincular a Treinamento (opcional)
                </label>
                <select
                  value={checklistForm.training_id}
                  onChange={(e) => setChecklistForm({ ...checklistForm, training_id: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Nenhum treinamento</option>
                  {trainings.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data Agendada (opcional)
                </label>
                <input
                  type="date"
                  value={checklistForm.scheduled_date}
                  onChange={(e) => setChecklistForm({ ...checklistForm, scheduled_date: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowChecklistModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Adicionando...' : 'Adicionar Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
