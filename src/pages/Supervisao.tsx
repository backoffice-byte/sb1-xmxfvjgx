import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Users, TrendingUp, AlertTriangle, FileText, TrendingDown, ArrowLeft, Search, Filter, CheckCircle, ExternalLink, XCircle } from 'lucide-react';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfDay } from 'date-fns';
import AuditList from '../components/dashboard/AuditList';
import InconsistencyModal from '../components/quality/InconsistencyModal';
import { Link } from 'react-router-dom';
import { useIntervalWhenVisible } from '../hooks/usePageVisibility';

interface Audit {
  id: string;
  nome_negocio: string;
  consultor: string;
  resultado_avaliacao: string;
  data_auditoria: string | null;
  bitrix_deal_link: string | null;
  motivo_inconsistencia: string | null;
  curso?: string;
  codigo?: string;
  bitrix_deal_id?: string;
  link_conversa?: string;
}

interface AuditJustification {
  id: string;
  deal_id: string;
  deal_title: string;
  aluno: string;
  codigo: string;
  curso: string;
  consultor: string;
  etapa_origem: string;
  etapa_destino: string;
  comentario: string;
  alterado_por_nome: string;
  data_alteracao: string;
  bitrix_deal_link: string;
}

interface InconsistencyTreatment {
  id: string;
  student_name: string;
  consultant_name: string;
  course: string | null;
  decision_type: 'justify' | 'not_approve';
  justification_text: string | null;
  treated_by_name: string;
  treated_at: string;
  bitrix_deal_link: string | null;
}

export default function Supervisao() {
  const [audits, setAudits] = useState<Audit[]>([]);
  const [justifications, setJustifications] = useState<AuditJustification[]>([]);
  const [notApprovedTreatments, setNotApprovedTreatments] = useState<InconsistencyTreatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('mes');
  const [selectedConsultor, setSelectedConsultor] = useState('TODOS');
  const [activeTab, setActiveTab] = useState('inconsistencias');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAudit, setSelectedAudit] = useState<Audit | null>(null);
  const [showInconsistencyModal, setShowInconsistencyModal] = useState(false);

  useEffect(() => {
    loadData();
    loadJustifications();
    loadNotApprovedTreatments();
    syncJustificationsAuto();
  }, []);

  useIntervalWhenVisible(() => {
    loadData();
    loadJustifications();
    loadNotApprovedTreatments();
    syncJustificationsAuto();
  }, 60000);

  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from('audits')
        .select('*')
        .order('data_auditoria', { ascending: false });

      if (error) throw error;
      setAudits(data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadJustifications = async () => {
    try {
      const { data, error } = await supabase
        .from('audit_justifications')
        .select('*')
        .order('data_alteracao', { ascending: false });

      if (error) throw error;
      setJustifications(data || []);
    } catch (error) {
      console.error('Erro ao carregar justificativas:', error);
    }
  };

  const loadNotApprovedTreatments = async () => {
    try {
      const { data, error } = await supabase
        .from('inconsistency_treatments')
        .select('*')
        .eq('decision_type', 'not_approve')
        .order('treated_at', { ascending: false });

      if (error) throw error;
      setNotApprovedTreatments(data || []);
    } catch (error) {
      console.error('Erro ao carregar tratativas não aprovadas:', error);
    }
  };

  const syncJustificationsAuto = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-bitrix-justifications?days=30`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      await loadJustifications();
    } catch (error) {
      console.error('Erro na sincronização automática:', error);
    }
  };

  const filteredByDate = audits.filter(audit => {
    if (!audit.data_auditoria) return false;
    const auditDate = new Date(audit.data_auditoria);
    const now = new Date();

    switch (dateRange) {
      case 'hoje':
        return auditDate >= startOfDay(now);
      case 'semana':
        return auditDate >= startOfWeek(now) && auditDate <= endOfWeek(now);
      case 'mes':
        return auditDate >= startOfMonth(now) && auditDate <= endOfMonth(now);
      default:
        return true;
    }
  });

  const filteredByConsultor = selectedConsultor === 'TODOS'
    ? filteredByDate
    : filteredByDate.filter(a => a.consultor === selectedConsultor);

  const filteredAudits = searchTerm.trim() === ''
    ? filteredByConsultor
    : filteredByConsultor.filter(audit => {
        const search = searchTerm.toLowerCase();
        return (
          audit.nome_negocio?.toLowerCase().includes(search) ||
          audit.consultor?.toLowerCase().includes(search) ||
          audit.curso?.toLowerCase().includes(search) ||
          audit.codigo?.toLowerCase().includes(search) ||
          audit.motivo_inconsistencia?.toLowerCase().includes(search)
        );
      });

  const consultores = [...new Set(audits.map(a => a.consultor))].filter(Boolean).sort();

  const total = filteredAudits.length;
  const inconsistencias = filteredAudits.filter(a =>
    a.resultado_avaliacao === 'INCONSISTÊNCIA' ||
    a.resultado_avaliacao === 'INCONSISTENCIA'
  ).length;
  const regulares = filteredAudits.filter(a => a.resultado_avaliacao === 'REGULAR').length;
  const justificadasBitrix = justifications.length + filteredAudits.filter(a => a.resultado_avaliacao === 'JUSTIFICADA').length;
  const pendentes = filteredAudits.filter(a => a.resultado_avaliacao === 'PENDENTE').length;
  const taxaInconsistencia = total > 0 ? ((inconsistencias / total) * 100).toFixed(1) : '0';
  const taxaRegular = total > 0 ? ((regulares / total) * 100).toFixed(1) : '0';
  const taxaJustificadas = total > 0 ? ((justificadasBitrix / total) * 100).toFixed(1) : '0';

  const inconsistenciasPorTipo = filteredAudits
    .filter(a =>
      (a.resultado_avaliacao === 'INCONSISTÊNCIA' || a.resultado_avaliacao === 'INCONSISTENCIA') &&
      a.motivo_inconsistencia
    )
    .reduce((acc, audit) => {
      const tipo = audit.motivo_inconsistencia!;
      acc[tipo] = (acc[tipo] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const topInconsistencias = Object.entries(inconsistenciasPorTipo)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const consultorRanking = consultores.map(consultor => {
    const consultorAudits = filteredAudits.filter(a => a.consultor === consultor);
    const consultorInconsistencias = consultorAudits.filter(a =>
      a.resultado_avaliacao === 'INCONSISTÊNCIA' ||
      a.resultado_avaliacao === 'INCONSISTENCIA'
    ).length;
    const taxa = consultorAudits.length > 0 ? (consultorInconsistencias / consultorAudits.length) * 100 : 0;

    return {
      nome: consultor,
      total: consultorAudits.length,
      inconsistencias: consultorInconsistencias,
      taxa: taxa.toFixed(1)
    };
  }).sort((a, b) => b.inconsistencias - a.inconsistencias);

  const justificadasSistema = filteredAudits.filter(a => a.resultado_avaliacao === 'JUSTIFICADA');

  const todosConsultoresJustificados = [
    ...new Set([
      ...justifications.map(j => j.consultor),
      ...justificadasSistema.map(a => a.consultor)
    ])
  ].filter(Boolean);

  const consultorRankingJustificadas = todosConsultoresJustificados.map(consultor => {
    const justificadasBitrix = justifications.filter(j => j.consultor === consultor).length;
    const justificadasInternas = justificadasSistema.filter(a => a.consultor === consultor).length;
    const total = justificadasBitrix + justificadasInternas;

    return {
      nome: consultor,
      justificadas: total
    };
  }).filter(c => c.justificadas > 0).sort((a, b) => b.justificadas - a.justificadas);

  const consultoresNaoAprovados = [...new Set(notApprovedTreatments.map(t => t.consultant_name))].filter(Boolean);

  const consultorRankingNaoAprovadas = consultoresNaoAprovados.map(consultor => {
    const consultorNaoAprovadas = notApprovedTreatments.filter(t => t.consultant_name === consultor).length;

    return {
      nome: consultor,
      naoAprovadas: consultorNaoAprovadas
    };
  }).filter(c => c.naoAprovadas > 0).sort((a, b) => b.naoAprovadas - a.naoAprovadas);

  const handleInconsistencyClick = (audit: Audit) => {
    if (audit.resultado_avaliacao === 'INCONSISTÊNCIA' || audit.resultado_avaliacao === 'INCONSISTENCIA') {
      setSelectedAudit(audit);
      setShowInconsistencyModal(true);
    }
  };

  const handleModalClose = () => {
    setShowInconsistencyModal(false);
    setSelectedAudit(null);
  };

  const handleModalSaved = () => {
    loadData();
    loadJustifications();
    loadNotApprovedTreatments();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Link to="/">
          <button className="mb-3 px-4 py-2 text-sm text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10 border border-cyan-500/30 rounded-lg transition-colors flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </button>
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold uppercase tracking-tight bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
              SUPERVISÃO EM TEMPO REAL
            </h1>
            <p className="text-cyan-300/70 mt-1 text-sm font-medium">
              Acompanhamento detalhado de inconsistências e performance
            </p>
          </div>

          <div className="flex gap-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 text-sm bg-slate-800 text-white border border-cyan-500/30 rounded-lg focus:outline-none focus:border-cyan-400"
            >
              <option value="hoje">Hoje</option>
              <option value="semana">Esta Semana</option>
              <option value="mes">Este Mês</option>
              <option value="todos">Todos</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-slate-900/50 backdrop-blur-xl border-l-4 border-l-cyan-500 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-cyan-200 font-semibold">Total de Auditorias</p>
              <p className="text-3xl font-bold text-white mt-1">{total}</p>
            </div>
            <FileText className="w-10 h-10 text-cyan-500 opacity-20" />
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border-l-4 border-l-red-500 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-cyan-200 font-semibold">Inconsistências</p>
              <p className="text-3xl font-bold text-red-300 mt-1">{inconsistencias}</p>
              <p className="text-[10px] text-red-300 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {taxaInconsistencia}% do total
              </p>
            </div>
            <AlertTriangle className="w-10 h-10 text-red-500 opacity-20" />
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border-l-4 border-l-green-500 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-cyan-200 font-semibold">Regulares</p>
              <p className="text-3xl font-bold text-green-300 mt-1">{regulares}</p>
              <p className="text-[10px] text-green-300 mt-1 flex items-center gap-1">
                <TrendingDown className="w-3 h-3" />
                {taxaRegular}% do total
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
              <span className="text-2xl text-green-400">✓</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border-l-4 border-l-blue-500 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-cyan-200 font-semibold">Justificadas (Bitrix)</p>
              <p className="text-3xl font-bold text-blue-300 mt-1">{justificadasBitrix}</p>
              <p className="text-[10px] text-blue-300 mt-1 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                {justificadasBitrix} movidas para Aprovado Alexandre
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border-l-4 border-l-yellow-500 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-cyan-200 font-semibold">Pendentes</p>
              <p className="text-3xl font-bold text-yellow-300 mt-1">{pendentes}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <span className="text-2xl text-yellow-400">⏱</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-cyan-500/30">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              Tipos de Inconsistências Mais Comuns
            </h2>
          </div>
          <div className="p-4">
            {topInconsistencias.length === 0 ? (
              <p className="text-center text-cyan-300/70 py-8 text-sm">Nenhuma inconsistência registrada</p>
            ) : (
              <div className="space-y-3">
                {topInconsistencias.map(([tipo, quantidade], index) => (
                  <div key={tipo} className="flex items-center justify-between p-3 bg-slate-800/50 border border-cyan-500/20 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-300 flex items-center justify-center font-semibold text-sm">
                        {index + 1}
                      </div>
                      <span className="font-medium text-cyan-100 text-sm">{tipo}</span>
                    </div>
                    <span className="px-3 py-1 bg-red-500/20 text-red-300 border border-red-500/30 rounded-full text-xs font-medium">
                      {quantidade} {quantidade === 1 ? 'ocorrência' : 'ocorrências'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-cyan-500/30">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" />
              Ranking de Consultores (Inconsistências)
            </h2>
          </div>
          <div className="p-4">
            {consultorRanking.length === 0 ? (
              <p className="text-center text-cyan-300/70 py-8 text-sm">Nenhum dado disponível</p>
            ) : (
              <div className="space-y-3">
                {consultorRanking.slice(0, 5).map((consultor, index) => (
                  <div key={consultor.nome} className="flex items-center justify-between p-3 bg-slate-800/50 border border-cyan-500/20 rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                        index === 0 ? 'bg-yellow-500/20 text-yellow-300' :
                        index === 1 ? 'bg-slate-500/20 text-slate-300' :
                        index === 2 ? 'bg-orange-500/20 text-orange-300' :
                        'bg-slate-500/20 text-slate-400'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-cyan-100 text-sm">{consultor.nome}</p>
                        <p className="text-xs text-cyan-300/70">{consultor.total} auditorias</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        parseFloat(consultor.taxa) > 30 ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                        parseFloat(consultor.taxa) > 10 ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                        'bg-green-500/20 text-green-300 border border-green-500/30'
                      }`}>
                        {consultor.taxa}%
                      </span>
                      <p className="text-xs text-cyan-300/70 mt-1">{consultor.inconsistencias} erros</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden">
        <div className="bg-slate-800/20 px-4 py-3 border-b border-cyan-500/20">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, código ou curso..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/50 border border-cyan-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-cyan-400" />
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
                className="bg-slate-900/50 border border-cyan-500/30 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-400 min-w-[200px]"
              >
                <option value="inconsistencias">Inconsistências Pendentes</option>
                <option value="justificadas_sistema">Justificadas (Sistema)</option>
                <option value="justificadas_bitrix">Justificadas (Bitrix)</option>
                <option value="nao_aprovadas">Não Aprovadas</option>
                <option value="pendentes">Pendentes</option>
                <option value="todas">Todos os Status</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedConsultor}
                onChange={(e) => setSelectedConsultor(e.target.value)}
                className="bg-slate-900/50 border border-cyan-500/30 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-400 min-w-[200px]"
              >
                <option value="TODOS">Todos os Consultores</option>
                {consultores.map(consultor => (
                  <option key={consultor} value={consultor}>{consultor}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          {activeTab === 'inconsistencias' && (
            <AuditList
              audits={filteredAudits.filter(a =>
                a.resultado_avaliacao === 'INCONSISTÊNCIA' ||
                a.resultado_avaliacao === 'INCONSISTENCIA'
              )}
              onEdit={handleInconsistencyClick}
              onView={handleInconsistencyClick}
              onRowClick={handleInconsistencyClick}
              showActions={true}
            />
          )}
          {activeTab === 'justificadas_sistema' && (
            <AuditList
              audits={filteredAudits.filter(a => a.resultado_avaliacao === 'JUSTIFICADA')}
              onEdit={() => {}}
              onView={() => {}}
              showActions={false}
            />
          )}
          {activeTab === 'nao_aprovadas' && (
            <AuditList
              audits={filteredAudits.filter(a => a.resultado_avaliacao === 'NÃO APROVADA')}
              onEdit={() => {}}
              onView={() => {}}
              showActions={false}
            />
          )}
          {activeTab === 'justificadas_bitrix' && (
            <div className="overflow-x-auto">
              {justifications.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 text-blue-400/50 mx-auto mb-3" />
                  <p className="text-cyan-300/70 text-sm">Nenhuma justificativa encontrada</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-slate-800/50 border-b border-cyan-500/30">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Aluno</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Código</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Curso</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Consultor</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Justificativa</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Aprovado Por</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Data</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-cyan-200 uppercase tracking-wider">Bitrix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cyan-500/20">
                    {justifications.map((justification) => (
                      <tr key={justification.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded text-xs font-medium">
                            JUSTIFICADA
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-cyan-100">{justification.aluno || '—'}</td>
                        <td className="px-4 py-3 text-sm text-cyan-100">{justification.codigo || '—'}</td>
                        <td className="px-4 py-3 text-sm text-cyan-100">{justification.curso || '—'}</td>
                        <td className="px-4 py-3 text-sm text-cyan-100">{justification.consultor || '—'}</td>
                        <td className="px-4 py-3 text-sm text-cyan-100 max-w-xs truncate" title={justification.comentario}>
                          {justification.comentario || '—'}
                        </td>
                        <td className="px-4 py-3 text-sm text-cyan-100">{justification.alterado_por_nome || '—'}</td>
                        <td className="px-4 py-3 text-sm text-cyan-100">
                          {justification.data_alteracao ? new Date(justification.data_alteracao).toLocaleDateString('pt-BR') : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {justification.bitrix_deal_link && (
                            <a
                              href={justification.bitrix_deal_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-cyan-400 hover:text-cyan-300 transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
          {activeTab === 'pendentes' && (
            <AuditList
              audits={filteredAudits.filter(a => a.resultado_avaliacao === 'PENDENTE')}
              onEdit={() => {}}
              onView={() => {}}
              showActions={false}
            />
          )}
          {activeTab === 'todas' && (
            <AuditList
              audits={filteredAudits}
              onEdit={() => {}}
              onView={() => {}}
              showActions={false}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-cyan-500/30">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-blue-400" />
                Justificadas
              </h2>
              <Link
                to="/auditoria/supervisao/justificadas"
                className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1"
              >
                Ver todas
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
            <span className="text-xs text-cyan-300/70">
              {justificadasBitrix} justificativa{justificadasBitrix !== 1 ? 's' : ''} encontrada{justificadasBitrix !== 1 ? 's' : ''} ({justifications.length} do Bitrix + {justificadasSistema.length} do Sistema)
            </span>
          </div>
          <div className="p-4">
            {consultorRankingJustificadas.length === 0 ? (
              <p className="text-center text-cyan-300/70 py-8 text-sm">Nenhuma auditoria justificada</p>
            ) : (
              <div className="space-y-3">
                {consultorRankingJustificadas.slice(0, 6).map((consultor, index) => (
                  <div key={consultor.nome} className="flex items-center justify-between p-3 bg-slate-800/50 border border-cyan-500/20 rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-300 flex items-center justify-center font-semibold text-sm">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-cyan-100 text-sm">{consultor.nome}</p>
                        <p className="text-xs text-cyan-300/70">Consultor</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full text-xs font-medium">
                        {consultor.justificadas}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-cyan-500/30">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-400" />
                Não Aprovadas
              </h2>
            </div>
            <span className="text-xs text-cyan-300/70">
              {notApprovedTreatments.length} tratativa{notApprovedTreatments.length !== 1 ? 's' : ''} encontrada{notApprovedTreatments.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="p-4">
            {consultorRankingNaoAprovadas.length === 0 ? (
              <p className="text-center text-cyan-300/70 py-8 text-sm">Nenhuma tratativa não aprovada</p>
            ) : (
              <div className="space-y-3">
                {consultorRankingNaoAprovadas.slice(0, 6).map((consultor, index) => (
                  <div key={consultor.nome} className="flex items-center justify-between p-3 bg-slate-800/50 border border-cyan-500/20 rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-300 flex items-center justify-center font-semibold text-sm">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-cyan-100 text-sm">{consultor.nome}</p>
                        <p className="text-xs text-cyan-300/70">Consultor</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-3 py-1 bg-red-500/20 text-red-300 border border-red-500/30 rounded-full text-xs font-medium">
                        {consultor.naoAprovadas}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showInconsistencyModal && (
        <InconsistencyModal
          audit={selectedAudit}
          onClose={handleModalClose}
          onSaved={handleModalSaved}
        />
      )}
    </div>
  );
}
