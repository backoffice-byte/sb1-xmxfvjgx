import React, { useState, useEffect } from 'react';
import { RefreshCw, Search, TrendingUp, Users, UserCheck, ArrowRightLeft, Target, Trash2, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { supabase } from '../lib/supabase';

const WEBHOOK = "https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s/";
const PIPELINE_ID = "16";
const RAFAELA_ID = "36";
const USUARIO_CRM_ID = "10";
const ETAPA_BASE_EXTRAIDA = "C16:NEW";

interface LeadCriado {
  id: string;
  bitrix_deal_id: string;
  titulo_negocio: string;
  pipeline_id: string;
  pipeline_nome: string;
  data_criacao_deal_utc?: string;
  data_criacao_deal_br?: string;
  data_distribuicao_utc?: string;
  data_distribuicao_br?: string;
  data_ganho_utc?: string;
  data_ganho_br?: string;
  criado_por_id: string;
  criado_por_nome: string;
  origem_do_lead: string;
  responsavel_inicial_id: string;
  responsavel_inicial_nome: string;
  responsavel_final_id: string;
  responsavel_final_nome: string;
  etapa_inicial: string;
  etapa_atual: string;
  pipeline_origem: string;
  flag_ganho: boolean;
  flag_desvio_responsavel: boolean;
  flag_desvio_etapa: boolean;
  flag_moved_pipeline: boolean;
  status_governanca: string;
  transferencias: string;
  total_transferencias: number;
}

export default function LeadsCriados() {
  const [loading, setLoading] = useState(false);
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroOrigem, setFiltroOrigem] = useState('todos');
  const [filtroGovernanca, setFiltroGovernanca] = useState('todos');
  const [dataInicio, setDataInicio] = useState('2026-01-12');
  const [dataFim, setDataFim] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [autoSync, setAutoSync] = useState(false);
  const [leadsCriados, setLeadsCriados] = useState<LeadCriado[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  useEffect(() => {
    carregarLeads();
  }, []);

  useEffect(() => {
    if (!autoSync) return;

    const interval = setInterval(async () => {
      await verificarNovosLeads();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoSync, leadsCriados]);

  const carregarLeads = async () => {
    try {
      setIsLoadingData(true);
      const { data, error } = await supabase
        .from('leads_criados')
        .select('*')
        .order('data_criacao_deal_br', { ascending: false });

      if (error) throw error;
      setLeadsCriados(data || []);
    } catch (error) {
      console.error('Erro ao carregar leads:', error);
      alert('Erro ao carregar leads');
    } finally {
      setIsLoadingData(false);
    }
  };

  const excluirDados = async () => {
    if (!confirm('⚠️ ATENÇÃO: Isso irá EXCLUIR TODOS os leads criados. Deseja continuar?')) {
      return;
    }

    try {
      setAutoSync(false);
      setLoading(true);

      const { error } = await supabase
        .from('leads_criados')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (error) throw error;

      alert('Todos os leads foram excluídos com sucesso!');
      await carregarLeads();
    } catch (error) {
      console.error('Erro ao excluir:', error);
      alert('Erro ao excluir dados');
    } finally {
      setLoading(false);
    }
  };

  const verificarNovosLeads = async () => {
    try {
      const dataInicioFormatada = `${dataInicio}T00:00:00-03:00`;
      const dataFimFormatada = `${dataFim}T23:59:59-03:00`;

      const filter = {
        'CATEGORY_ID': PIPELINE_ID,
        '>=DATE_CREATE': dataInicioFormatada,
        '<=DATE_CREATE': dataFimFormatada
      };

      const response = await fetch(`${WEBHOOK}crm.deal.list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filter, start: 0 })
      });

      const data = await response.json();
      const totalBitrix = data.total || 0;
      const totalLocal = leadsCriados.length;

      if (totalBitrix > totalLocal) {
        console.log(`${totalBitrix - totalLocal} novo(s) lead(s) detectado(s)! Importando...`);
        await importarLeadsBitrix(true);
      }
    } catch (error) {
      console.error('Erro ao verificar novos leads:', error);
    }
  };

  const converterUTCparaBrasil = (dataUTC: string) => {
    if (!dataUTC) return null;
    const date = new Date(dataUTC);
    date.setHours(date.getHours() - 3);
    return date.toISOString();
  };

  const mapearUsuarios = async () => {
    try {
      const mapa: Record<string, string> = {};
      let start = 0;
      let hasMore = true;

      while (hasMore) {
        const response = await fetch(`${WEBHOOK}user.get`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ start })
        });

        const data = await response.json();
        const usuarios = data.result || [];

        if (usuarios.length === 0) {
          hasMore = false;
        } else {
          usuarios.forEach((u: any) => {
            const nome = `${u.NAME || ""} ${u.LAST_NAME || ""}`.trim();
            if (nome) mapa[String(u.ID)] = nome;
          });

          start += 50;
          if (usuarios.length < 50) hasMore = false;
        }
      }

      return mapa;
    } catch (error) {
      console.error('Erro ao mapear usuários:', error);
      return {};
    }
  };

  const buscarTimeline = async (dealId: string) => {
    try {
      const response = await fetch(`${WEBHOOK}crm.timeline.list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filter: {
            ENTITY_TYPE: 'deal',
            ENTITY_ID: dealId
          },
          order: { ID: 'ASC' }
        })
      });
      const data = await response.json();
      return data.result?.items || [];
    } catch (error) {
      console.error('Erro ao buscar timeline:', error);
      return [];
    }
  };

  const importarLeadsBitrix = async (silencioso = false) => {
    if (loading) return;

    try {
      setLoading(true);
      setProgresso({ atual: 0, total: 0 });
      if (!silencioso) {
        alert('Buscando negócios do pipeline Unicesumar Graduação...');
      }

      const usuariosMap = await mapearUsuarios();

      const { data: leadsExistentes } = await supabase
        .from('leads_criados')
        .select('bitrix_deal_id, id');

      const idsExistentes = new Set(leadsExistentes?.map(l => l.bitrix_deal_id) || []);
      const leadsExistentesMap = new Map(leadsExistentes?.map(l => [l.bitrix_deal_id, l.id]) || []);

      const dataInicioFormatada = `${dataInicio}T00:00:00-03:00`;
      const dataFimFormatada = `${dataFim}T23:59:59-03:00`;

      const filter = {
        'CATEGORY_ID': PIPELINE_ID,
        '>=DATE_CREATE': dataInicioFormatada,
        '<=DATE_CREATE': dataFimFormatada
      };

      const initialResponse = await fetch(`${WEBHOOK}crm.deal.list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filter, start: 0 })
      });

      const initialData = await initialResponse.json();
      const totalDeals = initialData.total || 0;

      setProgresso({ atual: 0, total: totalDeals });
      if (!silencioso) {
        alert(`${totalDeals.toLocaleString()} negócios encontrados no pipeline`);
      }

      const todosDeals = [];
      let start = 0;
      let hasMore = true;

      while (hasMore) {
        const response = await fetch(`${WEBHOOK}crm.deal.list`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filter,
            order: { "DATE_CREATE": "DESC" },
            start,
            select: [
              "ID",
              "TITLE",
              "CATEGORY_ID",
              "STAGE_ID",
              "STAGE_SEMANTIC_ID",
              "ASSIGNED_BY_ID",
              "CREATED_BY_ID",
              "DATE_CREATE",
              "DATE_MODIFY",
              "CLOSEDATE"
            ]
          })
        });

        const data = await response.json();
        const deals = data.result || [];

        if (deals.length === 0) {
          hasMore = false;
        } else {
          todosDeals.push(...deals);
          setProgresso({ atual: todosDeals.length, total: totalDeals });

          start = data.next || null;
          if (start === null) hasMore = false;
        }
      }

      if (!silencioso) {
        alert('Analisando histórico de mudanças...');
      }

      const leadsParaCriar = [];
      const leadsParaAtualizar = [];

      for (let i = 0; i < todosDeals.length; i++) {
        const deal = todosDeals[i];

        const timeline = await buscarTimeline(deal.ID);
        timeline.sort((a: any, b: any) => new Date(a.CREATED).getTime() - new Date(b.CREATED).getTime());

        const DATA_CRIACAO = deal.DATE_CREATE;
        const USUARIO_CRIADOR = deal.CREATED_BY_ID;
        const ORIGEM_DO_LEAD = USUARIO_CRIADOR == USUARIO_CRM_ID ? "Leads CRM" : "FORA do CRM";

        let RESPONSAVEL_INICIAL = deal.ASSIGNED_BY_ID;
        let ETAPA_INICIAL = null;
        let PIPELINE_ORIGEM = deal.CATEGORY_ID;

        const primeiroEvento = timeline[0];
        if (primeiroEvento) {
          ETAPA_INICIAL = primeiroEvento.ASSOCIATED_ENTITY_ID || deal.STAGE_ID;
        } else {
          ETAPA_INICIAL = deal.STAGE_ID;
        }

        let FLAG_DESVIO_RESPONSAVEL = RESPONSAVEL_INICIAL != RAFAELA_ID ? 1 : 0;
        let FLAG_DESVIO_ETAPA = ETAPA_INICIAL != ETAPA_BASE_EXTRAIDA ? 1 : 0;
        let FLAG_MOVED_PIPELINE = PIPELINE_ORIGEM != PIPELINE_ID ? 1 : 0;

        let DATA_DISTRIBUICAO = null;
        let RESPONSAVEL_FINAL = deal.ASSIGNED_BY_ID;
        const transferencias = [];

        for (const evento of timeline) {
          if (evento.TYPE_CATEGORY_ID === 5) {
            const settings = evento.SETTINGS ? JSON.parse(evento.SETTINGS) : {};
            const FROM = settings.FROM_USER_ID;
            const TO = settings.TO_USER_ID;

            if (FROM && TO && FROM != TO) {
              transferencias.push({
                resp_antigo_id: FROM,
                resp_antigo_nome: usuariosMap[FROM] || 'Não identificado',
                resp_novo_id: TO,
                resp_novo_nome: usuariosMap[TO] || 'Não identificado',
                data_transferencia_utc: evento.CREATED,
                data_transferencia_br: converterUTCparaBrasil(evento.CREATED)
              });

              if (FROM == RAFAELA_ID && TO != RAFAELA_ID && !DATA_DISTRIBUICAO) {
                DATA_DISTRIBUICAO = evento.CREATED;
                RESPONSAVEL_FINAL = TO;
              }
            }
          }
        }

        const ETAPA_ATUAL = deal.STAGE_ID;
        const FLAG_GANHO = deal.STAGE_SEMANTIC_ID === 'S' ? 1 : 0;
        const DATA_GANHO = FLAG_GANHO ? deal.DATE_MODIFY : null;

        const STATUS_GOVERNANCA =
          (ORIGEM_DO_LEAD === "FORA do CRM" ||
           FLAG_DESVIO_RESPONSAVEL === 1 ||
           FLAG_DESVIO_ETAPA === 1 ||
           FLAG_MOVED_PIPELINE === 1)
          ? "DESVIO" : "OK";

        const leadData = {
          bitrix_deal_id: deal.ID,
          titulo_negocio: deal.TITLE || `Deal ${deal.ID}`,
          pipeline_id: PIPELINE_ID,
          pipeline_nome: 'Unicesumar Graduação',
          data_criacao_deal_utc: DATA_CRIACAO,
          data_criacao_deal_br: converterUTCparaBrasil(DATA_CRIACAO),
          criado_por_id: String(USUARIO_CRIADOR || ''),
          criado_por_nome: usuariosMap[String(USUARIO_CRIADOR)] || 'Não identificado',
          origem_do_lead: ORIGEM_DO_LEAD,
          responsavel_inicial_id: String(RESPONSAVEL_INICIAL || ''),
          responsavel_inicial_nome: usuariosMap[String(RESPONSAVEL_INICIAL)] || 'Não identificado',
          etapa_inicial: ETAPA_INICIAL,
          pipeline_origem: String(PIPELINE_ORIGEM),
          data_distribuicao_utc: DATA_DISTRIBUICAO,
          data_distribuicao_br: converterUTCparaBrasil(DATA_DISTRIBUICAO),
          responsavel_final_id: String(RESPONSAVEL_FINAL || ''),
          responsavel_final_nome: usuariosMap[String(RESPONSAVEL_FINAL)] || 'Não identificado',
          etapa_atual: ETAPA_ATUAL,
          data_ganho_utc: DATA_GANHO,
          data_ganho_br: converterUTCparaBrasil(DATA_GANHO),
          flag_ganho: FLAG_GANHO === 1,
          flag_desvio_responsavel: FLAG_DESVIO_RESPONSAVEL === 1,
          flag_desvio_etapa: FLAG_DESVIO_ETAPA === 1,
          flag_moved_pipeline: FLAG_MOVED_PIPELINE === 1,
          status_governanca: STATUS_GOVERNANCA,
          transferencias: JSON.stringify(transferencias),
          total_transferencias: transferencias.length
        };

        if (idsExistentes.has(deal.ID)) {
          const existingId = leadsExistentesMap.get(deal.ID);
          leadsParaAtualizar.push({ id: existingId, data: leadData });
        } else {
          leadsParaCriar.push(leadData);
        }

        if ((i + 1) % 10 === 0 && !silencioso) {
          console.log(`Processados ${i + 1}/${todosDeals.length} negócios...`);
        }
      }

      if (leadsParaCriar.length > 0) {
        if (!silencioso) console.log('Salvando novos leads...');
        const { error } = await supabase
          .from('leads_criados')
          .insert(leadsParaCriar);

        if (error) throw error;
      }

      if (leadsParaAtualizar.length > 0) {
        if (!silencioso) console.log('Atualizando leads existentes...');
        for (const { id, data } of leadsParaAtualizar) {
          const { error } = await supabase
            .from('leads_criados')
            .update(data)
            .eq('id', id);

          if (error) throw error;
        }
      }

      await carregarLeads();
      if (!silencioso) {
        alert(`${leadsParaCriar.length} criados, ${leadsParaAtualizar.length} atualizados!`);
      }

    } catch (error) {
      console.error('Erro ao importar:', error);
      alert(`Erro: ${error}`);
    } finally {
      setLoading(false);
      setProgresso({ atual: 0, total: 0 });
    }
  };

  const leadsFiltrados = leadsCriados.filter(lead => {
    const matchSearch = searchTerm === '' ||
      lead.titulo_negocio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.responsavel_final_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.criado_por_nome?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchOrigem = filtroOrigem === 'todos' || lead.origem_do_lead === filtroOrigem;
    const matchGovernanca = filtroGovernanca === 'todos' || lead.status_governanca === filtroGovernanca;

    return matchSearch && matchOrigem && matchGovernanca;
  });

  const leadsCRM = leadsCriados.filter(l => l.origem_do_lead === "Leads CRM");
  const leadsCRMGovernanca = leadsCRM.filter(l => l.status_governanca === "OK");
  const leadsForaCRM = leadsCriados.filter(l => l.origem_do_lead === "FORA do CRM");
  const leadsComDesvio = leadsCriados.filter(l => l.status_governanca === "DESVIO");

  const stats = {
    total: leadsCriados.length,
    totalTransferencias: leadsCriados.reduce((sum, l) => sum + (l.total_transferencias || 0), 0),
    leadsCRM: leadsCRM.length,
    leadsCRMGovernanca: leadsCRMGovernanca.length,
    leadsCRMDistribuidos: leadsCRM.filter(l => l.data_distribuicao_utc).length,
    leadsCRMGanhos: leadsCRM.filter(l => l.flag_ganho).length,
    taxaConversaoCRM: leadsCRM.length > 0
      ? ((leadsCRM.filter(l => l.flag_ganho).length / leadsCRM.length) * 100).toFixed(1)
      : '0',
    leadsForaCRM: leadsForaCRM.length,
    leadsForaCRMGanhos: leadsForaCRM.filter(l => l.flag_ganho).length,
    taxaConversaoForaCRM: leadsForaCRM.length > 0
      ? ((leadsForaCRM.filter(l => l.flag_ganho).length / leadsForaCRM.length) * 100).toFixed(1)
      : '0',
    leadsComDesvio: leadsComDesvio.length,
    desvioResponsavel: leadsCriados.filter(l => l.flag_desvio_responsavel).length,
    desvioEtapa: leadsCriados.filter(l => l.flag_desvio_etapa).length,
    movidoPipeline: leadsCriados.filter(l => l.flag_moved_pipeline).length,
    totalGanhos: leadsCriados.filter(l => l.flag_ganho).length,
    taxaConversaoGeral: leadsCriados.length > 0
      ? ((leadsCriados.filter(l => l.flag_ganho).length / leadsCriados.length) * 100).toFixed(1)
      : '0',
  };

  const recebimentos: Record<string, number> = {};
  const transferenciasCount: Record<string, number> = {};
  leadsCRMGovernanca.forEach(lead => {
    if (lead.transferencias) {
      try {
        const transf = JSON.parse(lead.transferencias);
        transf.forEach((t: any) => {
          const nomeRecebe = t.resp_novo_nome;
          const nomeTransfere = t.resp_antigo_nome;
          recebimentos[nomeRecebe] = (recebimentos[nomeRecebe] || 0) + 1;
          transferenciasCount[nomeTransfere] = (transferenciasCount[nomeTransfere] || 0) + 1;
        });
      } catch (e) {}
    }
  });

  const rankingRecebimentos = Object.entries(recebimentos)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const rankingTransferencias = Object.entries(transferenciasCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const transferenciaPares: Record<string, number> = {};
  leadsCriados.forEach(lead => {
    if (lead.transferencias) {
      try {
        const transf = JSON.parse(lead.transferencias);
        transf.forEach((t: any) => {
          const par = `${t.resp_antigo_nome} → ${t.resp_novo_nome}`;
          transferenciaPares[par] = (transferenciaPares[par] || 0) + 1;
        });
      } catch (e) {}
    }
  });

  const rankingPares = Object.entries(transferenciaPares)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);

  if (isLoadingData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-300">Carregando leads...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-full px-4 py-6">
        <div className="mb-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="w-8 h-8 text-cyan-400" />
                  <h1 className="text-3xl font-bold text-white uppercase tracking-tight">
                    LEADS CRIADOS
                  </h1>
                </div>
                <p className="text-cyan-100 text-sm font-medium">
                  Auditoria e rastreabilidade completa do pipeline Unicesumar Graduação (ID 16)
                </p>
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="text-xs text-cyan-100 mb-2 block font-medium">Data Início</label>
                  <input
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    className="w-full bg-slate-700 text-white border border-cyan-500/30 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs text-cyan-100 mb-2 block font-medium">Data Fim</label>
                  <input
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    className="w-full bg-slate-700 text-white border border-cyan-500/30 rounded-lg px-3 py-2"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => importarLeadsBitrix(false)}
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold py-2 px-4 rounded-lg shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    {loading ? 'Importando...' : 'Importar Agora'}
                  </button>
                  <button
                    onClick={() => setAutoSync(!autoSync)}
                    className={`${autoSync
                      ? "bg-green-600 hover:bg-green-700"
                      : "border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10"
                    } px-4 py-2 rounded-lg`}
                  >
                    <RefreshCw className={`w-4 h-4 ${autoSync ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={excluirDados}
                    disabled={loading}
                    className="border border-red-500/50 text-red-400 hover:bg-red-500/10 hover:text-red-300 px-4 py-2 rounded-lg disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {loading && progresso.total > 0 && (
          <div className="mb-4 bg-slate-800/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="text-sm font-mono text-cyan-300">
                {progresso.atual} / {progresso.total}
              </div>
              <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all"
                  style={{ width: `${(progresso.atual / progresso.total) * 100}%` }}
                />
              </div>
              <div className="text-sm font-bold text-cyan-400">
                {Math.round((progresso.atual / progresso.total) * 100)}%
              </div>
            </div>
          </div>
        )}

        {autoSync && (
          <div className="mb-4 bg-green-900/30 backdrop-blur-xl border border-green-500/50 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-green-400 animate-spin" />
              <span className="text-sm font-medium text-green-300">
                Sincronização automática ativada - Verificando novos leads a cada 30 segundos
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <div className="bg-slate-800/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg p-4">
            <div className="text-xs text-cyan-100 uppercase font-semibold mb-2">Total Deals</div>
            <div className="text-3xl font-bold text-white">{stats.total}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-xl border border-blue-500/30 rounded-lg p-4">
            <div className="text-xs text-cyan-100 uppercase font-semibold mb-2">Leads CRM</div>
            <div className="text-3xl font-bold text-blue-300">{stats.leadsCRM}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-xl border border-orange-500/30 rounded-lg p-4">
            <div className="text-xs text-cyan-100 uppercase font-semibold mb-2">Fora do CRM</div>
            <div className="text-3xl font-bold text-orange-300">{stats.leadsForaCRM}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-xl border border-green-500/30 rounded-lg p-4">
            <div className="text-xs text-cyan-100 uppercase font-semibold mb-2">Total Ganhos</div>
            <div className="text-3xl font-bold text-green-300">{stats.totalGanhos}</div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-xl border border-red-500/30 rounded-lg p-4">
            <div className="text-xs text-cyan-100 uppercase font-semibold mb-2">Com Desvio</div>
            <div className="text-3xl font-bold text-red-300">{stats.leadsComDesvio}</div>
          </div>
        </div>

        <div className="mb-4 bg-gradient-to-br from-blue-900/30 to-indigo-900/30 backdrop-blur-xl border border-blue-500/50 rounded-lg p-5">
          <h2 className="text-blue-300 text-lg font-bold mb-4 flex items-center gap-2">
            <Users className="w-5 h-5" />
            INDICADORES - Leads CRM com Governança OK
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-slate-900/50 p-3 rounded-lg border border-blue-500/30">
              <div className="text-xs text-blue-200 mb-1">Total Leads CRM</div>
              <div className="text-3xl font-bold text-white">{stats.leadsCRM}</div>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-green-500/30">
              <div className="text-xs text-green-200 mb-1">Com Governança OK</div>
              <div className="text-3xl font-bold text-white">{stats.leadsCRMGovernanca}</div>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-purple-500/30">
              <div className="text-xs text-purple-200 mb-1">Distribuídos</div>
              <div className="text-3xl font-bold text-white">{stats.leadsCRMDistribuidos}</div>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-yellow-500/30">
              <div className="text-xs text-yellow-200 mb-1">Em Ganhos</div>
              <div className="text-3xl font-bold text-white">{stats.leadsCRMGanhos}</div>
            </div>
          </div>
          <div className="bg-slate-900/50 p-3 rounded-lg border border-cyan-500/30">
            <div className="flex items-center justify-between">
              <span className="text-sm text-cyan-200">Taxa de Conversão (CRM):</span>
              <span className="text-2xl font-bold text-cyan-400">{stats.taxaConversaoCRM}%</span>
            </div>
          </div>
        </div>

        <div className="mb-4 bg-gradient-to-br from-red-900/30 to-orange-900/30 backdrop-blur-xl border border-red-500/50 rounded-lg p-5">
          <h2 className="text-red-300 text-lg font-bold mb-4 flex items-center gap-2">
            <Target className="w-5 h-5" />
            ALERTAS - Desvios de Governança
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-slate-900/50 p-3 rounded-lg border border-orange-500/30">
              <div className="text-xs text-orange-200 mb-1">Leads Fora do CRM</div>
              <div className="text-3xl font-bold text-white">{stats.leadsForaCRM}</div>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-red-500/30">
              <div className="text-xs text-red-200 mb-1">Desvio Responsável</div>
              <div className="text-3xl font-bold text-white">{stats.desvioResponsavel}</div>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-red-500/30">
              <div className="text-xs text-red-200 mb-1">Desvio Etapa</div>
              <div className="text-3xl font-bold text-white">{stats.desvioEtapa}</div>
            </div>
            <div className="bg-slate-900/50 p-3 rounded-lg border border-red-500/30">
              <div className="text-xs text-red-200 mb-1">Movidos Pipeline</div>
              <div className="text-3xl font-bold text-white">{stats.movidoPipeline}</div>
            </div>
          </div>
          <div className="bg-slate-900/50 p-3 rounded-lg border border-red-500/30">
            <div className="flex items-center justify-between">
              <span className="text-sm text-red-200">Total com Desvio:</span>
              <span className="text-2xl font-bold text-red-400">{stats.leadsComDesvio}</span>
            </div>
          </div>
        </div>

        {rankingRecebimentos.length > 0 && (
          <div className="mb-4 bg-gradient-to-br from-purple-900/30 to-pink-900/30 backdrop-blur-xl border border-purple-500/50 rounded-lg p-5">
            <h2 className="text-purple-300 text-lg font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              DESTAQUES - Liderança em Transferências
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-900/50 p-4 rounded-lg border border-green-500/30">
                <div className="text-sm text-green-200 mb-3 font-semibold">QUEM MAIS RECEBEU LEADS</div>
                <div className="flex items-center gap-3 bg-gradient-to-br from-green-500/20 to-emerald-500/20 p-4 rounded-lg border border-green-500/50">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-2xl">#1</span>
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-bold text-white mb-1">{rankingRecebimentos[0][0]}</div>
                    <div className="text-3xl font-bold text-green-400">{rankingRecebimentos[0][1]} leads</div>
                  </div>
                </div>
              </div>

              {rankingTransferencias.length > 0 && (
                <div className="bg-slate-900/50 p-4 rounded-lg border border-orange-500/30">
                  <div className="text-sm text-orange-200 mb-3 font-semibold">QUEM MAIS TRANSFERIU LEADS</div>
                  <div className="flex items-center gap-3 bg-gradient-to-br from-orange-500/20 to-amber-500/20 p-4 rounded-lg border border-orange-500/50">
                    <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg">
                      <span className="text-white font-bold text-2xl">#1</span>
                    </div>
                    <div className="flex-1">
                      <div className="text-lg font-bold text-white mb-1">{rankingTransferencias[0][0]}</div>
                      <div className="text-3xl font-bold text-orange-400">{rankingTransferencias[0][1]} leads</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {rankingPares.length > 0 && (
          <div className="mb-4 bg-slate-800/50 backdrop-blur-xl border border-purple-500/30 rounded-lg p-5">
            <h2 className="text-purple-400 text-base font-bold mb-4 flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5" />
              Transferências de Leads (De → Para)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {rankingPares.map(([par, qtd], index) => (
                <div key={par} className="flex items-center gap-2 p-2 bg-slate-700/50 rounded border border-purple-500/20">
                  <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-pink-600 rounded flex items-center justify-center text-white font-bold text-xs">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-purple-200 truncate">{par}</div>
                    <div className="text-lg font-bold text-white">{qtd}x</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-slate-800/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-cyan-400 w-4 h-4" />
              <input
                placeholder="Buscar por negócio, criador ou responsável..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 bg-slate-700 text-white border border-cyan-500/30 rounded-lg px-3 py-2"
              />
            </div>

            <select
              value={filtroOrigem}
              onChange={(e) => setFiltroOrigem(e.target.value)}
              className="bg-slate-700 text-white border border-cyan-500/30 rounded-lg px-3 py-2"
            >
              <option value="todos">Todas as Origens</option>
              <option value="Leads CRM">Leads CRM</option>
              <option value="FORA do CRM">FORA do CRM</option>
            </select>

            <select
              value={filtroGovernanca}
              onChange={(e) => setFiltroGovernanca(e.target.value)}
              className="bg-slate-700 text-white border border-cyan-500/30 rounded-lg px-3 py-2"
            >
              <option value="todos">Todos os Status</option>
              <option value="OK">Governança OK</option>
              <option value="DESVIO">Com Desvio</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-800/50 backdrop-blur-xl border border-cyan-500/30 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-cyan-500/30">
            <h2 className="text-cyan-300 text-lg font-bold">TABELA DE AUDITORIA - Pipeline Unicesumar Graduação (ID 16)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50">
                <tr>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">ID Lead</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Negócio</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Data/Hora Criação</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Criado por</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Origem</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Resp. Inicial</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Data Distribuição</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Resp. Atual</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Etapa Atual</th>
                  <th className="text-left text-cyan-300 text-xs font-semibold p-3 border-b border-slate-600">Status Governança</th>
                </tr>
              </thead>
              <tbody>
                {leadsFiltrados.map((lead) => (
                  <tr key={lead.id} className="border-b border-slate-700 hover:bg-slate-700/30">
                    <td className="p-3 font-mono text-xs text-slate-400">{lead.bitrix_deal_id}</td>
                    <td className="p-3 font-medium text-slate-200">{lead.titulo_negocio}</td>
                    <td className="p-3 text-slate-400 text-xs">
                      {lead.data_criacao_deal_br
                        ? format(new Date(lead.data_criacao_deal_br), 'dd/MM/yyyy HH:mm', { locale: ptBR })
                        : '-'}
                    </td>
                    <td className="p-3 text-slate-300 text-xs">{lead.criado_por_nome}</td>
                    <td className="p-3">
                      {lead.origem_do_lead === 'Leads CRM' ? (
                        <span className="bg-blue-500/20 text-blue-300 border border-blue-500/50 px-2 py-1 rounded text-xs">Leads CRM</span>
                      ) : (
                        <span className="bg-orange-500/20 text-orange-300 border border-orange-500/50 px-2 py-1 rounded text-xs">FORA do CRM</span>
                      )}
                    </td>
                    <td className="p-3 text-slate-300 text-xs">{lead.responsavel_inicial_nome}</td>
                    <td className="p-3 text-slate-400 text-xs">
                      {lead.data_distribuicao_br
                        ? format(new Date(lead.data_distribuicao_br), 'dd/MM/yyyy HH:mm', { locale: ptBR })
                        : '-'}
                    </td>
                    <td className="p-3 text-slate-300 text-xs">{lead.responsavel_final_nome}</td>
                    <td className="p-3 text-slate-400 text-xs">{lead.etapa_atual}</td>
                    <td className="p-3">
                      {lead.status_governanca === 'OK' ? (
                        <span className="bg-green-500/20 text-green-300 border border-green-500/50 px-2 py-1 rounded text-xs">OK</span>
                      ) : (
                        <span className="bg-red-500/20 text-red-300 border border-red-500/50 px-2 py-1 rounded text-xs">DESVIO</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="text-sm text-cyan-100 font-medium text-right mt-4">
          Exibindo {leadsFiltrados.length} de {leadsCriados.length} negócios
        </div>
      </div>
    </div>
  );
}
