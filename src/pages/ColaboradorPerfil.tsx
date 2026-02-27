import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Users, Mail, Phone, Calendar, Target, AlertTriangle,
  Clock, FileText, TrendingUp, Award, CheckCircle, XCircle, User, GraduationCap
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

interface ConsultantProfile {
  id: string;
  profile_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  job_title: string;
  department: string;
  product: string;
  behavioral_description: string | null;
  hour_bank_balance: number | null;
  profile_test_result: string | null;
  profile_test_date: string | null;
}

interface Absence {
  id: string;
  absence_date: string;
  type: string;
  description: string;
  document_url: string | null;
  status: string;
}

interface Occurrence {
  id: string;
  occurrence_date: string;
  description: string;
  required_action: string;
  status: string;
  resolution_date: string | null;
  resolution_notes: string | null;
}

interface Personal {
  id: string;
  personal_date: string;
  reason: string;
  observed_failures: string | null;
  applied_guidance: string | null;
  receptiveness_score: number | null;
  commitment_to_improvement: string | null;
}

interface Goal {
  id: string;
  metric_name: string;
  target_value: number;
  current_value: number;
  percentage: number;
  period: string;
  end_date: string;
}

interface Training {
  id: string;
  title: string;
  description: string | null;
  category: string;
  training_date: string;
  training_time: string | null;
  duration_hours: number | null;
  instructor_name: string | null;
  is_mandatory: boolean;
  attended: boolean;
}

export function ColaboradorPerfil() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('geral');
  const [consultant, setConsultant] = useState<ConsultantProfile | null>(null);
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [personals, setPersonals] = useState<Personal[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);

  useEffect(() => {
    if (id) {
      loadConsultantData();
    }
  }, [id]);

  const loadConsultantData = async () => {
    try {
      setLoading(true);

      const { data: statsData, error: statsError } = await supabase
        .from('collaborator_consolidated_stats')
        .select('*')
        .eq('consultant_id', id)
        .single();

      if (statsError) throw statsError;

      setConsultant({
        id: statsData.consultant_id,
        profile_id: statsData.profile_id,
        full_name: statsData.full_name,
        email: statsData.email,
        phone: statsData.phone,
        role: 'consultor',
        status: statsData.status,
        job_title: statsData.job_title,
        department: statsData.department,
        product: statsData.product,
        behavioral_description: statsData.behavioral_description,
        hour_bank_balance: statsData.hour_bank_balance,
        profile_test_result: statsData.profile_test_result,
        profile_test_date: statsData.profile_test_date,
      });

      const [absencesRes, occurrencesRes, personalsRes, goalsRes, trainingsRes] = await Promise.all([
        supabase
          .from('absences')
          .select('*')
          .eq('consultant_id', id)
          .order('absence_date', { ascending: false }),
        supabase
          .from('occurrences')
          .select('*')
          .eq('consultant_id', id)
          .order('occurrence_date', { ascending: false }),
        supabase
          .from('personals')
          .select('*')
          .eq('consultant_id', id)
          .order('personal_date', { ascending: false }),
        supabase
          .from('goals')
          .select('*')
          .eq('consultant_id', id)
          .gte('end_date', new Date().toISOString().split('T')[0])
          .order('end_date', { ascending: false }),
        supabase
          .from('training_participants')
          .select(`
            training_id,
            attended,
            trainings:training_id (
              id,
              title,
              description,
              category,
              training_date,
              training_time,
              duration_hours,
              instructor_name,
              is_mandatory
            )
          `)
          .eq('consultant_id', id)
          .order('created_at', { ascending: false }),
      ]);

      if (absencesRes.data) setAbsences(absencesRes.data);
      if (occurrencesRes.data) setOccurrences(occurrencesRes.data);
      if (personalsRes.data) setPersonals(personalsRes.data);

      if (trainingsRes.data) {
        const trainingsList = trainingsRes.data
          .filter((p: any) => p.trainings)
          .map((p: any) => ({
            ...p.trainings,
            attended: p.attended
          }));
        setTrainings(trainingsList);
      }

      if (goalsRes.data) {
        const goalsWithProgress = await Promise.all(
          goalsRes.data.map(async (goal: any) => {
            const { data: progress } = await supabase
              .from('goal_progress')
              .select('current_value')
              .eq('goal_id', goal.id)
              .order('progress_date', { ascending: false })
              .limit(1)
              .maybeSingle();

            const currentValue = progress?.current_value || 0;
            const percentage = (currentValue / goal.target_value) * 100;

            return {
              id: goal.id,
              metric_name: goal.metric_name,
              target_value: goal.target_value,
              current_value: currentValue,
              percentage,
              period: goal.period,
              end_date: goal.end_date,
            };
          })
        );
        setGoals(goalsWithProgress);
      }
    } catch (error) {
      console.error('Error loading consultant data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'ativo':
        return theme === 'dark' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700';
      case 'inativo':
        return theme === 'dark' ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700';
      case 'ferias':
        return theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700';
      case 'afastado':
        return theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700';
      default:
        return theme === 'dark' ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-100 text-gray-700';
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-emerald-500';
    if (percentage >= 75) return 'bg-blue-500';
    if (percentage >= 50) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const tabs = [
    { id: 'geral', label: 'Informações Gerais', icon: User },
    { id: 'comportamental', label: 'Descrição Comportamental', icon: Users },
    { id: 'pontualidade', label: 'Banco de Horas', icon: Clock },
    { id: 'faltas', label: 'Atestados e Faltas', icon: Calendar },
    { id: 'perfil', label: 'Teste de Perfil', icon: Award },
    { id: 'ocorrencias', label: 'Ocorrências', icon: AlertTriangle },
    { id: 'personals', label: 'Acompanhamentos', icon: FileText },
    { id: 'metas', label: 'Metas', icon: Target },
    { id: 'treinamentos', label: 'Treinamentos', icon: GraduationCap },
  ];

  if (loading) {
    return (
      <div className={`min-h-screen transition-colors duration-300 ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
          : 'bg-gradient-to-br from-slate-50 via-white to-cyan-50/30'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className={`h-20 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-slate-200'}`} />
            <div className={`h-96 rounded-xl ${theme === 'dark' ? 'bg-gray-800' : 'bg-slate-200'}`} />
          </div>
        </div>
      </div>
    );
  }

  if (!consultant) {
    return (
      <div className={`min-h-screen transition-colors duration-300 ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
          : 'bg-gradient-to-br from-slate-50 via-white to-cyan-50/30'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-16">
            <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Colaborador não encontrado
            </h3>
            <button
              onClick={() => navigate('/colaboradores')}
              className={`mt-4 px-4 py-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
                  : 'bg-cyan-600 hover:bg-cyan-700 text-white'
              }`}
            >
              Voltar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark'
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
        : 'bg-gradient-to-br from-slate-50 via-white to-cyan-50/30'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/colaboradores')}
            className={`flex items-center gap-2 mb-4 text-sm transition-colors ${
              theme === 'dark'
                ? 'text-gray-400 hover:text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para Colaboradores
          </button>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-800/50 border-gray-700'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-start gap-6">
              <div className={`h-24 w-24 rounded-full flex items-center justify-center text-3xl font-bold flex-shrink-0 ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-cyan-400'
                  : 'bg-gradient-to-br from-cyan-100 to-blue-100 text-cyan-700'
              }`}>
                {consultant.full_name?.charAt(0).toUpperCase() || 'C'}
              </div>
              <div className="flex-1">
                <h1 className={`text-3xl font-bold mb-2 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  {consultant.full_name}
                </h1>
                <p className={`text-lg mb-4 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>
                  {consultant.job_title || 'Sem cargo'}
                </p>
                <div className="flex flex-wrap gap-3">
                  <span className={`text-sm px-3 py-1.5 rounded-full ${getStatusBadgeColor(consultant.status)}`}>
                    {consultant.status?.charAt(0).toUpperCase() + consultant.status?.slice(1) || 'Ativo'}
                  </span>
                  <span className={`text-sm px-3 py-1.5 rounded-full ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {consultant.department || 'Vendas'}
                  </span>
                  <span className={`text-sm px-3 py-1.5 rounded-full ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {consultant.product}
                  </span>
                  <span className={`text-sm px-3 py-1.5 rounded-full capitalize ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {consultant.role}
                  </span>
                </div>
                <div className={`flex items-center gap-6 mt-4 text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                }`}>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    {consultant.email}
                  </div>
                  {consultant.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      {consultant.phone}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className={`rounded-2xl border overflow-hidden ${
          theme === 'dark'
            ? 'bg-gray-800/50 border-gray-700'
            : 'bg-white border-slate-100'
        }`}>
          <div className={`flex overflow-x-auto ${
            theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-slate-200'
          }`}>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? theme === 'dark'
                        ? 'border-cyan-500 text-cyan-400 bg-gray-700/50'
                        : 'border-cyan-500 text-cyan-600 bg-cyan-50'
                      : theme === 'dark'
                      ? 'border-transparent text-gray-400 hover:text-gray-300'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6">
            {/* Tab: Informações Gerais */}
            {activeTab === 'geral' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Nome Completo
                    </label>
                    <p className={`text-lg ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {consultant.full_name}
                    </p>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Email
                    </label>
                    <p className={`text-lg ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {consultant.email}
                    </p>
                  </div>
                  {consultant.phone && (
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                      }`}>
                        Telefone
                      </label>
                      <p className={`text-lg ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>
                        {consultant.phone}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Cargo
                    </label>
                    <p className={`text-lg ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {consultant.job_title || 'Sem cargo'}
                    </p>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Departamento
                    </label>
                    <p className={`text-lg ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {consultant.department || 'Vendas'}
                    </p>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Produto
                    </label>
                    <p className={`text-lg ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {consultant.product}
                    </p>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Perfil do Sistema
                    </label>
                    <p className={`text-lg capitalize ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {consultant.role}
                    </p>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      Status
                    </label>
                    <span className={`inline-block text-sm px-3 py-1.5 rounded-full ${getStatusBadgeColor(consultant.status)}`}>
                      {consultant.status?.charAt(0).toUpperCase() + consultant.status?.slice(1) || 'Ativo'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Descrição Comportamental */}
            {activeTab === 'comportamental' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Descrição Comportamental
                </h3>
                {consultant.behavioral_description ? (
                  <div className={`rounded-xl p-6 ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <p className={`text-base leading-relaxed whitespace-pre-wrap ${
                      theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                    }`}>
                      {consultant.behavioral_description}
                    </p>
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <Users className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhuma descrição comportamental cadastrada
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Banco de Horas */}
            {activeTab === 'pontualidade' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Banco de Horas
                </h3>
                <div className={`rounded-xl p-6 ${
                  theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                }`}>
                  <div className="flex items-center justify-center mb-6">
                    <div className="text-center">
                      <div className={`flex items-center justify-center gap-2 mb-2`}>
                        <Clock className={`h-12 w-12 ${
                          (consultant.hour_bank_balance || 0) >= 0
                            ? 'text-emerald-500'
                            : 'text-red-500'
                        }`} />
                      </div>
                      <div className={`text-6xl font-bold mb-2 ${
                        (consultant.hour_bank_balance || 0) >= 0
                          ? 'text-emerald-500'
                          : 'text-red-500'
                      }`}>
                        {(consultant.hour_bank_balance || 0) >= 0 ? '+' : ''}
                        {Math.floor(Math.abs(consultant.hour_bank_balance || 0) / 60)}h{String(Math.abs(consultant.hour_bank_balance || 0) % 60).padStart(2, '0')}
                      </div>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Saldo atual
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className={`rounded-lg p-4 text-center ${
                      theme === 'dark' ? 'bg-emerald-500/10' : 'bg-emerald-50'
                    }`}>
                      <p className={`text-xs mb-1 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Crédito
                      </p>
                      <p className="text-2xl font-bold text-emerald-500">
                        {(consultant.hour_bank_balance || 0) >= 0
                          ? `${Math.floor((consultant.hour_bank_balance || 0) / 60)}h${String((consultant.hour_bank_balance || 0) % 60).padStart(2, '0')}`
                          : '0h00'
                        }
                      </p>
                    </div>
                    <div className={`rounded-lg p-4 text-center ${
                      theme === 'dark' ? 'bg-red-500/10' : 'bg-red-50'
                    }`}>
                      <p className={`text-xs mb-1 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Débito
                      </p>
                      <p className="text-2xl font-bold text-red-500">
                        {(consultant.hour_bank_balance || 0) < 0
                          ? `${Math.floor(Math.abs(consultant.hour_bank_balance || 0) / 60)}h${String(Math.abs(consultant.hour_bank_balance || 0) % 60).padStart(2, '0')}`
                          : '0h00'
                        }
                      </p>
                    </div>
                  </div>
                  <div className={`mt-4 text-center text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                  }`}>
                    <p>
                      {(consultant.hour_bank_balance || 0) > 0
                        ? 'Colaborador tem horas a receber'
                        : (consultant.hour_bank_balance || 0) < 0
                        ? 'Colaborador tem horas a compensar'
                        : 'Banco de horas em dia'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Atestados e Faltas */}
            {activeTab === 'faltas' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Histórico de Atestados e Faltas
                </h3>
                {absences.length > 0 ? (
                  <div className="space-y-4">
                    {absences.map((absence) => (
                      <div
                        key={absence.id}
                        className={`rounded-xl p-4 border ${
                          theme === 'dark'
                            ? 'bg-gray-700/50 border-gray-600'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <Calendar className={`h-5 w-5 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-slate-400'
                            }`} />
                            <div>
                              <p className={`font-medium ${
                                theme === 'dark' ? 'text-white' : 'text-slate-900'
                              }`}>
                                {new Date(absence.absence_date).toLocaleDateString('pt-BR')}
                              </p>
                              <p className={`text-sm ${
                                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                              }`}>
                                Tipo: {absence.type.charAt(0).toUpperCase() + absence.type.slice(1)}
                              </p>
                            </div>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            absence.status === 'aprovada'
                              ? theme === 'dark'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-emerald-100 text-emerald-700'
                              : absence.status === 'reprovada'
                              ? theme === 'dark'
                                ? 'bg-red-500/20 text-red-400'
                                : 'bg-red-100 text-red-700'
                              : theme === 'dark'
                              ? 'bg-orange-500/20 text-orange-400'
                              : 'bg-orange-100 text-orange-700'
                          }`}>
                            {absence.status.charAt(0).toUpperCase() + absence.status.slice(1)}
                          </span>
                        </div>
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                        }`}>
                          {absence.description}
                        </p>
                        {absence.document_url && (
                          <a
                            href={absence.document_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-2 mt-3 text-sm transition-colors ${
                              theme === 'dark'
                                ? 'text-cyan-400 hover:text-cyan-300'
                                : 'text-cyan-600 hover:text-cyan-700'
                            }`}
                          >
                            <FileText className="h-4 w-4" />
                            Ver documento
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <Calendar className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhuma falta ou atestado registrado
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Teste de Perfil */}
            {activeTab === 'perfil' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Teste de Perfil Comportamental
                </h3>
                {consultant.profile_test_result ? (
                  <div className={`rounded-xl p-6 ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <div className="flex items-center gap-4 mb-4">
                      <Award className={`h-12 w-12 ${
                        theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
                      }`} />
                      <div>
                        <p className={`text-xl font-bold ${
                          theme === 'dark' ? 'text-white' : 'text-slate-900'
                        }`}>
                          {consultant.profile_test_result}
                        </p>
                        {consultant.profile_test_date && (
                          <p className={`text-sm ${
                            theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                          }`}>
                            Realizado em {new Date(consultant.profile_test_date).toLocaleDateString('pt-BR')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <Award className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhum teste de perfil realizado
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Ocorrências */}
            {activeTab === 'ocorrencias' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Histórico de Ocorrências
                </h3>
                {occurrences.length > 0 ? (
                  <div className="space-y-4">
                    {occurrences.map((occurrence) => (
                      <div
                        key={occurrence.id}
                        className={`rounded-xl p-4 border ${
                          theme === 'dark'
                            ? 'bg-gray-700/50 border-gray-600'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <AlertTriangle className={`h-5 w-5 ${
                              occurrence.status === 'concluida'
                                ? 'text-emerald-500'
                                : occurrence.status === 'em_andamento'
                                ? 'text-orange-500'
                                : 'text-red-500'
                            }`} />
                            <div>
                              <p className={`font-medium ${
                                theme === 'dark' ? 'text-white' : 'text-slate-900'
                              }`}>
                                {new Date(occurrence.occurrence_date).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            occurrence.status === 'concluida'
                              ? theme === 'dark'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-emerald-100 text-emerald-700'
                              : occurrence.status === 'em_andamento'
                              ? theme === 'dark'
                                ? 'bg-orange-500/20 text-orange-400'
                                : 'bg-orange-100 text-orange-700'
                              : theme === 'dark'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {occurrence.status === 'em_andamento' ? 'Em Andamento' : occurrence.status.charAt(0).toUpperCase() + occurrence.status.slice(1)}
                          </span>
                        </div>
                        <p className={`text-sm mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                        }`}>
                          <strong>Descrição:</strong> {occurrence.description}
                        </p>
                        <p className={`text-sm mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                        }`}>
                          <strong>Ação necessária:</strong> {occurrence.required_action}
                        </p>
                        {occurrence.resolution_notes && (
                          <p className={`text-sm mt-3 pt-3 border-t ${
                            theme === 'dark'
                              ? 'text-gray-300 border-gray-600'
                              : 'text-slate-700 border-slate-200'
                          }`}>
                            <strong>Resolução:</strong> {occurrence.resolution_notes}
                            {occurrence.resolution_date && (
                              <span className={`block mt-1 text-xs ${
                                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                              }`}>
                                Resolvido em {new Date(occurrence.resolution_date).toLocaleDateString('pt-BR')}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <AlertTriangle className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhuma ocorrência registrada
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Acompanhamentos (Personals) */}
            {activeTab === 'personals' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Histórico de Acompanhamentos
                </h3>
                {personals.length > 0 ? (
                  <div className="space-y-4">
                    {personals.map((personal) => (
                      <div
                        key={personal.id}
                        className={`rounded-xl p-4 border ${
                          theme === 'dark'
                            ? 'bg-gray-700/50 border-gray-600'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <FileText className={`h-5 w-5 ${
                              theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
                            }`} />
                            <div>
                              <p className={`font-medium ${
                                theme === 'dark' ? 'text-white' : 'text-slate-900'
                              }`}>
                                {new Date(personal.personal_date).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                          </div>
                          {personal.receptiveness_score && (
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              personal.receptiveness_score >= 8
                                ? theme === 'dark'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-emerald-100 text-emerald-700'
                                : personal.receptiveness_score >= 6
                                ? theme === 'dark'
                                  ? 'bg-blue-500/20 text-blue-400'
                                  : 'bg-blue-100 text-blue-700'
                                : theme === 'dark'
                                ? 'bg-orange-500/20 text-orange-400'
                                : 'bg-orange-100 text-orange-700'
                            }`}>
                              Receptividade: {personal.receptiveness_score}/10
                            </span>
                          )}
                        </div>
                        <p className={`text-sm mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                        }`}>
                          <strong>Motivo:</strong> {personal.reason}
                        </p>
                        {personal.observed_failures && (
                          <p className={`text-sm mb-2 ${
                            theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                          }`}>
                            <strong>Falhas observadas:</strong> {personal.observed_failures}
                          </p>
                        )}
                        {personal.applied_guidance && (
                          <p className={`text-sm mb-2 ${
                            theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                          }`}>
                            <strong>Orientações aplicadas:</strong> {personal.applied_guidance}
                          </p>
                        )}
                        {personal.commitment_to_improvement && (
                          <p className={`text-sm ${
                            theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                          }`}>
                            <strong>Comprometimento:</strong> {personal.commitment_to_improvement}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <FileText className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhum acompanhamento registrado
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Metas */}
            {activeTab === 'metas' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Metas Ativas
                </h3>
                {goals.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {goals.map((goal) => (
                      <div
                        key={goal.id}
                        className={`rounded-xl p-6 border ${
                          theme === 'dark'
                            ? 'bg-gray-700/50 border-gray-600'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <h4 className={`font-semibold ${
                            theme === 'dark' ? 'text-white' : 'text-slate-900'
                          }`}>
                            {goal.metric_name}
                          </h4>
                          <span className={`text-xl font-bold ${
                            goal.percentage >= 100
                              ? 'text-emerald-500'
                              : goal.percentage >= 75
                              ? 'text-blue-500'
                              : goal.percentage >= 50
                              ? 'text-orange-500'
                              : 'text-red-500'
                          }`}>
                            {goal.percentage.toFixed(1)}%
                          </span>
                        </div>
                        <div className={`h-3 rounded-full overflow-hidden mb-3 ${
                          theme === 'dark' ? 'bg-gray-600' : 'bg-slate-200'
                        }`}>
                          <div
                            className={`h-full transition-all ${getProgressColor(goal.percentage)}`}
                            style={{ width: `${Math.min(goal.percentage, 100)}%` }}
                          />
                        </div>
                        <div className={`flex justify-between text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                        }`}>
                          <span>{goal.current_value} / {goal.target_value}</span>
                          <span>Até {new Date(goal.end_date).toLocaleDateString('pt-BR')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <Target className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhuma meta ativa
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'treinamentos' && (
              <div>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Histórico de Treinamentos
                </h3>
                {trainings.length > 0 ? (
                  <div className="space-y-3">
                    {trainings.map((training) => (
                      <div
                        key={training.id}
                        className={`rounded-xl p-4 border ${
                          theme === 'dark'
                            ? 'bg-gray-700/50 border-gray-600'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className={`font-semibold ${
                                theme === 'dark' ? 'text-white' : 'text-slate-900'
                              }`}>
                                {training.title}
                              </h4>
                              {training.is_mandatory && (
                                <span className={`px-2 py-1 text-xs font-medium rounded ${
                                  theme === 'dark'
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-red-100 text-red-700'
                                }`}>
                                  Obrigatório
                                </span>
                              )}
                            </div>
                            {training.description && (
                              <p className={`text-sm mb-2 ${
                                theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                              }`}>
                                {training.description}
                              </p>
                            )}
                            <div className={`flex items-center gap-3 text-sm ${
                              theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                            }`}>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {new Date(training.training_date).toLocaleDateString('pt-BR', {
                                  day: '2-digit',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                                {training.training_time && ` às ${training.training_time}`}
                              </span>
                              <span>{training.duration_hours ? `${training.duration_hours}h` : '-'}</span>
                              {training.instructor_name && (
                                <span>Instrutor: {training.instructor_name}</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {training.attended ? (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium ${
                                theme === 'dark'
                                  ? 'bg-green-500/20 text-green-400'
                                  : 'bg-green-100 text-green-700'
                              }`}>
                                <CheckCircle className="w-4 h-4" />
                                Presente
                              </span>
                            ) : (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium ${
                                theme === 'dark'
                                  ? 'bg-red-500/20 text-red-400'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                <XCircle className="w-4 h-4" />
                                Ausente
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`rounded-xl p-6 text-center ${
                    theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                  }`}>
                    <GraduationCap className={`h-12 w-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-600' : 'text-slate-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
                      Nenhum treinamento registrado
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
