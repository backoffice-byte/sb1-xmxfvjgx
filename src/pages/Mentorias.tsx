import { useEffect, useState } from 'react';
import { UserCog, Plus, Calendar, CheckCircle, Clock, AlertTriangle, Users, X, Trash2, ClipboardCheck, Award, Eye } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { ExportButton } from '../components/ExportButton';
import { PRODUCTS } from '../constants/products';

interface MentoringSession {
  id: string;
  session_date: string;
  type: string;
  title: string;
  consultant_name: string;
  mentor_name: string;
  status: string;
  duration_minutes: number | null;
  score_comunicacao: number | null;
  score_processos_procedimentos: number | null;
  score_conducao_atendimento: number | null;
  score_encerramento: number | null;
  falha_critica: boolean | null;
  parecer_geral: string | null;
  score_total: number | null;
  classification: string | null;
  evaluation_notes: string | null;
  evaluated_at: string | null;
}

interface EvaluationFormData {
  score_comunicacao: string;
  score_processos_procedimentos: string;
  score_conducao_atendimento: string;
  score_encerramento: string;
  falha_critica: boolean;
  parecer_geral: string;
  evaluation_notes: string;
}

interface Personal {
  id: string;
  personal_date: string;
  consultant_name: string;
  supervisor_name: string;
  reason: string;
  observed_failures: string | null;
  applied_guidance: string | null;
  receptiveness_level: string | null;
  receptiveness_notes: string | null;
}

export function Mentorias() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct, setSelectedProduct } = useProduct();
  const [sessions, setSessions] = useState<MentoringSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pendente' | 'concluida'>('all');
  const [showModal, setShowModal] = useState(false);
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [sessionToEvaluate, setSessionToEvaluate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [consultants, setConsultants] = useState<Array<{ id: string; name: string }>>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [formData, setFormData] = useState({
    consultant_id: '',
    title: '',
    type: 'individual',
    session_date: new Date().toISOString().split('T')[0],
    duration_minutes: '',
    description: ''
  });

  const [evaluationData, setEvaluationData] = useState<EvaluationFormData>({
    score_comunicacao: '',
    score_processos_procedimentos: '',
    score_conducao_atendimento: '',
    score_encerramento: '',
    falha_critica: false,
    parecer_geral: '',
    evaluation_notes: ''
  });

  const [personals, setPersonals] = useState<Personal[]>([]);
  const [showPersonalModal, setShowPersonalModal] = useState(false);
  const [personalFormData, setPersonalFormData] = useState({
    consultant_id: '',
    personal_date: new Date().toISOString().split('T')[0],
    reason: '',
    observed_failures: '',
    applied_guidance: '',
    receptiveness_level: '',
    receptiveness_notes: ''
  });

  useEffect(() => {
    if (profile) {
      loadSessions();
      loadConsultants();
      loadPersonals();
    }
  }, [profile, selectedProduct]);

  const calculateTotalScore = (data: EvaluationFormData): number => {
    const scores = [
      parseFloat(data.score_comunicacao) || 0,
      parseFloat(data.score_processos_procedimentos) || 0,
      parseFloat(data.score_conducao_atendimento) || 0,
      parseFloat(data.score_encerramento) || 0
    ];

    const total = scores.reduce((acc, score) => acc + score, 0) / scores.length;

    if (data.falha_critica) {
      return Math.min(total, 49);
    }

    return Math.round(total * 100) / 100;
  };

  const getClassification = (score: number): string => {
    if (score >= 95) return 'excelente';
    if (score >= 75) return 'satisfatorio';
    if (score >= 50) return 'necessita_melhoria';
    return 'critico';
  };

  const getClassificationBadge = (classification: string | null, score: number | null) => {
    if (!classification || score === null) return null;

    const badges: Record<string, { icon: string; text: string; style: string; darkStyle: string }> = {
      excelente: {
        icon: '🟢',
        text: `Excelente (${score.toFixed(0)} pts)`,
        style: 'bg-green-50 text-green-700 border border-green-200',
        darkStyle: 'bg-green-500/20 text-green-400 border border-green-500/30'
      },
      satisfatorio: {
        icon: '🟡',
        text: `Satisfatório (${score.toFixed(0)} pts)`,
        style: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
        darkStyle: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
      },
      necessita_melhoria: {
        icon: '🟠',
        text: `Necessita Melhoria (${score.toFixed(0)} pts)`,
        style: 'bg-orange-50 text-orange-700 border border-orange-200',
        darkStyle: 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
      },
      critico: {
        icon: '🔴',
        text: `Crítico (${score.toFixed(0)} pts)`,
        style: 'bg-red-50 text-red-700 border border-red-200',
        darkStyle: 'bg-red-500/20 text-red-400 border border-red-500/30'
      }
    };

    const badge = badges[classification];
    if (!badge) return null;

    return {
      icon: badge.icon,
      text: badge.text,
      style: theme === 'dark' ? badge.darkStyle : badge.style
    };
  };

  const loadSessions = async () => {
    if (!profile) return;

    try {
      let consultantIds: string[] | null = null;
      if (selectedProduct && selectedProduct !== 'all' && selectedProduct !== '') {
        const { data: consultantData, error: consultantError } = await supabase
          .from('consultants')
          .select('id')
          .eq('product', selectedProduct);

        if (consultantError) throw consultantError;
        consultantIds = consultantData?.map(c => c.id) || [];

        if (consultantIds.length === 0) {
          setSessions([]);
          setLoading(false);
          return;
        }
      }

      let query = supabase
        .from('mentoring_sessions')
        .select('*');

      if (consultantIds) {
        query = query.in('consultant_id', consultantIds);
      }

      const { data: sessionsData, error } = await query
        .order('session_date', { ascending: false })
        .limit(50);

      if (error) throw error;

      const { data: consultantsData } = await supabase
        .from('consultants')
        .select('id, profile_id');

      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name');

      const consultantsMap = new Map(consultantsData?.map(c => [c.id, c.profile_id]) || []);
      const profilesMap = new Map(profilesData?.map(p => [p.id, p.full_name]) || []);

      const formattedSessions = sessionsData
        ?.filter((session: any) => {
          const profileId = consultantsMap.get(session.consultant_id);
          return profileId && profilesMap.has(profileId) && profilesMap.has(session.mentor_id);
        })
        .map((session: any) => {
          const profileId = consultantsMap.get(session.consultant_id);
          return {
            id: session.id,
            session_date: session.session_date,
            type: session.type,
            title: session.title,
            status: session.status,
            duration_minutes: session.duration_minutes,
            consultant_name: profilesMap.get(profileId) || 'Desconhecido',
            mentor_name: profilesMap.get(session.mentor_id) || 'Desconhecido',
            score_comunicacao: session.score_comunicacao,
            score_processos_procedimentos: session.score_processos_procedimentos,
            score_conducao_atendimento: session.score_conducao_atendimento,
            score_encerramento: session.score_encerramento,
            falha_critica: session.falha_critica,
            parecer_geral: session.parecer_geral,
            score_total: session.score_total,
            classification: session.classification,
            evaluation_notes: session.evaluation_notes,
            evaluated_at: session.evaluated_at
          };
        }) || [];

      setSessions(formattedSessions);
    } catch (error) {
      console.error('Error loading sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConsultants = async () => {
    try {
      let query = supabase
        .from('collaborator_consolidated_stats')
        .select('consultant_id, full_name, product')
        .eq('status', 'ativo')
        .not('consultant_id', 'is', null);

      if (selectedProduct && selectedProduct !== 'all' && selectedProduct !== '') {
        query = query.eq('product', selectedProduct);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading consultants:', error);
        throw error;
      }

      const formattedConsultants = data
        ?.map(c => ({
          id: c.consultant_id,
          name: c.full_name
        }))
        .sort((a, b) => a.name.localeCompare(b.name)) || [];

      setConsultants(formattedConsultants);
    } catch (error) {
      console.error('Error in loadConsultants:', error);
      setConsultants([]);
    }
  };

  const loadPersonals = async () => {
    if (!profile) return;

    try {
      let consultantIds: string[] | null = null;
      if (selectedProduct && selectedProduct !== 'all' && selectedProduct !== '') {
        const { data: consultantData, error: consultantError } = await supabase
          .from('consultants')
          .select('id')
          .eq('product', selectedProduct);

        if (consultantError) throw consultantError;
        consultantIds = consultantData?.map(c => c.id) || [];

        if (consultantIds.length === 0) {
          setPersonals([]);
          return;
        }
      }

      let query = supabase
        .from('personals')
        .select('*');

      if (consultantIds) {
        query = query.in('consultant_id', consultantIds);
      }

      const { data: personalsData, error } = await query
        .order('personal_date', { ascending: false })
        .limit(50);

      if (error) throw error;

      const { data: consultantsData } = await supabase
        .from('consultants')
        .select('id, profile_id');

      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name');

      const consultantsMap = new Map(consultantsData?.map(c => [c.id, c.profile_id]) || []);
      const profilesMap = new Map(profilesData?.map(p => [p.id, p.full_name]) || []);

      const formattedPersonals = personalsData
        ?.filter((personal: any) => {
          const profileId = consultantsMap.get(personal.consultant_id);
          return profileId && profilesMap.has(profileId) && profilesMap.has(personal.supervisor_id);
        })
        .map((personal: any) => {
          const profileId = consultantsMap.get(personal.consultant_id);
          return {
            id: personal.id,
            personal_date: personal.personal_date,
            consultant_name: profilesMap.get(profileId) || 'Desconhecido',
            supervisor_name: profilesMap.get(personal.supervisor_id) || 'Desconhecido',
            reason: personal.reason,
            observed_failures: personal.observed_failures,
            applied_guidance: personal.applied_guidance,
            receptiveness_level: personal.receptiveness_level,
            receptiveness_notes: personal.receptiveness_notes
          };
        }) || [];

      setPersonals(formattedPersonals);
    } catch (error) {
      console.error('Error loading personals:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const { error } = await supabase.from('mentoring_sessions').insert({
        consultant_id: formData.consultant_id,
        mentor_id: profile.id,
        title: formData.title,
        type: formData.type,
        session_date: formData.session_date,
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
        description: formData.description || null,
        status: 'pendente'
      });

      if (error) throw error;

      setShowModal(false);
      setFormData({
        consultant_id: '',
        title: '',
        type: 'individual',
        session_date: new Date().toISOString().split('T')[0],
        duration_minutes: '',
        description: ''
      });
      loadSessions();
    } catch (error) {
      console.error('Error creating mentoring session:', error);
      alert('Erro ao criar mentoria. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleEvaluationClick = (sessionId: string) => {
    setSessionToEvaluate(sessionId);
    setEvaluationData({
      score_comunicacao: '',
      score_processos_procedimentos: '',
      score_conducao_atendimento: '',
      score_encerramento: '',
      falha_critica: false,
      parecer_geral: '',
      evaluation_notes: ''
    });
    setShowEvaluationModal(true);
  };

  const handleEvaluationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !sessionToEvaluate) return;

    setSaving(true);
    try {
      const totalScore = calculateTotalScore(evaluationData);
      const classification = getClassification(totalScore);

      const { error } = await supabase
        .from('mentoring_sessions')
        .update({
          score_comunicacao: parseFloat(evaluationData.score_comunicacao),
          score_processos_procedimentos: parseFloat(evaluationData.score_processos_procedimentos),
          score_conducao_atendimento: parseFloat(evaluationData.score_conducao_atendimento),
          score_encerramento: parseFloat(evaluationData.score_encerramento),
          falha_critica: evaluationData.falha_critica,
          parecer_geral: evaluationData.parecer_geral || null,
          evaluation_notes: evaluationData.evaluation_notes || null,
          score_total: totalScore,
          classification: classification,
          evaluated_at: new Date().toISOString(),
          evaluated_by: profile.id,
          status: 'concluida'
        })
        .eq('id', sessionToEvaluate);

      if (error) throw error;

      setShowEvaluationModal(false);
      setSessionToEvaluate(null);
      loadSessions();
    } catch (error) {
      console.error('Error saving evaluation:', error);
      alert('Erro ao salvar avaliação. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (sessionId: string) => {
    setSessionToDelete(sessionId);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!sessionToDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('mentoring_sessions')
        .delete()
        .eq('id', sessionToDelete);

      if (error) throw error;

      setShowDeleteModal(false);
      setSessionToDelete(null);
      loadSessions();
    } catch (error) {
      console.error('Error deleting mentoring session:', error);
      alert('Erro ao excluir mentoria. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  };

  const handlePersonalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const { error } = await supabase.from('personals').insert({
        consultant_id: personalFormData.consultant_id,
        supervisor_id: profile.id,
        personal_date: personalFormData.personal_date,
        reason: personalFormData.reason,
        observed_failures: personalFormData.observed_failures || null,
        applied_guidance: personalFormData.applied_guidance || null,
        receptiveness_level: personalFormData.receptiveness_level || null,
        receptiveness_notes: personalFormData.receptiveness_notes || null
      });

      if (error) throw error;

      setShowPersonalModal(false);
      setPersonalFormData({
        consultant_id: '',
        personal_date: new Date().toISOString().split('T')[0],
        reason: '',
        observed_failures: '',
        applied_guidance: '',
        receptiveness_level: '',
        receptiveness_notes: ''
      });
      loadPersonals();
    } catch (error) {
      console.error('Error creating personal:', error);
      alert('Erro ao criar personal. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const filteredSessions = sessions.filter((session) =>
    filter === 'all' ? true : session.status === filter
  );

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      individual: 'Individual',
      grupo: 'Grupo',
      acompanhamento: 'Acompanhamento',
      corretiva: 'Corretiva',
      desenvolvimento: 'Desenvolvimento',
    };
    return labels[type] || type;
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pendente: 'bg-orange-50 text-orange-700',
      em_progresso: 'bg-blue-50 text-blue-700',
      concluida: 'bg-green-50 text-green-700',
      cancelada: 'bg-red-50 text-red-700',
    };
    const labels: Record<string, string> = {
      pendente: 'Pendente',
      em_progresso: 'Em Progresso',
      concluida: 'Concluída',
      cancelada: 'Cancelada',
    };
    return { style: styles[status] || '', label: labels[status] || status };
  };

  const stats = {
    total: sessions.length,
    pendentes: sessions.filter((s) => s.status === 'pendente').length,
    emProgresso: sessions.filter((s) => s.status === 'em_progresso').length,
    concluidas: sessions.filter((s) => s.status === 'concluida').length,
  };

  const exportData = filteredSessions.map(session => ({
    'Data': new Date(session.session_date).toLocaleDateString('pt-BR'),
    'Tipo': getTypeLabel(session.type),
    'Título': session.title,
    'Consultor': session.consultant_name,
    'Mentor': session.mentor_name,
    'Status': getStatusBadge(session.status).label,
    'Duração (min)': session.duration_minutes || '-',
    'Pontuação Total': session.score_total?.toFixed(0) || '-',
    'Classificação': session.classification || '-',
    'Comunicação': session.score_comunicacao || '-',
    'Processos': session.score_processos_procedimentos || '-',
    'Condução': session.score_conducao_atendimento || '-',
    'Encerramento': session.score_encerramento || '-',
    'Falha Crítica': session.falha_critica ? 'Sim' : 'Não'
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Mentorias e Ações Corretivas</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Acompanhe intervenções e desenvolvimento individual</p>
        </div>

        <div className="flex flex-wrap gap-2">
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
            filename="mentorias"
            sheetName="Mentorias"
          />
          <button
            onClick={() => setShowPersonalModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Eye className="w-4 h-4" />
            Novo Personal
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova Mentoria
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-blue-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-50'
            }`}>
              <UserCog className={`w-6 h-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
              }`} />
            </div>
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Total</p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>{stats.total}</p>
            </div>
          </div>
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-yellow-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-yellow-500/20' : 'bg-yellow-50'
            }`}>
              <Clock className={`w-6 h-6 ${
                theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
              }`} />
            </div>
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Pendentes</p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>{stats.pendentes}</p>
            </div>
          </div>
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-orange-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-orange-500/20' : 'bg-orange-50'
            }`}>
              <AlertTriangle className={`w-6 h-6 ${
                theme === 'dark' ? 'text-orange-400' : 'text-orange-600'
              }`} />
            </div>
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Em Progresso</p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>{stats.emProgresso}</p>
            </div>
          </div>
        </div>

        <div className={`rounded-xl shadow-sm p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-green-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-green-500/20' : 'bg-green-50'
            }`}>
              <CheckCircle className={`w-6 h-6 ${
                theme === 'dark' ? 'text-green-400' : 'text-green-600'
              }`} />
            </div>
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Concluídas</p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>{stats.concluidas}</p>
            </div>
          </div>
        </div>
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : theme === 'dark'
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Todas
          </button>
          <button
            onClick={() => setFilter('pendente')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'pendente'
                ? 'bg-blue-600 text-white'
                : theme === 'dark'
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Pendentes
          </button>
          <button
            onClick={() => setFilter('concluida')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'concluida'
                ? 'bg-blue-600 text-white'
                : theme === 'dark'
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Concluídas
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
              theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
            }`}></div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-12">
            <Users className={`w-12 h-12 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Nenhuma mentoria encontrada</h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Comece agendando uma nova sessão de mentoria.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSessions.map((session) => {
              const statusBadge = getStatusBadge(session.status);
              const classificationBadge = getClassificationBadge(session.classification, session.score_total);

              return (
                <div
                  key={session.id}
                  className={`rounded-lg p-4 transition-shadow ${
                    theme === 'dark'
                      ? 'border border-gray-700 hover:border-cyan-500/40'
                      : 'border border-gray-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{session.title}</h4>
                      <p className={`text-sm mt-1 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {session.consultant_name} • {session.mentor_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge.style}`}>
                        {statusBadge.label}
                      </span>
                      {session.status === 'pendente' && (
                        <button
                          onClick={() => handleEvaluationClick(session.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            theme === 'dark'
                              ? 'hover:bg-blue-500/20 text-blue-400 hover:text-blue-300'
                              : 'hover:bg-blue-50 text-blue-600 hover:text-blue-700'
                          }`}
                          title="Avaliar mentoria"
                        >
                          <ClipboardCheck className="w-4 h-4" />
                        </button>
                      )}
                      {profile?.role === 'administrador' && (
                        <button
                          onClick={() => handleDeleteClick(session.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            theme === 'dark'
                              ? 'hover:bg-red-500/20 text-red-400 hover:text-red-300'
                              : 'hover:bg-red-50 text-red-600 hover:text-red-700'
                          }`}
                          title="Excluir mentoria"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {classificationBadge && (
                    <div className="mb-3">
                      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium ${classificationBadge.style}`}>
                        <span className="text-lg">{classificationBadge.icon}</span>
                        <span>{classificationBadge.text}</span>
                      </div>
                    </div>
                  )}

                  <div className={`flex items-center gap-4 text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(session.session_date).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100'
                    }`}>
                      {getTypeLabel(session.type)}
                    </span>
                    {session.duration_minutes && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {session.duration_minutes} min
                      </span>
                    )}
                    {session.falha_critica && (
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                        theme === 'dark' ? 'bg-red-500/20 text-red-400' : 'bg-red-50 text-red-700'
                      }`}>
                        <AlertTriangle className="w-3 h-3" />
                        Falha Crítica
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <h2 className={`text-xl font-bold mb-4 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>Acompanhamentos Presenciais (Personals)</h2>

        {personals.length === 0 ? (
          <div className="text-center py-12">
            <Eye className={`w-12 h-12 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Nenhum personal registrado</h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Registre acompanhamentos presenciais com consultores.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {personals.map((personal) => (
              <div
                key={personal.id}
                className={`rounded-lg p-4 transition-shadow ${
                  theme === 'dark'
                    ? 'border border-gray-700 hover:border-cyan-500/40'
                    : 'border border-gray-200 hover:shadow-md'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h4 className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{personal.consultant_name}</h4>
                    <p className={`text-sm mt-1 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Supervisor: {personal.supervisor_name}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    <Calendar className="w-4 h-4" />
                    {new Date(personal.personal_date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <div className="space-y-2">
                  <div>
                    <p className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>Motivo:</p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>{personal.reason}</p>
                  </div>

                  {personal.observed_failures && (
                    <div>
                      <p className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Falhas Observadas:</p>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{personal.observed_failures}</p>
                    </div>
                  )}

                  {personal.applied_guidance && (
                    <div>
                      <p className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Orientações Aplicadas:</p>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{personal.applied_guidance}</p>
                    </div>
                  )}

                  {personal.receptiveness_level && (
                    <div>
                      <p className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Grau de Receptividade:</p>
                      <p className={`text-sm capitalize ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{personal.receptiveness_level}</p>
                    </div>
                  )}

                  {personal.receptiveness_notes && (
                    <div>
                      <p className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Observações sobre Receptividade:</p>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{personal.receptiveness_notes}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Nova Mentoria</h2>
              <button
                onClick={() => setShowModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            {consultants.length === 0 && (
              <div className={`mx-6 mt-4 p-3 rounded-lg ${
                theme === 'dark' ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-yellow-50 border border-yellow-200'
              }`}>
                <p className={`text-sm ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-800'}`}>
                  Nenhum consultor ativo encontrado{selectedProduct ? ` para o produto "${selectedProduct}"` : ''}.
                  {selectedProduct ? ' Tente selecionar "Todos os Produtos" no filtro acima ou' : ' Verifique se há'} consultores ativos cadastrados.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Consultor
                </label>
                <select
                  required
                  value={formData.consultant_id}
                  onChange={(e) => setFormData({ ...formData, consultant_id: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione um consultor</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Ex: Mentoria de Performance"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Tipo
                  </label>
                  <select
                    required
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  >
                    <option value="individual">Individual</option>
                    <option value="grupo">Grupo</option>
                    <option value="acompanhamento">Acompanhamento</option>
                    <option value="corretiva">Corretiva</option>
                    <option value="desenvolvimento">Desenvolvimento</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Data da Sessão
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.session_date}
                    onChange={(e) => setFormData({ ...formData, session_date: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Duração (minutos)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Ex: 60"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Observações
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Adicione observações sobre a mentoria..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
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
                  {saving ? 'Salvando...' : 'Criar Mentoria'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEvaluationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <div className="flex items-center gap-3">
                <Award className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Avaliar Mentoria</h2>
              </div>
              <button
                onClick={() => {
                  setShowEvaluationModal(false);
                  setSessionToEvaluate(null);
                }}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleEvaluationSubmit} className="p-6 space-y-6">
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-blue-50 border border-blue-200'
              }`}>
                <p className={`text-sm ${theme === 'dark' ? 'text-blue-300' : 'text-blue-700'}`}>
                  Avalie cada critério de 0 a 100 pontos. A pontuação final será calculada automaticamente e a classificação será atribuída conforme a nota.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Comunicação (0-100)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={evaluationData.score_comunicacao}
                    onChange={(e) => setEvaluationData({ ...evaluationData, score_comunicacao: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                    placeholder="0"
                  />
                  <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    Clareza, empatia e linguagem adequada
                  </p>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Processos e Procedimentos (0-100)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={evaluationData.score_processos_procedimentos}
                    onChange={(e) => setEvaluationData({ ...evaluationData, score_processos_procedimentos: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                    placeholder="0"
                  />
                  <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    Seguimento de protocolos e normas
                  </p>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Condução do Atendimento (0-100)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={evaluationData.score_conducao_atendimento}
                    onChange={(e) => setEvaluationData({ ...evaluationData, score_conducao_atendimento: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                    placeholder="0"
                  />
                  <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    Proatividade e resolução de problemas
                  </p>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Encerramento (0-100)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={evaluationData.score_encerramento}
                    onChange={(e) => setEvaluationData({ ...evaluationData, score_encerramento: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                    placeholder="0"
                  />
                  <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    Conclusão adequada e confirmação
                  </p>
                </div>
              </div>

              <div>
                <label className={`flex items-center gap-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  <input
                    type="checkbox"
                    checked={evaluationData.falha_critica}
                    onChange={(e) => setEvaluationData({ ...evaluationData, falha_critica: e.target.checked })}
                    className="w-4 h-4 rounded text-red-600 focus:ring-red-500"
                  />
                  <span className="text-sm font-medium">Falha Crítica</span>
                </label>
                <p className={`text-xs mt-1 ml-6 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                  Marque se houve erro que comprometeu gravemente o atendimento (limita pontuação a 49)
                </p>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Descrição do Atendimento
                </label>
                <textarea
                  required
                  value={evaluationData.evaluation_notes}
                  onChange={(e) => setEvaluationData({ ...evaluationData, evaluation_notes: e.target.value })}
                  rows={4}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Descreva detalhes do atendimento avaliado..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Parecer Geral
                </label>
                <textarea
                  value={evaluationData.parecer_geral}
                  onChange={(e) => setEvaluationData({ ...evaluationData, parecer_geral: e.target.value })}
                  rows={3}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Adicione comentários gerais sobre o desempenho..."
                />
              </div>

              {evaluationData.score_comunicacao && evaluationData.score_processos_procedimentos &&
               evaluationData.score_conducao_atendimento && evaluationData.score_encerramento && (
                <div className={`p-4 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-100'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className={`font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Pontuação Total:
                    </span>
                    <span className={`text-2xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`}>
                      {calculateTotalScore(evaluationData).toFixed(0)} pontos
                    </span>
                  </div>
                  <div className="mt-2">
                    {(() => {
                      const score = calculateTotalScore(evaluationData);
                      const classification = getClassification(score);
                      const badge = getClassificationBadge(classification, score);

                      return badge ? (
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium ${badge.style}`}>
                          <span className="text-lg">{badge.icon}</span>
                          <span>{badge.text}</span>
                        </div>
                      ) : null;
                    })()}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEvaluationModal(false);
                    setSessionToEvaluate(null);
                  }}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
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
                  {saving ? 'Salvando Avaliação...' : 'Salvar Avaliação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-md w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Confirmar Exclusão</h2>
            </div>

            <div className="p-6">
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                Tem certeza que deseja excluir esta mentoria? Esta ação não pode ser desfeita.
              </p>
            </div>

            <div className="flex justify-end gap-3 p-6 pt-0">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setSessionToDelete(null);
                }}
                disabled={deleting}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
                    : 'border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPersonalModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <div className="flex items-center gap-3">
                <Eye className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-green-600'}`} />
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Novo Acompanhamento Presencial</h2>
              </div>
              <button
                onClick={() => setShowPersonalModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            {consultants.length === 0 && (
              <div className={`mx-6 mt-4 p-3 rounded-lg ${
                theme === 'dark' ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-yellow-50 border border-yellow-200'
              }`}>
                <p className={`text-sm ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-800'}`}>
                  Nenhum consultor ativo encontrado{selectedProduct ? ` para o produto "${selectedProduct}"` : ''}.
                  {selectedProduct ? ' Tente selecionar "Todos os Produtos" no filtro acima ou' : ' Verifique se há'} consultores ativos cadastrados.
                </p>
              </div>
            )}

            <form onSubmit={handlePersonalSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Consultor
                </label>
                <select
                  required
                  value={personalFormData.consultant_id}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, consultant_id: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione um consultor</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data do Personal
                </label>
                <input
                  type="date"
                  required
                  value={personalFormData.personal_date}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, personal_date: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Motivo do Personal
                </label>
                <select
                  required
                  value={personalFormData.reason}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, reason: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione o motivo</option>
                  <option value="Solicitado pela gestão">Solicitado pela gestão</option>
                  <option value="Solicitado pelo consultor">Solicitado pelo consultor</option>
                  <option value="Outros">Outros</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Falhas Observadas
                </label>
                <textarea
                  value={personalFormData.observed_failures}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, observed_failures: e.target.value })}
                  rows={4}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Liste as falhas observadas durante o acompanhamento..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Orientações Aplicadas
                </label>
                <textarea
                  value={personalFormData.applied_guidance}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, applied_guidance: e.target.value })}
                  rows={4}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Descreva as orientações aplicadas ao consultor..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Grau de Receptividade do Consultor
                </label>
                <select
                  value={personalFormData.receptiveness_level}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, receptiveness_level: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione o grau de receptividade</option>
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Observações sobre Receptividade
                </label>
                <textarea
                  value={personalFormData.receptiveness_notes}
                  onChange={(e) => setPersonalFormData({ ...personalFormData, receptiveness_notes: e.target.value })}
                  rows={3}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Adicione observações sobre a receptividade do consultor..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPersonalModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Registrar Personal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
