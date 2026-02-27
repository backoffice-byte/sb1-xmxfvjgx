import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Calendar,
  User,
  MessageSquare,
  Clock,
  Download,
  Filter
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

interface Justification {
  id: string;
  bitrix_deal_id: string;
  bitrix_stage_history_id: string;
  student_name: string;
  consultant_name: string;
  approved_by_name: string;
  approved_by_bitrix_id: string;
  justification_comment: string | null;
  approved_at: string;
  approved_at_formatted: string;
  from_stage: string;
  to_stage: string;
  sync_date: string;
  created_at: string;
}

export function Justificadas() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [justifications, setJustifications] = useState<Justification[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterConsultant, setFilterConsultant] = useState('TODOS');
  const [filterApprover, setFilterApprover] = useState('TODOS');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showSyncOptions, setShowSyncOptions] = useState(false);
  const [syncDays, setSyncDays] = useState(7);

  useEffect(() => {
    loadJustifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showSyncOptions) {
        const target = event.target as HTMLElement;
        if (!target.closest('.sync-dropdown')) {
          setShowSyncOptions(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSyncOptions]);

  const loadJustifications = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('justifications')
        .select('*')
        .order('approved_at', { ascending: false });

      if (error) throw error;
      setJustifications(data || []);
    } catch (error) {
      console.error('Erro ao carregar justificativas:', error);
    } finally {
      setLoading(false);
    }
  };

  const syncFromBitrix = async (days: number = 7) => {
    try {
      setSyncing(true);
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const response = await fetch(
        `${supabaseUrl}/functions/v1/sync-bitrix-justifications?days=${days}`,
        {
          headers: {
            'Authorization': `Bearer ${supabaseAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const result = await response.json();

      if (result.success) {
        alert(`Sincronização concluída!\n${result.message}`);
        await loadJustifications();
      } else {
        throw new Error(result.error || 'Erro na sincronização');
      }
    } catch (error) {
      console.error('Erro ao sincronizar:', error);
      alert('Erro ao sincronizar com Bitrix24. Verifique o console para mais detalhes.');
    } finally {
      setSyncing(false);
    }
  };

  const consultants = [...new Set(justifications.map(j => j.consultant_name))].sort();
  const approvers = [...new Set(justifications.map(j => j.approved_by_name))].sort();

  const filteredJustifications = justifications.filter(justification => {
    const matchSearch =
      justification.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      justification.consultant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      justification.approved_by_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      justification.justification_comment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      justification.bitrix_deal_id?.includes(searchTerm);

    const matchConsultant = filterConsultant === 'TODOS' || justification.consultant_name === filterConsultant;
    const matchApprover = filterApprover === 'TODOS' || justification.approved_by_name === filterApprover;

    let matchDate = true;
    if (dateFrom || dateTo) {
      const approvedDate = new Date(justification.approved_at);
      if (dateFrom) {
        matchDate = matchDate && approvedDate >= new Date(dateFrom);
      }
      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        matchDate = matchDate && approvedDate <= toDate;
      }
    }

    return matchSearch && matchConsultant && matchApprover && matchDate;
  });

  const exportToCSV = () => {
    const headers = [
      'ID Deal',
      'Nome do Aluno',
      'Consultor',
      'Aprovado Por',
      'Data/Hora Aprovação',
      'Comentário da Justificativa',
      'Etapa Origem',
      'Etapa Destino'
    ];

    const csvData = filteredJustifications.map(j => [
      j.bitrix_deal_id,
      j.student_name,
      j.consultant_name,
      j.approved_by_name,
      j.approved_at_formatted,
      j.justification_comment || 'Sem comentário',
      j.from_stage,
      j.to_stage
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `justificativas_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to="/auditoria/supervisao"
            className={`p-2 rounded-lg transition-all ${
              theme === 'dark'
                ? 'hover:bg-slate-800 text-slate-300'
                : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Auditorias Justificadas
          </h1>
        </div>

        {filteredJustifications.length > 0 && (
          <button
            onClick={exportToCSV}
            className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
              theme === 'dark'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
        )}
      </div>

      <div className={`rounded-lg p-6 ${
        theme === 'dark'
          ? 'bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30'
          : 'bg-white border border-slate-200'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="lg:col-span-2">
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              <Search className="w-4 h-4 inline mr-2" />
              Buscar
            </label>
            <input
              type="text"
              placeholder="Nome, consultor, aprovador, deal..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border border-slate-700 text-white focus:border-cyan-500'
                  : 'bg-white border border-slate-300 text-slate-900 focus:border-cyan-500'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500/20`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              <User className="w-4 h-4 inline mr-2" />
              Consultor
            </label>
            <select
              value={filterConsultant}
              onChange={(e) => setFilterConsultant(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border border-slate-700 text-white'
                  : 'bg-white border border-slate-300 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500/20`}
            >
              <option value="TODOS">Todos</option>
              {consultants.map(consultant => (
                <option key={consultant} value={consultant}>{consultant}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              <Filter className="w-4 h-4 inline mr-2" />
              Aprovado Por
            </label>
            <select
              value={filterApprover}
              onChange={(e) => setFilterApprover(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border border-slate-700 text-white'
                  : 'bg-white border border-slate-300 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500/20`}
            >
              <option value="TODOS">Todos</option>
              {approvers.map(approver => (
                <option key={approver} value={approver}>{approver}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              <Calendar className="w-4 h-4 inline mr-2" />
              Data De
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border border-slate-700 text-white'
                  : 'bg-white border border-slate-300 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500/20`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            }`}>
              <Calendar className="w-4 h-4 inline mr-2" />
              Data Até
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 border border-slate-700 text-white'
                  : 'bg-white border border-slate-300 text-slate-900'
              } focus:outline-none focus:ring-2 focus:ring-cyan-500/20`}
            />
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              {loading ? 'Carregando...' : `${filteredJustifications.length} justificativa(s) encontrada(s)`}
            </p>
            {justifications.length > 0 && (
              <div className="relative sync-dropdown">
                <button
                  onClick={() => setShowSyncOptions(!showSyncOptions)}
                  disabled={syncing}
                  className={`text-sm flex items-center space-x-1 transition-colors ${
                    theme === 'dark'
                      ? 'text-cyan-400 hover:text-cyan-300'
                      : 'text-cyan-600 hover:text-cyan-700'
                  } ${syncing ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Sincronizando...' : 'Atualizar do Bitrix'}</span>
                </button>

                {showSyncOptions && !syncing && (
                  <div className={`absolute left-0 mt-2 w-56 rounded-lg shadow-lg z-50 ${
                    theme === 'dark'
                      ? 'bg-slate-800 border border-slate-700'
                      : 'bg-white border border-slate-200'
                  }`}>
                    <div className="py-2">
                      <button
                        onClick={() => {
                          syncFromBitrix(7);
                          setShowSyncOptions(false);
                        }}
                        className={`w-full px-4 py-2 text-left transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-slate-700 text-white'
                            : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        Últimos 7 dias
                      </button>
                      <button
                        onClick={() => {
                          syncFromBitrix(15);
                          setShowSyncOptions(false);
                        }}
                        className={`w-full px-4 py-2 text-left transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-slate-700 text-white'
                            : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        Últimos 15 dias
                      </button>
                      <button
                        onClick={() => {
                          syncFromBitrix(30);
                          setShowSyncOptions(false);
                        }}
                        className={`w-full px-4 py-2 text-left transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-slate-700 text-white'
                            : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        Últimos 30 dias
                      </button>
                      <button
                        onClick={() => {
                          syncFromBitrix(60);
                          setShowSyncOptions(false);
                        }}
                        className={`w-full px-4 py-2 text-left transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-slate-700 text-white'
                            : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        Últimos 60 dias
                      </button>
                      <button
                        onClick={() => {
                          syncFromBitrix(90);
                          setShowSyncOptions(false);
                        }}
                        className={`w-full px-4 py-2 text-left transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-slate-700 text-white'
                            : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        Últimos 90 dias
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          {(searchTerm || filterConsultant !== 'TODOS' || filterApprover !== 'TODOS' || dateFrom || dateTo) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterConsultant('TODOS');
                setFilterApprover('TODOS');
                setDateFrom('');
                setDateTo('');
              }}
              className={`text-sm ${
                theme === 'dark' ? 'text-cyan-400 hover:text-cyan-300' : 'text-cyan-600 hover:text-cyan-700'
              }`}
            >
              Limpar filtros
            </button>
          )}
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto"></div>
              <p className={`mt-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                Carregando justificativas...
              </p>
            </div>
          ) : filteredJustifications.length === 0 ? (
            <div className="text-center py-16">
              <RefreshCw className={`w-16 h-16 mx-auto mb-4 ${theme === 'dark' ? 'text-slate-600' : 'text-slate-300'}`} />
              <p className={`text-lg font-medium mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                {justifications.length === 0 ? 'Nenhuma justificativa sincronizada ainda' : 'Nenhuma justificativa encontrada com os filtros aplicados'}
              </p>
              <p className={`text-sm mb-6 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>
                {justifications.length === 0
                  ? 'Clique no botão abaixo para buscar justificativas aprovadas do Bitrix24'
                  : 'Tente ajustar os filtros ou limpar para ver todas as justificativas'
                }
              </p>

              {justifications.length === 0 && (
                <div className="flex justify-center">
                  <div className="relative sync-dropdown">
                    <button
                      onClick={() => setShowSyncOptions(!showSyncOptions)}
                      disabled={syncing}
                      className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                        theme === 'dark'
                          ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
                          : 'bg-cyan-500 hover:bg-cyan-600 text-white'
                      } ${syncing ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
                      <span>{syncing ? 'Sincronizando...' : 'Sincronizar Justificativas do Bitrix'}</span>
                    </button>

                    {showSyncOptions && !syncing && (
                      <div className={`absolute left-1/2 -translate-x-1/2 mt-2 w-56 rounded-lg shadow-lg z-50 ${
                        theme === 'dark'
                          ? 'bg-slate-800 border border-slate-700'
                          : 'bg-white border border-slate-200'
                      }`}>
                        <div className="py-2">
                          <button
                            onClick={() => {
                              syncFromBitrix(7);
                              setShowSyncOptions(false);
                            }}
                            className={`w-full px-4 py-2 text-left transition-colors ${
                              theme === 'dark'
                                ? 'hover:bg-slate-700 text-white'
                                : 'hover:bg-slate-50 text-slate-900'
                            }`}
                          >
                            Últimos 7 dias
                          </button>
                          <button
                            onClick={() => {
                              syncFromBitrix(15);
                              setShowSyncOptions(false);
                            }}
                            className={`w-full px-4 py-2 text-left transition-colors ${
                              theme === 'dark'
                                ? 'hover:bg-slate-700 text-white'
                                : 'hover:bg-slate-50 text-slate-900'
                            }`}
                          >
                            Últimos 15 dias
                          </button>
                          <button
                            onClick={() => {
                              syncFromBitrix(30);
                              setShowSyncOptions(false);
                            }}
                            className={`w-full px-4 py-2 text-left transition-colors ${
                              theme === 'dark'
                                ? 'hover:bg-slate-700 text-white'
                                : 'hover:bg-slate-50 text-slate-900'
                            }`}
                          >
                            Últimos 30 dias
                          </button>
                          <button
                            onClick={() => {
                              syncFromBitrix(60);
                              setShowSyncOptions(false);
                            }}
                            className={`w-full px-4 py-2 text-left transition-colors ${
                              theme === 'dark'
                                ? 'hover:bg-slate-700 text-white'
                                : 'hover:bg-slate-50 text-slate-900'
                            }`}
                          >
                            Últimos 60 dias
                          </button>
                          <button
                            onClick={() => {
                              syncFromBitrix(90);
                              setShowSyncOptions(false);
                            }}
                            className={`w-full px-4 py-2 text-left transition-colors ${
                              theme === 'dark'
                                ? 'hover:bg-slate-700 text-white'
                                : 'hover:bg-slate-50 text-slate-900'
                            }`}
                          >
                            Últimos 90 dias
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            filteredJustifications.map((justification) => (
              <div
                key={justification.id}
                className={`rounded-lg p-4 transition-all ${
                  theme === 'dark'
                    ? 'bg-slate-800/50 border border-slate-700 hover:border-cyan-500/50'
                    : 'bg-slate-50 border border-slate-200 hover:border-cyan-400'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                  <div>
                    <p className={`text-xs font-medium mb-1 ${
                      theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                      ALUNO
                    </p>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {justification.student_name}
                    </p>
                    <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      Deal: {justification.bitrix_deal_id}
                    </p>
                  </div>

                  <div>
                    <p className={`text-xs font-medium mb-1 ${
                      theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                      CONSULTOR
                    </p>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {justification.consultant_name}
                    </p>
                  </div>

                  <div>
                    <p className={`text-xs font-medium mb-1 ${
                      theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                      APROVADO POR
                    </p>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {justification.approved_by_name}
                    </p>
                  </div>

                  <div>
                    <p className={`text-xs font-medium mb-1 ${
                      theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                      <Clock className="w-3 h-3 inline mr-1" />
                      DATA/HORA APROVAÇÃO
                    </p>
                    <p className={`font-medium ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>
                      {justification.approved_at_formatted}
                    </p>
                  </div>
                </div>

                {justification.justification_comment && (
                  <div className="mt-4">
                    <p className={`text-xs font-medium mb-2 ${
                      theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                    }`}>
                      <MessageSquare className="w-3 h-3 inline mr-1" />
                      JUSTIFICATIVA
                    </p>
                    <div className={`p-3 rounded-lg ${
                      theme === 'dark' ? 'bg-slate-900/50' : 'bg-white'
                    }`}>
                      <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                        {justification.justification_comment}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
