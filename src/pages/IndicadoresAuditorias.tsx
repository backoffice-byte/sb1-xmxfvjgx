import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import {
  Plus,
  Search,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  User,
  RefreshCw,
  Calendar,
  Filter
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Audit {
  id: string;
  type: string;
  bitrix_entity_id?: string;
  responsible_name?: string;
  responsible_email?: string;
  auditor_name?: string;
  auditor_email?: string;
  score: number;
  result: 'aprovado' | 'inconsistencia';
  created_at: string;
  updated_at: string;
}

const AUDIT_TYPES = [
  { value: 'all', label: 'Todos os Tipos' },
  { value: 'lead', label: 'Lead' },
  { value: 'negocio', label: 'Negócio' },
  { value: 'atividade', label: 'Atividade' },
  { value: 'processo', label: 'Processo' }
];

const RESULTS = [
  { value: 'all', label: 'Todos os Resultados' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'inconsistencia', label: 'Inconsistência' }
];

export function IndicadoresAuditorias() {
  const { theme } = useTheme();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [resultFilter, setResultFilter] = useState('all');

  useEffect(() => {
    loadAudits();
  }, []);

  const loadAudits = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audits')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAudits(data || []);
    } catch (error) {
      console.error('Erro ao carregar auditorias:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAudits = audits.filter(audit => {
    const matchesSearch = audit.responsible_name?.toLowerCase().includes(search.toLowerCase()) ||
      audit.bitrix_entity_id?.includes(search);
    const matchesType = typeFilter === 'all' || audit.type === typeFilter;
    const matchesResult = resultFilter === 'all' || audit.result === resultFilter;

    return matchesSearch && matchesType && matchesResult;
  });

  const totalAudits = audits.length;
  const approvedCount = audits.filter(a => a.result === 'aprovado').length;
  const inconsistencyCount = audits.filter(a => a.result === 'inconsistencia').length;
  const approvalRate = totalAudits > 0 ? Math.round((approvedCount / totalAudits) * 100) : 0;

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
              Auditorias
            </h1>
            <p className={`mt-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
            }`}>
              {totalAudits} auditorias realizadas
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadAudits}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                theme === 'dark'
                  ? 'border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10'
                  : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </button>
            <button className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              theme === 'dark'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-600 hover:to-blue-600'
                : 'bg-cyan-600 hover:bg-cyan-700 text-white'
            }`}>
              <Plus className="h-4 w-4" />
              Nova Auditoria
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-cyan-500/20' : 'bg-cyan-100'
              }`}>
                <ClipboardCheck className="h-6 w-6 text-cyan-500" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{totalAudits}</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Total</p>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-emerald-500/20' : 'bg-emerald-100'
              }`}>
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{approvedCount}</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Aprovados</p>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-red-500/20' : 'bg-red-100'
              }`}>
                <XCircle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{inconsistencyCount}</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Inconsistências</p>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-6 ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'
              }`}>
                <User className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>{approvalRate}%</p>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                }`}>Taxa Aprovação</p>
              </div>
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 mb-6 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-slate-100'
        }`}>
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
                theme === 'dark' ? 'text-gray-500' : 'text-slate-400'
              }`} />
              <input
                type="text"
                placeholder="Buscar por colaborador ou ID Bitrix..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                } border focus:outline-none focus:ring-2 focus:ring-cyan-500`}
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              } border focus:outline-none focus:ring-2 focus:ring-cyan-500`}
            >
              {AUDIT_TYPES.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>

            <select
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              } border focus:outline-none focus:ring-2 focus:ring-cyan-500`}
            >
              {RESULTS.map(result => (
                <option key={result.value} value={result.value}>{result.label}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-cyan-500 mb-3" />
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Carregando auditorias...
            </p>
          </div>
        ) : filteredAudits.length === 0 ? (
          <div className={`text-center py-16 rounded-2xl border ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <ClipboardCheck className={`h-16 w-16 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-700' : 'text-slate-300'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-slate-900'
            }`}>
              Nenhuma auditoria encontrada
            </h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Ajuste os filtros ou crie uma nova auditoria
            </p>
          </div>
        ) : (
          <div className={`rounded-2xl border overflow-hidden ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-slate-100'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={theme === 'dark' ? 'bg-gray-800' : 'bg-slate-50'}>
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>Data</th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>Tipo</th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>ID Bitrix</th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>Colaborador</th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>Auditor</th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>Score</th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                    }`}>Resultado</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${
                  theme === 'dark' ? 'divide-gray-800' : 'divide-slate-100'
                }`}>
                  {filteredAudits.map(audit => (
                    <tr
                      key={audit.id}
                      className={`cursor-pointer transition-colors ${
                        theme === 'dark'
                          ? 'hover:bg-gray-800/50'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}>
                        {format(new Date(audit.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-gray-300 border border-gray-700'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          {audit.type}
                        </span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                      }`}>
                        {audit.bitrix_entity_id || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                            theme === 'dark' ? 'bg-gray-800' : 'bg-slate-100'
                          }`}>
                            <span className={`text-xs font-medium ${
                              theme === 'dark' ? 'text-gray-400' : 'text-slate-600'
                            }`}>
                              {audit.responsible_name?.charAt(0) || '?'}
                            </span>
                          </div>
                          <span className={`text-sm ${
                            theme === 'dark' ? 'text-gray-300' : 'text-slate-900'
                          }`}>
                            {audit.responsible_name || '—'}
                          </span>
                        </div>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-slate-500'
                      }`}>
                        {audit.auditor_name || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`font-semibold ${
                          audit.score >= 80
                            ? theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
                            : theme === 'dark' ? 'text-red-400' : 'text-red-600'
                        }`}>
                          {audit.score}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                          audit.result === 'aprovado'
                            ? theme === 'dark'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : theme === 'dark'
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {audit.result === 'aprovado' ? (
                            <><CheckCircle2 className="h-3 w-3" /> Aprovado</>
                          ) : (
                            <><XCircle className="h-3 w-3" /> Inconsistência</>
                          )}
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
    </div>
  );
}
