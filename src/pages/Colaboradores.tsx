import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Search, Mail, Phone, Filter, X, ChevronDown, Target, TrendingUp, Upload, Download, RefreshCw, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';

interface Consultant {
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
  hour_bank_balance: number | null;
  total_quality_audits: number;
  avg_quality_score: number;
  total_monitoring_evaluations: number;
  avg_monitoring_score: number;
  total_mentoring_sessions: number;
  mentoring_completed: number;
  total_occurrences: number;
  occurrences_open: number;
  total_personals: number;
  total_deals: number;
  total_deal_value: number;
  total_justifications: number;
  total_inconsistency_treatments: number;
  last_quality_audit_date: string | null;
  last_monitoring_date: string | null;
  last_mentoring_date: string | null;
  goals?: Goal[];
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

const departamentos = [
  "Vendas", "Marketing", "Tecnologia", "RH",
  "Financeiro", "Operações", "Qualidade", "Administrativo"
];

const statusOptions = ["ativo", "inativo", "ferias", "afastado"];

export function Colaboradores() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct } = useProduct();
  const navigate = useNavigate();
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartamento, setSelectedDepartamento] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedConsultant, setSelectedConsultant] = useState<Consultant | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [expandedGoals, setExpandedGoals] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadConsultants();
  }, [profile, selectedProduct]);

  const loadConsultants = async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('collaborator_consolidated_stats')
        .select('*');

      const { data: statsData, error: statsError } = await query;

      if (statsError) throw statsError;

      let formattedConsultants = statsData?.map((stat: any) => ({
        id: stat.consultant_id,
        profile_id: stat.profile_id,
        full_name: stat.full_name || 'Nome não disponível',
        email: stat.email || '',
        phone: stat.phone || '',
        role: 'consultor',
        status: stat.status || 'ativo',
        product: stat.product || 'Integrado',
        job_title: stat.job_title || '',
        department: stat.department || 'Vendas',
        hour_bank_balance: stat.hour_bank_balance || 0,
        total_quality_audits: stat.total_quality_audits || 0,
        avg_quality_score: stat.avg_quality_score || 0,
        total_monitoring_evaluations: stat.total_monitoring_evaluations || 0,
        avg_monitoring_score: stat.avg_monitoring_score || 0,
        total_mentoring_sessions: stat.total_mentoring_sessions || 0,
        mentoring_completed: stat.mentoring_completed || 0,
        total_occurrences: stat.total_occurrences || 0,
        occurrences_open: stat.occurrences_open || 0,
        total_personals: stat.total_personals || 0,
        total_deals: stat.total_deals || 0,
        total_deal_value: stat.total_deal_value || 0,
        total_justifications: stat.total_justifications || 0,
        total_inconsistency_treatments: stat.total_inconsistency_treatments || 0,
        last_quality_audit_date: stat.last_quality_audit_date,
        last_monitoring_date: stat.last_monitoring_date,
        last_mentoring_date: stat.last_mentoring_date,
        goals: []
      })) || [];

      formattedConsultants.sort((a, b) => a.full_name.localeCompare(b.full_name));

      if (selectedProduct && selectedProduct !== 'all') {
        formattedConsultants = formattedConsultants.filter(c => c.product === selectedProduct);
      }

      const consultantsWithGoals = await Promise.all(
        formattedConsultants.map(async (consultant) => {
          const { data: goalsData } = await supabase
            .from('goals')
            .select('*')
            .eq('consultant_id', consultant.id)
            .gte('end_date', new Date().toISOString().split('T')[0])
            .order('end_date', { ascending: false });

          if (goalsData) {
            const goalsWithProgress = await Promise.all(
              goalsData.map(async (goal: any) => {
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

            return { ...consultant, goals: goalsWithProgress };
          }

          return consultant;
        })
      );

      setConsultants(consultantsWithGoals);
    } catch (error) {
      console.error('Error loading consultants:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredConsultants = consultants.filter(colaborador => {
    const matchesSearch = colaborador.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         colaborador.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         colaborador.job_title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartamento = selectedDepartamento === 'all' || colaborador.department === selectedDepartamento;
    const matchesStatus = selectedStatus === 'all' || colaborador.status === selectedStatus;

    return matchesSearch && matchesDepartamento && matchesStatus;
  });

  const handleCardClick = (colaborador: Consultant) => {
    navigate(`/colaboradores/${colaborador.id}`);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedDepartamento('all');
    setSelectedStatus('all');
  };

  const hasActiveFilters = searchTerm || selectedDepartamento !== 'all' || selectedStatus !== 'all';

  const totalAtivos = consultants.filter(c => c.status === 'ativo' || !c.status).length;
  const departamentoCount = [...new Set(consultants.map(c => c.department))].length;
  const totalGoals = consultants.reduce((sum, c) => sum + (c.goals?.length || 0), 0);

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

  const toggleGoals = (consultantId: string) => {
    setExpandedGoals(prev => {
      const newSet = new Set(prev);
      if (newSet.has(consultantId)) {
        newSet.delete(consultantId);
      } else {
        newSet.add(consultantId);
      }
      return newSet;
    });
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark'
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
        : 'bg-gradient-to-br from-slate-50 via-white to-cyan-50/30'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className={`p-2.5 rounded-xl ${
              theme === 'dark' ? 'bg-cyan-500/20' : 'bg-cyan-100'
            }`}>
              <Users className={`h-6 w-6 ${
                theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
              }`} />
            </div>
            <div>
              <h1 className={`text-2xl sm:text-3xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                Colaboradores
              </h1>
              <p className={`text-sm mt-0.5 ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>
                Gerencie sua equipe em um só lugar
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-6 mt-6">
            <div className="flex items-center gap-2">
              <span className={`text-3xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-slate-900'
              }`}>
                {consultants.length}
              </span>
              <span className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>
                Total
              </span>
            </div>
            <div className={`h-8 w-px ${
              theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
            }`} />
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold text-emerald-600">
                {totalAtivos}
              </span>
              <span className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>
                Ativos
              </span>
            </div>
            <div className={`h-8 w-px ${
              theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
            }`} />
            <div className="flex items-center gap-2">
              <span className={`text-3xl font-bold ${
                theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'
              }`}>
                {departamentoCount}
              </span>
              <span className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>
                Departamentos
              </span>
            </div>
            <div className={`h-8 w-px ${
              theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
            }`} />
            <div className="flex items-center gap-2">
              <span className={`text-3xl font-bold ${
                theme === 'dark' ? 'text-blue-400' : 'text-blue-600'
              }`}>
                {totalGoals}
              </span>
              <span className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
              }`}>
                Metas Ativas
              </span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className={`rounded-2xl border shadow-sm p-4 mb-6 ${
          theme === 'dark'
            ? 'bg-gray-800/50 border-gray-700'
            : 'bg-white border-slate-100'
        }`}>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
                theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
              }`} />
              <input
                type="text"
                placeholder="Buscar por nome, email ou cargo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-10 pr-4 py-2.5 rounded-lg border-0 focus:ring-2 transition-all ${
                  theme === 'dark'
                    ? 'bg-gray-700 text-white placeholder-gray-500 focus:ring-cyan-500'
                    : 'bg-slate-50 text-slate-900 placeholder-slate-400 focus:ring-cyan-500'
                }`}
              />
            </div>

            <div className="flex gap-3">
              <div className="relative">
                <Filter className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${
                  theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                }`} />
                <select
                  value={selectedDepartamento}
                  onChange={(e) => setSelectedDepartamento(e.target.value)}
                  className={`appearance-none pl-10 pr-10 py-2.5 rounded-lg border-0 cursor-pointer transition-all ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white focus:ring-2 focus:ring-cyan-500'
                      : 'bg-slate-50 text-slate-900 focus:ring-2 focus:ring-cyan-500'
                  }`}
                >
                  <option value="all">Todos os Departamentos</option>
                  {departamentos.map(dep => (
                    <option key={dep} value={dep}>{dep}</option>
                  ))}
                </select>
                <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${
                  theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                }`} />
              </div>

              <div className="relative">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className={`appearance-none pl-4 pr-10 py-2.5 rounded-lg border-0 cursor-pointer transition-all ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white focus:ring-2 focus:ring-cyan-500'
                      : 'bg-slate-50 text-slate-900 focus:ring-2 focus:ring-cyan-500'
                  }`}
                >
                  <option value="all">Todos os Status</option>
                  {statusOptions.map(status => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
                <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${
                  theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                }`} />
              </div>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className={`p-2.5 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'text-gray-400 hover:text-white hover:bg-gray-700'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Active Filters */}
          {hasActiveFilters && (
            <div className={`flex items-center gap-2 mt-3 pt-3 border-t ${
              theme === 'dark' ? 'border-gray-700' : 'border-slate-100'
            }`}>
              <span className={`text-xs ${
                theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
              }`}>
                Filtros ativos:
              </span>
              {searchTerm && (
                <span className={`text-xs px-2 py-1 rounded-md ${
                  theme === 'dark'
                    ? 'bg-gray-700 text-gray-300'
                    : 'bg-slate-100 text-slate-700'
                }`}>
                  Busca: {searchTerm}
                </span>
              )}
              {selectedDepartamento !== 'all' && (
                <span className={`text-xs px-2 py-1 rounded-md ${
                  theme === 'dark'
                    ? 'bg-gray-700 text-gray-300'
                    : 'bg-slate-100 text-slate-700'
                }`}>
                  {selectedDepartamento}
                </span>
              )}
              {selectedStatus !== 'all' && (
                <span className={`text-xs px-2 py-1 rounded-md ${
                  theme === 'dark'
                    ? 'bg-gray-700 text-gray-300'
                    : 'bg-slate-100 text-slate-700'
                }`}>
                  {selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1)}
                </span>
              )}
              <span className={`text-xs ml-auto ${
                theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
              }`}>
                {filteredConsultants.length} resultado{filteredConsultants.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Grid de Colaboradores */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className={`rounded-xl p-5 border animate-pulse ${
                theme === 'dark'
                  ? 'bg-gray-800/50 border-gray-700'
                  : 'bg-white border-slate-100'
              }`}>
                <div className="flex items-start gap-4">
                  <div className={`h-14 w-14 rounded-full ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
                  }`} />
                  <div className="flex-1 space-y-2">
                    <div className={`h-5 w-3/4 rounded ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
                    }`} />
                    <div className={`h-4 w-1/2 rounded ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
                    }`} />
                    <div className={`h-4 w-full rounded ${
                      theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
                    }`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredConsultants.length === 0 ? (
          <div className="text-center py-16">
            <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
              theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'
            }`}>
              <Users className={`h-8 w-8 ${
                theme === 'dark' ? 'text-gray-600' : 'text-slate-400'
              }`} />
            </div>
            <h3 className={`text-lg font-semibold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>
              {consultants.length === 0 ? 'Nenhum colaborador cadastrado' : 'Nenhum resultado encontrado'}
            </h3>
            <p className={`max-w-md mx-auto ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              {consultants.length === 0
                ? 'Adicione colaboradores para começar a gerenciar sua equipe.'
                : 'Tente ajustar os filtros ou buscar por outro termo.'}
            </p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className={`mt-4 px-4 py-2 rounded-lg border transition-colors ${
                  theme === 'dark'
                    ? 'border-gray-700 text-gray-300 hover:bg-gray-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredConsultants.map((colaborador) => (
              <div
                key={colaborador.id}
                className={`rounded-xl border p-5 cursor-pointer transition-all hover:shadow-lg ${
                  theme === 'dark'
                    ? 'bg-gray-800/50 border-gray-700 hover:border-cyan-500/50'
                    : 'bg-white border-slate-100 hover:border-cyan-500/50'
                }`}
                onClick={() => handleCardClick(colaborador)}
              >
                <div className="flex items-start gap-4">
                  <div className={`h-14 w-14 rounded-full flex items-center justify-center text-lg font-bold ${
                    theme === 'dark'
                      ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-cyan-400'
                      : 'bg-gradient-to-br from-cyan-100 to-blue-100 text-cyan-700'
                  }`}>
                    {colaborador.full_name?.charAt(0).toUpperCase() || 'C'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold truncate ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {colaborador.full_name}
                    </h3>
                    <p className={`text-sm truncate ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>
                      {colaborador.job_title || 'Sem cargo'}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`text-xs px-2 py-1 rounded-md ${getStatusBadgeColor(colaborador.status)}`}>
                        {colaborador.status?.charAt(0).toUpperCase() + colaborador.status?.slice(1) || 'Ativo'}
                      </span>
                      {colaborador.goals && colaborador.goals.length > 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleGoals(colaborador.id);
                          }}
                          className={`text-xs px-2 py-1 rounded-md flex items-center gap-1 transition-colors ${
                            theme === 'dark'
                              ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                              : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                          }`}
                        >
                          <Target className="h-3 w-3" />
                          {colaborador.goals.length} {colaborador.goals.length === 1 ? 'Meta' : 'Metas'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className={`mt-4 pt-4 border-t ${
                  theme === 'dark' ? 'border-gray-700' : 'border-slate-100'
                }`}>
                  <div className="flex items-center gap-2 text-xs">
                    <Mail className={`h-3.5 w-3.5 ${
                      theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                    }`} />
                    <span className={`truncate ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                    }`}>
                      {colaborador.email}
                    </span>
                  </div>
                  {colaborador.phone && (
                    <div className="flex items-center gap-2 text-xs mt-1.5">
                      <Phone className={`h-3.5 w-3.5 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                      }`} />
                      <span className={theme === 'dark' ? 'text-gray-400' : 'text-slate-600'}>
                        {colaborador.phone}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs px-2 py-1 rounded-md ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-gray-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {colaborador.department || 'Vendas'}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-md ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-gray-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {colaborador.product}
                    </span>
                  </div>
                </div>

                {/* Estatísticas Consolidadas */}
                <div className={`mt-4 pt-4 border-t ${
                  theme === 'dark' ? 'border-gray-700' : 'border-slate-100'
                }`}>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className={`rounded-lg p-2 ${
                      theme === 'dark' ? 'bg-blue-500/10' : 'bg-blue-50'
                    }`}>
                      <p className={`text-xs ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Auditorias
                      </p>
                      <p className="text-sm font-bold text-blue-500">
                        {colaborador.total_quality_audits}
                      </p>
                      {colaborador.total_quality_audits > 0 && (
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                        }`}>
                          Média: {colaborador.avg_quality_score.toFixed(1)}
                        </p>
                      )}
                    </div>
                    <div className={`rounded-lg p-2 ${
                      theme === 'dark' ? 'bg-purple-500/10' : 'bg-purple-50'
                    }`}>
                      <p className={`text-xs ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Monitorias
                      </p>
                      <p className="text-sm font-bold text-purple-500">
                        {colaborador.total_monitoring_evaluations}
                      </p>
                      {colaborador.total_monitoring_evaluations > 0 && (
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                        }`}>
                          Média: {colaborador.avg_monitoring_score.toFixed(1)}
                        </p>
                      )}
                    </div>
                    <div className={`rounded-lg p-2 ${
                      theme === 'dark' ? 'bg-emerald-500/10' : 'bg-emerald-50'
                    }`}>
                      <p className={`text-xs ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Vendas
                      </p>
                      <p className="text-sm font-bold text-emerald-500">
                        {colaborador.total_deals}
                      </p>
                      {colaborador.total_deals > 0 && (
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                        }`}>
                          R$ {(colaborador.total_deal_value / 1000).toFixed(0)}k
                        </p>
                      )}
                    </div>
                  </div>
                  {(colaborador.total_occurrences > 0 || colaborador.total_mentoring_sessions > 0 || colaborador.total_personals > 0) && (
                    <div className="grid grid-cols-3 gap-2 text-center mt-2">
                      <div className={`rounded-lg p-2 ${
                        theme === 'dark' ? 'bg-orange-500/10' : 'bg-orange-50'
                      }`}>
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                        }`}>
                          Ocorrências
                        </p>
                        <p className="text-sm font-bold text-orange-500">
                          {colaborador.total_occurrences}
                        </p>
                        {colaborador.occurrences_open > 0 && (
                          <p className={`text-xs ${
                            theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                          }`}>
                            {colaborador.occurrences_open} abertas
                          </p>
                        )}
                      </div>
                      <div className={`rounded-lg p-2 ${
                        theme === 'dark' ? 'bg-cyan-500/10' : 'bg-cyan-50'
                      }`}>
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                        }`}>
                          Mentorias
                        </p>
                        <p className="text-sm font-bold text-cyan-500">
                          {colaborador.total_mentoring_sessions}
                        </p>
                        {colaborador.mentoring_completed > 0 && (
                          <p className={`text-xs ${
                            theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
                          }`}>
                            {colaborador.mentoring_completed} concluídas
                          </p>
                        )}
                      </div>
                      <div className={`rounded-lg p-2 ${
                        theme === 'dark' ? 'bg-pink-500/10' : 'bg-pink-50'
                      }`}>
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                        }`}>
                          Acompanhamentos
                        </p>
                        <p className="text-sm font-bold text-pink-500">
                          {colaborador.total_personals}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Metas Expandidas */}
                {expandedGoals.has(colaborador.id) && colaborador.goals && colaborador.goals.length > 0 && (
                  <div
                    className={`mt-4 pt-4 border-t space-y-3 ${
                      theme === 'dark' ? 'border-gray-700' : 'border-slate-100'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {colaborador.goals.map((goal) => (
                      <div key={goal.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-medium ${
                            theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                          }`}>
                            {goal.metric_name}
                          </span>
                          <span className={`text-sm font-bold ${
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
                        <div className={`h-2 rounded-full overflow-hidden ${
                          theme === 'dark' ? 'bg-gray-700' : 'bg-slate-200'
                        }`}>
                          <div
                            className={`h-full transition-all ${getProgressColor(goal.percentage)}`}
                            style={{ width: `${Math.min(goal.percentage, 100)}%` }}
                          />
                        </div>
                        <div className={`text-xs flex justify-between ${
                          theme === 'dark' ? 'text-gray-500' : 'text-slate-500'
                        }`}>
                          <span>{goal.current_value} / {goal.target_value}</span>
                          <span>{new Date(goal.end_date).toLocaleDateString('pt-BR')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Painel Lateral de Perfil */}
      {isPanelOpen && selectedConsultant && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/50 z-40 transition-opacity"
            onClick={() => setIsPanelOpen(false)}
          />

          {/* Panel */}
          <div className={`fixed right-0 top-0 h-full w-full sm:w-96 z-50 shadow-xl transform transition-transform ${
            isPanelOpen ? 'translate-x-0' : 'translate-x-full'
          } ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="p-6 h-full overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Perfil do Colaborador
                </h2>
                <button
                  onClick={() => setIsPanelOpen(false)}
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'hover:bg-gray-700 text-gray-400'
                      : 'hover:bg-slate-100 text-slate-400'
                  }`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Avatar e Nome */}
                <div className="text-center">
                  <div className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center text-3xl font-bold mb-4 ${
                    theme === 'dark'
                      ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-cyan-400'
                      : 'bg-gradient-to-br from-cyan-100 to-blue-100 text-cyan-700'
                  }`}>
                    {selectedConsultant.full_name?.charAt(0).toUpperCase() || 'C'}
                  </div>
                  <h3 className={`text-xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-slate-900'
                  }`}>
                    {selectedConsultant.full_name}
                  </h3>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                  }`}>
                    {selectedConsultant.job_title || 'Sem cargo'}
                  </p>
                  <div className="flex justify-center gap-2 mt-3">
                    <span className={`text-xs px-3 py-1.5 rounded-full ${getStatusBadgeColor(selectedConsultant.status)}`}>
                      {selectedConsultant.status?.charAt(0).toUpperCase() + selectedConsultant.status?.slice(1) || 'Ativo'}
                    </span>
                  </div>
                </div>

                {/* Informações */}
                <div className={`rounded-xl p-4 space-y-3 ${
                  theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                }`}>
                  <div>
                    <label className={`text-xs font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>
                      Email
                    </label>
                    <p className={`text-sm mt-1 ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {selectedConsultant.email}
                    </p>
                  </div>
                  {selectedConsultant.phone && (
                    <div>
                      <label className={`text-xs font-medium ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        Telefone
                      </label>
                      <p className={`text-sm mt-1 ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>
                        {selectedConsultant.phone}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className={`text-xs font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>
                      Departamento
                    </label>
                    <p className={`text-sm mt-1 ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {selectedConsultant.department || 'Vendas'}
                    </p>
                  </div>
                  <div>
                    <label className={`text-xs font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>
                      Produto
                    </label>
                    <p className={`text-sm mt-1 ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {selectedConsultant.product}
                    </p>
                  </div>
                  <div>
                    <label className={`text-xs font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>
                      Perfil
                    </label>
                    <p className={`text-sm mt-1 capitalize ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      {selectedConsultant.role}
                    </p>
                  </div>
                </div>

                {/* Metas */}
                {selectedConsultant.goals && selectedConsultant.goals.length > 0 && (
                  <div>
                    <h4 className={`text-sm font-semibold mb-3 flex items-center gap-2 ${
                      theme === 'dark' ? 'text-white' : 'text-slate-900'
                    }`}>
                      <Target className="h-4 w-4" />
                      Metas Ativas
                    </h4>
                    <div className="space-y-4">
                      {selectedConsultant.goals.map((goal) => (
                        <div key={goal.id} className={`rounded-xl p-4 ${
                          theme === 'dark' ? 'bg-gray-700/50' : 'bg-slate-50'
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-sm font-medium ${
                              theme === 'dark' ? 'text-gray-300' : 'text-slate-700'
                            }`}>
                              {goal.metric_name}
                            </span>
                            <span className={`text-sm font-bold ${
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
                          <div className={`h-2 rounded-full overflow-hidden mb-2 ${
                            theme === 'dark' ? 'bg-gray-600' : 'bg-slate-200'
                          }`}>
                            <div
                              className={`h-full transition-all ${getProgressColor(goal.percentage)}`}
                              style={{ width: `${Math.min(goal.percentage, 100)}%` }}
                            />
                          </div>
                          <div className={`text-xs flex justify-between ${
                            theme === 'dark' ? 'text-gray-500' : 'text-slate-500'
                          }`}>
                            <span>{goal.current_value} / {goal.target_value}</span>
                            <span>Até {new Date(goal.end_date).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
