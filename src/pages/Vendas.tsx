import { useState, useEffect } from 'react';
import { Search, ExternalLink, ArrowLeft, CheckCircle, TrendingUp, Clock, Eye, AlertCircle } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { Link } from 'react-router-dom';
import AuditDetailModal from '../components/quality/AuditDetailModal';
import { useIntervalWhenVisible } from '../hooks/usePageVisibility';

interface Audit {
  id: string;
  nome_negocio: string;
  nome_candidato: string;
  codigo_aluno?: string;
  consultor: string;
  curso: string;
  resultado_avaliacao: string;
  motivo_inconsistencia: string;
  observacoes?: string;
  data_auditoria: string;
  auditor: string;
  bitrix_deal_link?: string;
  link_conversa?: string;
}

export default function Vendas() {
  const { theme } = useTheme();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterConsultor, setFilterConsultor] = useState('TODOS');
  const [selectedAudit, setSelectedAudit] = useState<Audit | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  useIntervalWhenVisible(fetchData, 5000);

  const fetchData = async () => {
    try {
      const auditsResult = await supabase
        .from('audits')
        .select('*')
        .eq('motivo_inconsistencia', 'Qualidade')
        .order('data_auditoria', { ascending: false, nullsFirst: false });

      if (auditsResult.error) throw auditsResult.error;

      setAudits(auditsResult.data || []);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const allConsultores = [
    ...new Set(audits.map(a => a.consultor).filter(Boolean))
  ];

  const filteredAudits = audits.filter(audit => {
    const matchSearch =
      audit.nome_negocio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.consultor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.codigo_aluno?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.curso?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.nome_candidato?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchConsultor = filterConsultor === 'TODOS' || audit.consultor === filterConsultor;
    return matchSearch && matchConsultor;
  });

  const pendentes = audits.filter(a =>
    a.resultado_avaliacao === 'PENDENTE' ||
    a.motivo_inconsistencia === 'Pendente' ||
    a.motivo_inconsistencia === 'Em Análise'
  ).length;

  const resolvidas = audits.filter(a =>
    a.resultado_avaliacao === 'EXCELENTE' ||
    a.resultado_avaliacao === 'BOM' ||
    a.resultado_avaliacao === 'Aprovado'
  ).length;

  const acompanhadas = audits.filter(a =>
    a.resultado_avaliacao === 'REGULAR' ||
    (a.observacoes && a.observacoes.trim() !== '')
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/">
            <button className={`mb-4 flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
              theme === 'dark'
                ? 'text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30'
                : 'text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200'
            }`}>
              <ArrowLeft className="w-4 h-4" />
              Painel
            </button>
          </Link>
          <h1 className={`text-3xl font-bold uppercase tracking-tight ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            VENDAS
          </h1>
          <p className={`mt-1 ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Registros aprovados com qualidade
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-6 rounded-lg border ${
          theme === 'dark'
            ? 'bg-yellow-500/10 border-yellow-500/30'
            : 'bg-yellow-50 border-yellow-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-yellow-500/20' : 'bg-yellow-100'
            }`}>
              <Clock className="w-6 h-6 text-yellow-500" />
            </div>
            <span className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
            }`}>
              {pendentes}
            </span>
          </div>
          <h3 className={`text-sm font-semibold uppercase tracking-wider ${
            theme === 'dark' ? 'text-yellow-300' : 'text-yellow-700'
          }`}>
            Pendentes
          </h3>
          <p className={`text-xs mt-1 ${
            theme === 'dark' ? 'text-yellow-200/70' : 'text-yellow-600/70'
          }`}>
            Aguardando análise
          </p>
        </div>

        <div className={`p-6 rounded-lg border ${
          theme === 'dark'
            ? 'bg-green-500/10 border-green-500/30'
            : 'bg-green-50 border-green-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'
            }`}>
              <CheckCircle className="w-6 h-6 text-green-500" />
            </div>
            <span className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-green-400' : 'text-green-600'
            }`}>
              {resolvidas}
            </span>
          </div>
          <h3 className={`text-sm font-semibold uppercase tracking-wider ${
            theme === 'dark' ? 'text-green-300' : 'text-green-700'
          }`}>
            Resolvidas
          </h3>
          <p className={`text-xs mt-1 ${
            theme === 'dark' ? 'text-green-200/70' : 'text-green-600/70'
          }`}>
            Aprovadas com qualidade
          </p>
        </div>

        <div className={`p-6 rounded-lg border ${
          theme === 'dark'
            ? 'bg-blue-500/10 border-blue-500/30'
            : 'bg-blue-50 border-blue-200'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className={`p-2 rounded-lg ${
              theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'
            }`}>
              <Eye className="w-6 h-6 text-blue-500" />
            </div>
            <span className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-blue-400' : 'text-blue-600'
            }`}>
              {acompanhadas}
            </span>
          </div>
          <h3 className={`text-sm font-semibold uppercase tracking-wider ${
            theme === 'dark' ? 'text-blue-300' : 'text-blue-700'
          }`}>
            Em Acompanhamento
          </h3>
          <p className={`text-xs mt-1 ${
            theme === 'dark' ? 'text-blue-200/70' : 'text-blue-600/70'
          }`}>
            Sendo monitoradas
          </p>
        </div>
      </div>

      <div className={`p-4 rounded-lg ${
        theme === 'dark'
          ? 'bg-gray-800/50 backdrop-blur-xl border border-cyan-500/30'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-400'
              }`} />
              <input
                type="text"
                placeholder="Buscar por nome, código, curso ou candidato..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-10 pr-4 py-2.5 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-900/50 text-white placeholder:text-gray-400 border border-cyan-500/30 focus:outline-none focus:border-cyan-500'
                    : 'bg-gray-50 text-gray-900 placeholder:text-gray-400 border border-gray-300 focus:outline-none focus:border-blue-500'
                }`}
              />
            </div>
          </div>

          <select
            value={filterConsultor}
            onChange={(e) => setFilterConsultor(e.target.value)}
            className={`px-4 py-2.5 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-gray-900/50 text-white border border-cyan-500/30 focus:outline-none focus:border-cyan-500'
                : 'bg-gray-50 text-gray-900 border border-gray-300 focus:outline-none focus:border-blue-500'
            }`}
          >
            <option value="TODOS">Todos os Consultores</option>
            {allConsultores.map((consultor) => (
              <option key={consultor} value={consultor}>
                {consultor}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className={`text-xl font-bold flex items-center gap-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            <CheckCircle className="w-5 h-5 text-green-500" />
            Registros aprovados com qualidade
          </h2>
          <div className="bg-green-500 text-white px-3 py-1 rounded-lg font-bold text-sm">
            {filteredAudits.length} Registros
          </div>
        </div>

        <div className={`rounded-lg overflow-hidden ${
          theme === 'dark'
            ? 'bg-gray-800/50 backdrop-blur-xl border border-cyan-500/30'
            : 'bg-white border border-gray-200'
        }`}>
          {loading ? (
            <div className="p-8 text-center">
              <div className={`text-lg ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                Carregando...
              </div>
            </div>
          ) : filteredAudits.length === 0 ? (
            <div className="p-8 text-center">
              <TrendingUp className={`w-12 h-12 mx-auto mb-4 ${
                theme === 'dark' ? 'text-gray-600' : 'text-gray-400'
              }`} />
              <p className={`text-lg ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                Nenhum registro encontrado
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={
                  theme === 'dark'
                    ? 'bg-gray-900/50 border-b border-cyan-500/30'
                    : 'bg-gray-50 border-b border-gray-200'
                }>
                  <tr>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Status</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Aluno</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Candidato</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Código</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Consultor</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Curso</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Auditoria de Dados</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Auditor</th>
                    <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-gray-700'
                    }`}>Bitrix</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${
                  theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
                }`}>
                  {filteredAudits.map((audit) => (
                    <tr
                      key={audit.id}
                      onClick={() => setSelectedAudit(audit)}
                      className={`transition-colors cursor-pointer ${
                        theme === 'dark'
                          ? 'hover:bg-gray-700/50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-500/10 text-green-500 rounded-full text-xs font-semibold border border-green-500/20">
                          <CheckCircle className="w-3.5 h-3.5" />
                          QUALIDADE
                        </span>
                      </td>
                      <td className={`px-4 py-3 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {audit.nome_negocio}
                      </td>
                      <td className={`px-4 py-3 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {audit.nome_candidato || '-'}
                      </td>
                      <td className={`px-4 py-3 font-mono text-sm ${
                        theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                      }`}>
                        {audit.codigo_aluno || '-'}
                      </td>
                      <td className={`px-4 py-3 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {audit.consultor}
                      </td>
                      <td className={`px-4 py-3 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {audit.curso}
                      </td>
                      <td className={`px-4 py-3 text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        {audit.data_auditoria ? format(parseISO(audit.data_auditoria), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '-'}
                      </td>
                      <td className={`px-4 py-3 text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        {audit.auditor || '-'}
                      </td>
                      <td className="px-4 py-3">
                        {audit.bitrix_deal_link ? (
                          <a
                            href={audit.bitrix_deal_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-sm transition-colors ${
                              theme === 'dark'
                                ? 'text-cyan-400 hover:text-cyan-300'
                                : 'text-blue-600 hover:text-blue-700'
                            }`}
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : (
                          <span className={`text-sm ${
                            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                          }`}>-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`text-right text-sm ${
          theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
        }`}>
          Exibindo {filteredAudits.length} de {filteredAudits.length} registros de qualidade
        </div>
      </div>

      {selectedAudit && (
        <AuditDetailModal
          audit={selectedAudit}
          onClose={() => setSelectedAudit(null)}
          onSave={() => {
            fetchData();
            setSelectedAudit(null);
          }}
        />
      )}
    </div>
  );
}
