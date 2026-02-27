import { useEffect, useState } from 'react';
import { TrendingUp, Target, RefreshCw, AlertTriangle, CheckCircle2, TrendingDown, Settings, Plus, Trash2, Calendar, Briefcase, Lock, History, BarChart } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { format, getDaysInMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { useIntervalWhenVisible } from '../hooks/usePageVisibility';

const WEBHOOK = "https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s/";

interface ConsultorMetrica {
  nome: string;
  pipelineId: string;
  pipelineNome: string;
  diasTrabalhados: number;
  ganhosHoje: number;
  matriculas: number;
  mediaDia: number;
  projecaoMes: number;
  saveGap: number;
  meta: number;
  ritmoEsperado: number;
  diasUteisDoMes: number;
  diasEfetivamenteTrabalhados: number;
}

interface MetaPipeline {
  id: string;
  pipeline_id: string;
  pipeline_nome: string;
  meta_mensal: number;
}

interface Holiday {
  id: string;
  date: string;
  name: string;
  active: boolean;
}

interface Plantao {
  id: string;
  date: string;
  description: string;
  active: boolean;
}

interface Historico {
  id: string;
  mes_ano: string;
  pipeline_id: string;
  pipeline_nome: string;
  meta_mensal: number;
  total_dias_uteis: number;
  quantidade_feriados: number;
  quantidade_plantoes: number;
  total_dias_trabalhados: number;
  ritmo_esperado_final: number;
  resultado_realizado_final: number;
  data_fechamento: string;
  fechado_por: string;
  snapshot_consultores: any;
  status: string;
}

export function Metas() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [consultores, setConsultores] = useState<ConsultorMetrica[]>([]);
  const [pipelines, setPipelines] = useState<Record<string, string>>({});
  const [pipelineFilter, setPipelineFilter] = useState('TODOS');
  const [mesAno, setMesAno] = useState(format(new Date(), 'yyyy-MM'));
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 });
  const [novaMeta, setNovaMeta] = useState({ pipeline_nome: '', meta_mensal: 80 });
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [metas, setMetas] = useState<MetaPipeline[]>([]);
  const [feriados, setFeriados] = useState<Holiday[]>([]);
  const [plantoes, setPlantoes] = useState<Plantao[]>([]);
  const [historico, setHistorico] = useState<Historico[]>([]);
  const [activeTab, setActiveTab] = useState<'performance' | 'historico' | 'comparativo' | 'configuracao'>('performance');
  const [configTab, setConfigTab] = useState<'metas' | 'feriados' | 'plantoes'>('metas');
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [newHoliday, setNewHoliday] = useState({ date: '', name: '' });
  const [newPlantao, setNewPlantao] = useState({ date: '', description: '' });
  const [mesComparacao, setMesComparacao] = useState('');
  const [showComparativo, setShowComparativo] = useState(false);

  useEffect(() => {
    loadMetas();
    loadFeriados();
    loadPlantoes();
    loadHistorico();
  }, []);

  useIntervalWhenVisible(
    buscarMetricas,
    autoRefresh && consultores.length > 0 ? 30000 : null,
    [autoRefresh, consultores.length]
  );

  const showMessage = (type: 'success' | 'error' | 'info', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const loadMetas = async () => {
    try {
      const { data, error } = await supabase
        .from('meta_pipeline')
        .select('*')
        .order('pipeline_nome');
      if (error) throw error;
      setMetas(data || []);
    } catch (error) {
      console.error('Erro ao carregar metas:', error);
    }
  };

  const loadFeriados = async () => {
    try {
      const { data, error } = await supabase
        .from('holidays')
        .select('*')
        .order('date');
      if (error) throw error;
      setFeriados(data || []);
    } catch (error) {
      console.error('Erro ao carregar feriados:', error);
    }
  };

  const loadPlantoes = async () => {
    try {
      const { data, error } = await supabase
        .from('plantoes')
        .select('*')
        .order('date');
      if (error) throw error;
      setPlantoes(data || []);
    } catch (error) {
      console.error('Erro ao carregar plantões:', error);
    }
  };

  const loadHistorico = async () => {
    try {
      const { data, error } = await supabase
        .from('meta_mensal_historico')
        .select('*')
        .order('mes_ano', { ascending: false });
      if (error) throw error;
      setHistorico(data || []);
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    }
  };

  const criarMeta = async () => {
    if (!novaMeta.pipeline_nome || !novaMeta.meta_mensal) {
      showMessage('error', 'Preencha todos os campos obrigatórios');
      return;
    }
    try {
      const { error } = await supabase
        .from('meta_pipeline')
        .insert({
          pipeline_id: novaMeta.pipeline_nome,
          pipeline_nome: pipelines[novaMeta.pipeline_nome] || novaMeta.pipeline_nome,
          meta_mensal: novaMeta.meta_mensal
        });
      if (error) throw error;
      showMessage('success', 'Meta cadastrada com sucesso!');
      setNovaMeta({ pipeline_nome: '', meta_mensal: 80 });
      await loadMetas();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const deletarMeta = async (id: string) => {
    try {
      const { error } = await supabase.from('meta_pipeline').delete().eq('id', id);
      if (error) throw error;
      showMessage('success', 'Meta removida com sucesso!');
      await loadMetas();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const criarFeriado = async () => {
    if (!newHoliday.date || !newHoliday.name) {
      showMessage('error', 'Preencha todos os campos');
      return;
    }
    try {
      const { error } = await supabase.from('holidays').insert(newHoliday);
      if (error) throw error;
      showMessage('success', 'Feriado adicionado!');
      setNewHoliday({ date: '', name: '' });
      await loadFeriados();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const deletarFeriado = async (id: string) => {
    try {
      const { error } = await supabase.from('holidays').delete().eq('id', id);
      if (error) throw error;
      showMessage('success', 'Feriado removido!');
      await loadFeriados();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const criarPlantao = async () => {
    if (!newPlantao.date) {
      showMessage('error', 'Selecione uma data');
      return;
    }
    try {
      const { error } = await supabase.from('plantoes').insert(newPlantao);
      if (error) throw error;
      showMessage('success', 'Plantão adicionado!');
      setNewPlantao({ date: '', description: '' });
      await loadPlantoes();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const deletarPlantao = async (id: string) => {
    try {
      const { error } = await supabase.from('plantoes').delete().eq('id', id);
      if (error) throw error;
      showMessage('success', 'Plantão removido!');
      await loadPlantoes();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const calcularDiasUteisDoMes = (ano: number, mes: number): number => {
    const primeiroDia = new Date(ano, mes - 1, 1);
    const ultimoDia = new Date(ano, mes, 0);

    const feriadosSet = new Set(
      feriados
        .filter(f => f.active)
        .map(f => format(new Date(f.date), 'yyyy-MM-dd'))
    );

    const plantoesSet = new Set(
      plantoes
        .filter(p => p.active)
        .map(p => format(new Date(p.date), 'yyyy-MM-dd'))
    );

    let diasUteis = 0;
    let diaAtual = new Date(primeiroDia);

    while (diaAtual <= ultimoDia) {
      const diaFormatado = format(diaAtual, 'yyyy-MM-dd');
      const diaSemana = diaAtual.getDay();

      if (diaSemana >= 1 && diaSemana <= 5 && !feriadosSet.has(diaFormatado)) {
        diasUteis++;
      } else if (diaSemana === 6 && plantoesSet.has(diaFormatado)) {
        diasUteis++;
      }

      diaAtual.setDate(diaAtual.getDate() + 1);
    }

    return diasUteis;
  };

  const calcularDiasTrabalhados = (ano: number, mes: number): number => {
    const primeiroDia = new Date(ano, mes - 1, 1);
    const hoje = new Date();
    const ultimoDiaCalculado = hoje < new Date(ano, mes, 0) ? hoje : new Date(ano, mes, 0);

    const feriadosSet = new Set(
      feriados
        .filter(f => f.active)
        .map(f => format(new Date(f.date), 'yyyy-MM-dd'))
    );

    const plantoesSet = new Set(
      plantoes
        .filter(p => p.active)
        .map(p => format(new Date(p.date), 'yyyy-MM-dd'))
    );

    let diasTrabalhados = 0;
    let diaAtual = new Date(primeiroDia);

    while (diaAtual <= ultimoDiaCalculado) {
      const diaFormatado = format(diaAtual, 'yyyy-MM-dd');
      const diaSemana = diaAtual.getDay();

      if (diaSemana >= 1 && diaSemana <= 5 && !feriadosSet.has(diaFormatado)) {
        diasTrabalhados++;
      } else if (diaSemana === 6 && plantoesSet.has(diaFormatado)) {
        diasTrabalhados++;
      }

      diaAtual.setDate(diaAtual.getDate() + 1);
    }

    return diasTrabalhados;
  };

  const fecharMes = async () => {
    try {
      const [ano, mes] = mesAno.split('-').map(Number);

      const existentes = historico.filter(h => h.mes_ano === mesAno && h.status === 'fechado');
      if (existentes.length > 0) {
        showMessage('error', 'Este mês já está fechado!');
        return;
      }

      showMessage('info', 'Fechando mês...');

      const diasUteisMes = calcularDiasUteisDoMes(ano, mes);
      const diasTrabalhados = calcularDiasTrabalhados(ano, mes);

      const feriadosDoMes = feriados.filter(f => {
        const dataFeriado = new Date(f.date);
        return dataFeriado.getMonth() === mes - 1 && dataFeriado.getFullYear() === ano;
      }).length;

      const plantoesDoMes = plantoes.filter(p => {
        const dataPlantao = new Date(p.date);
        return dataPlantao.getMonth() === mes - 1 && dataPlantao.getFullYear() === ano;
      }).length;

      const porPipeline: Record<string, any> = {};
      consultores.forEach(c => {
        if (!porPipeline[c.pipelineId]) {
          porPipeline[c.pipelineId] = {
            pipeline_id: c.pipelineId,
            pipeline_nome: c.pipelineNome,
            meta_mensal: c.meta,
            consultores: [],
            total_matriculas: 0
          };
        }
        porPipeline[c.pipelineId].consultores.push(c);
        porPipeline[c.pipelineId].total_matriculas += c.matriculas;
      });

      const snapshots = await Promise.all(
        Object.values(porPipeline).map(async (pipeline: any) => {
          const ritmoEsperado = Math.round(
            (pipeline.meta_mensal / diasUteisMes) * diasTrabalhados
          );

          return supabase.from('meta_mensal_historico').insert({
            mes_ano: mesAno,
            pipeline_id: pipeline.pipeline_id,
            pipeline_nome: pipeline.pipeline_nome,
            meta_mensal: pipeline.meta_mensal,
            total_dias_uteis: diasUteisMes,
            quantidade_feriados: feriadosDoMes,
            quantidade_plantoes: plantoesDoMes,
            total_dias_trabalhados: diasTrabalhados,
            ritmo_esperado_final: ritmoEsperado,
            resultado_realizado_final: pipeline.total_matriculas,
            fechado_por: profile?.email || 'desconhecido',
            snapshot_consultores: JSON.stringify(pipeline.consultores),
            status: 'fechado'
          });
        })
      );

      await loadHistorico();
      showMessage('success', `✅ Mês ${format(new Date(ano, mes - 1), 'MM/yyyy')} fechado com sucesso!`);
    } catch (error) {
      console.error('Erro ao fechar mês:', error);
      showMessage('error', 'Erro ao fechar mês');
    }
  };

  const metasPorPipeline = metas.reduce((acc, meta) => {
    acc[meta.pipeline_id] = meta;
    return acc;
  }, {} as Record<string, MetaPipeline>);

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

  const mapearPipelines = async () => {
    try {
      const response = await fetch(`${WEBHOOK}crm.dealcategory.list`);
      const data = await response.json();
      const mapa: Record<string, string> = {};

      (data.result || []).forEach((p: any) => {
        mapa[p.ID] = p.NAME;
      });

      return mapa;
    } catch (error) {
      console.error('Erro ao mapear pipelines:', error);
      return {};
    }
  };

  const buscarMetricas = async () => {
    if (loading) return;

    try {
      setLoading(true);
      setProgresso({ atual: 0, total: 0 });
      showMessage('info', '🚀 Buscando dados do Bitrix24...');

      const [usuariosMap, pipelinesMap] = await Promise.all([
        mapearUsuarios(),
        mapearPipelines()
      ]);

      setPipelines(pipelinesMap);

      const [ano, mes] = mesAno.split('-').map(Number);
      const primeiroDia = new Date(ano, mes - 1, 1);
      const ultimoDia = new Date(ano, mes, 0);

      const diasUteisDoMes = calcularDiasUteisDoMes(ano, mes);
      const diasEfetivamenteTrabalhados = calcularDiasTrabalhados(ano, mes);

      console.log('📊 Cálculo de dias úteis:', {
        diasUteisDoMes,
        diasEfetivamenteTrabalhados
      });

      const inicioPeriodo = format(primeiroDia, "yyyy-MM-dd'T'00:00:00-03:00");
      const fimPeriodo = format(ultimoDia, "yyyy-MM-dd'T'23:59:59-03:00");

      showMessage('info', `📅 Período: ${format(primeiroDia, 'dd/MM/yyyy')} até ${format(ultimoDia, 'dd/MM/yyyy')} | Dias úteis: ${diasUteisDoMes} | Trabalhados: ${diasEfetivamenteTrabalhados}`);

      const filter = {
        'STAGE_SEMANTIC_ID': 'S',
        '>=CLOSEDATE': inicioPeriodo,
        '<=CLOSEDATE': fimPeriodo
      };

      const todosNegocios = [];
      let start = 0;
      let hasMore = true;

      const initialResponse = await fetch(`${WEBHOOK}crm.deal.list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filter, start: 0 })
      });

      const initialData = await initialResponse.json();
      const totalNegocios = initialData.total || 0;
      setProgresso({ atual: 0, total: totalNegocios });

      showMessage('info', `📊 Total de ${totalNegocios.toLocaleString()} negócios ganhos no período`);

      while (hasMore) {
        const response = await fetch(`${WEBHOOK}crm.deal.list`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filter,
            order: { "DATE_MODIFY": "DESC" },
            start,
            select: ["ID", "ASSIGNED_BY_ID", "CATEGORY_ID", "DATE_MODIFY", "CLOSEDATE"]
          })
        });

        const data = await response.json();
        const deals = data.result || [];

        if (deals.length === 0) {
          hasMore = false;
        } else {
          todosNegocios.push(...deals);
          setProgresso({ atual: todosNegocios.length, total: totalNegocios });

          start = data.next || null;
          if (start === null) hasMore = false;
        }
      }

      const metricasPorConsultor: Record<string, any> = {};
      const hoje = format(new Date(), 'yyyy-MM-dd');

      todosNegocios.forEach(deal => {
        const consultorId = deal.ASSIGNED_BY_ID;
        const consultorNome = usuariosMap[consultorId] || 'Não identificado';
        const pipelineId = deal.CATEGORY_ID;
        const pipelineNome = pipelinesMap[pipelineId] || `Pipeline ${pipelineId}`;
        const dataVenda = new Date(deal.CLOSEDATE || deal.DATE_MODIFY);
        const diaVenda = format(dataVenda, 'yyyy-MM-dd');

        if (!metricasPorConsultor[consultorId]) {
          metricasPorConsultor[consultorId] = {
            nome: consultorNome,
            porPipeline: {}
          };
        }

        if (!metricasPorConsultor[consultorId].porPipeline[pipelineId]) {
          metricasPorConsultor[consultorId].porPipeline[pipelineId] = {
            nome: pipelineNome,
            matriculas: 0,
            ganhosHoje: 0,
            diasTrabalhados: new Set()
          };
        }

        metricasPorConsultor[consultorId].porPipeline[pipelineId].matriculas += 1;
        metricasPorConsultor[consultorId].porPipeline[pipelineId].diasTrabalhados.add(diaVenda);

        if (diaVenda === hoje) {
          metricasPorConsultor[consultorId].porPipeline[pipelineId].ganhosHoje += 1;
        }
      });

      const resultados: ConsultorMetrica[] = [];

      Object.values(metricasPorConsultor).forEach(consultor => {
        Object.entries(consultor.porPipeline).forEach(([pipelineId, dados]: [string, any]) => {
          const metaPipeline = metasPorPipeline[pipelineId];
          const metaMensal = metaPipeline?.meta_mensal || 80;

          const ritmoEsperadoCalculado = Math.round(
            (metaMensal / diasUteisDoMes) * diasEfetivamenteTrabalhados
          );

          const diasTrabalhados = dados.diasTrabalhados.size;
          const mediaDia = diasTrabalhados > 0 ? (dados.matriculas / diasTrabalhados) : 0;
          const projecaoMes = Math.round(mediaDia * diasUteisDoMes);
          const saveGap = dados.matriculas - ritmoEsperadoCalculado;

          resultados.push({
            nome: consultor.nome,
            pipelineId,
            pipelineNome: dados.nome,
            diasTrabalhados,
            ganhosHoje: dados.ganhosHoje,
            matriculas: dados.matriculas,
            mediaDia,
            projecaoMes,
            saveGap,
            meta: metaMensal,
            ritmoEsperado: ritmoEsperadoCalculado,
            diasUteisDoMes,
            diasEfetivamenteTrabalhados
          });
        });
      });

      resultados.sort((a, b) => b.matriculas - a.matriculas);

      setConsultores(resultados);

      if (!autoRefresh) {
        showMessage('success', `✅ ${resultados.length} consultores analisados!`);
      }

    } catch (error: any) {
      console.error('Erro ao buscar métricas:', error);
      showMessage('error', `Erro ao buscar dados: ${error.message}`);
    } finally {
      setLoading(false);
      setProgresso({ atual: 0, total: 0 });
    }
  };

  const consultoresFiltrados = pipelineFilter === 'TODOS'
    ? consultores
    : consultores.filter(c => c.pipelineId === pipelineFilter);

  const obterDadosMes = (mes: string) => {
    const dadosHistoricos = historico.filter(h => h.mes_ano === mes && h.status === 'fechado');

    if (dadosHistoricos.length === 0) return null;

    const total = {
      meta_mensal: dadosHistoricos.reduce((sum, h) => sum + h.meta_mensal, 0),
      resultado_realizado: dadosHistoricos.reduce((sum, h) => sum + h.resultado_realizado_final, 0),
      ritmo_esperado: dadosHistoricos.reduce((sum, h) => sum + h.ritmo_esperado_final, 0),
      total_dias_uteis: dadosHistoricos[0].total_dias_uteis,
      total_dias_trabalhados: dadosHistoricos[0].total_dias_trabalhados,
      pipelines: dadosHistoricos
    };

    return total;
  };

  const dadosComparacao = showComparativo && mesComparacao ? {
    mesAtual: {
      mesAno,
      meta: consultoresFiltrados.reduce((sum, c) => sum + c.meta, 0),
      realizado: consultoresFiltrados.reduce((sum, c) => sum + c.matriculas, 0),
      ritmoEsperado: consultoresFiltrados.reduce((sum, c) => sum + c.ritmoEsperado, 0),
      diasUteis: consultoresFiltrados[0]?.diasUteisDoMes || 0,
      diasTrabalhados: consultoresFiltrados[0]?.diasEfetivamenteTrabalhados || 0
    },
    mesComparacao: obterDadosMes(mesComparacao)
  } : null;

  const mesesDisponiveis = [...new Set(historico.map(h => h.mes_ano))].sort().reverse();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold uppercase tracking-tight ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Painel de Metas e Performance
          </h1>
          <p className={`mt-1 text-sm font-medium ${
            theme === 'dark' ? 'text-cyan-100' : 'text-gray-600'
          }`}>
            Análise de matrículas e performance por consultor
          </p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg border ${
          message.type === 'success'
            ? theme === 'dark'
              ? 'bg-green-500/10 border-green-500/30 text-green-400'
              : 'bg-green-50 border-green-200 text-green-700'
            : message.type === 'error'
            ? theme === 'dark'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-red-50 border-red-200 text-red-700'
            : theme === 'dark'
            ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
            : 'bg-blue-50 border-blue-200 text-blue-700'
        }`}>
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      <div className={`rounded-lg border ${
        theme === 'dark'
          ? 'bg-gray-800 border-cyan-500/20'
          : 'bg-white border-gray-300'
      }`}>
        <div className="border-b border-cyan-500/20">
          <div className="flex gap-4 px-4 overflow-x-auto">
            {['performance', 'historico', 'comparativo', 'configuracao'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`py-3 px-4 font-medium transition-all whitespace-nowrap ${
                  activeTab === tab
                    ? theme === 'dark'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-blue-600 border-b-2 border-blue-600'
                    : theme === 'dark'
                    ? 'text-gray-400 hover:text-gray-300'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'performance' && 'Performance'}
                {tab === 'historico' && 'Histórico'}
                {tab === 'comparativo' && 'Comparativo'}
                {tab === 'configuracao' && 'Configuração'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'performance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={`text-xs mb-2 block font-medium ${
                    theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                  }`}>
                    Período
                  </label>
                  <input
                    type="month"
                    value={mesAno}
                    onChange={(e) => setMesAno(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-white border-cyan-500/30'
                        : 'bg-white text-gray-900 border-gray-300'
                    }`}
                  />
                </div>

                <div>
                  <label className={`text-xs mb-2 block font-medium ${
                    theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                  }`}>
                    Filtrar Pipeline
                  </label>
                  <select
                    value={pipelineFilter}
                    onChange={(e) => setPipelineFilter(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-white border-cyan-500/30'
                        : 'bg-white text-gray-900 border-gray-300'
                    }`}
                  >
                    <option value="TODOS">Todos os Pipelines</option>
                    {Object.entries(pipelines).map(([id, nome]) => (
                      <option key={id} value={id}>{nome}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end gap-2">
                  <button
                    onClick={buscarMetricas}
                    disabled={loading}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                      loading
                        ? theme === 'dark'
                          ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : theme === 'dark'
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500'
                        : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700'
                    }`}
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Carregando...
                      </>
                    ) : (
                      <>
                        <Target className="w-4 h-4" />
                        Buscar Dados
                      </>
                    )}
                  </button>
                  {consultores.length > 0 && (
                    <button
                      onClick={() => setAutoRefresh(!autoRefresh)}
                      className={`px-4 py-2.5 rounded-lg transition-all ${
                        autoRefresh
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : theme === 'dark'
                          ? 'border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10'
                          : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                </div>
              </div>

              {loading && progresso.total > 0 && (
                <div className={`flex items-center gap-3 px-4 py-2 rounded-lg border ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-cyan-500/30'
                    : 'bg-gray-50 border-gray-300'
                }`}>
                  <div className={`text-xs font-mono ${
                    theme === 'dark' ? 'text-cyan-300' : 'text-blue-600'
                  }`}>
                    {progresso.atual.toLocaleString()} / {progresso.total.toLocaleString()}
                  </div>
                  <div className={`flex-1 h-2 rounded-full overflow-hidden ${
                    theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                  }`}>
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all"
                      style={{ width: `${(progresso.atual / progresso.total) * 100}%` }}
                    />
                  </div>
                  <div className={`text-xs font-bold ${
                    theme === 'dark' ? 'text-cyan-300' : 'text-blue-600'
                  }`}>
                    {Math.round((progresso.atual / progresso.total) * 100)}%
                  </div>
                </div>
              )}

              {consultores.length > 0 && (
                <div className="flex justify-end">
                  <button
                    onClick={fecharMes}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white"
                  >
                    <Lock className="w-4 h-4" />
                    Fechar Mês {format(new Date(mesAno), 'MM/yyyy')}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'historico' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <History className={`w-5 h-5 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
                <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Histórico de Fechamentos
                </h2>
              </div>

              {historico.length === 0 ? (
                <div className="text-center py-12">
                  <History className={`w-16 h-16 mx-auto mb-4 ${
                    theme === 'dark' ? 'text-cyan-500/50' : 'text-blue-400'
                  }`} />
                  <p className={`text-lg mb-2 ${theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'}`}>
                    Nenhum fechamento realizado ainda
                  </p>
                  <p className={`text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    Feche o primeiro mês para visualizar o histórico
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {mesesDisponiveis.map(mes => {
                    const dados = obterDadosMes(mes);
                    if (!dados) return null;

                    const atingiuMeta = dados.resultado_realizado >= dados.meta_mensal;
                    const percentual = ((dados.resultado_realizado / dados.meta_mensal) * 100).toFixed(1);

                    return (
                      <div key={mes} className={`rounded-lg border p-4 ${
                        theme === 'dark'
                          ? 'bg-gray-700/50 border-cyan-500/20'
                          : 'bg-gray-50 border-gray-300'
                      }`}>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                              <Calendar className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <h3 className={`text-xl font-bold capitalize ${
                                theme === 'dark' ? 'text-white' : 'text-gray-900'
                              }`}>
                                {format(new Date(mes + '-01'), 'MMMM yyyy', { locale: ptBR })}
                              </h3>
                              <p className={`text-xs ${
                                theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                              }`}>
                                Fechado em {format(new Date(dados.pipelines[0].data_fechamento), 'dd/MM/yyyy HH:mm')}
                              </p>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                            atingiuMeta
                              ? 'bg-green-500/20 text-green-300 border-green-500/30'
                              : 'bg-red-500/20 text-red-300 border-red-500/30'
                          }`}>
                            {atingiuMeta ? '✓ Meta atingida' : '✗ Meta não atingida'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          <div className={`p-3 rounded-lg ${
                            theme === 'dark' ? 'bg-gray-800/50' : 'bg-white'
                          }`}>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                            }`}>Meta</p>
                            <p className={`text-xl font-bold ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>{dados.meta_mensal}</p>
                          </div>
                          <div className={`p-3 rounded-lg ${
                            theme === 'dark' ? 'bg-gray-800/50' : 'bg-white'
                          }`}>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                            }`}>Realizado</p>
                            <p className={`text-xl font-bold ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>{dados.resultado_realizado}</p>
                          </div>
                          <div className={`p-3 rounded-lg ${
                            theme === 'dark' ? 'bg-gray-800/50' : 'bg-white'
                          }`}>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                            }`}>Ritmo Esperado</p>
                            <p className={`text-xl font-bold ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>{dados.ritmo_esperado}</p>
                          </div>
                          <div className={`p-3 rounded-lg ${
                            theme === 'dark' ? 'bg-gray-800/50' : 'bg-white'
                          }`}>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                            }`}>Dias Úteis</p>
                            <p className={`text-xl font-bold ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>{dados.total_dias_uteis}</p>
                          </div>
                          <div className={`p-3 rounded-lg ${
                            theme === 'dark' ? 'bg-gray-800/50' : 'bg-white'
                          }`}>
                            <p className={`text-xs mb-1 ${
                              theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                            }`}>% Meta</p>
                            <p className={`text-xl font-bold ${
                              atingiuMeta ? 'text-green-400' : 'text-red-400'
                            }`}>{percentual}%</p>
                          </div>
                        </div>

                        <div className="mt-3 space-y-2">
                          {dados.pipelines.map((pipeline: Historico) => (
                            <div key={pipeline.id} className={`flex items-center justify-between p-2 rounded border ${
                              theme === 'dark'
                                ? 'bg-gray-800/30 border-cyan-500/10'
                                : 'bg-gray-50 border-gray-200'
                            }`}>
                              <span className={`text-sm ${
                                theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                              }`}>{pipeline.pipeline_nome}</span>
                              <span className={`text-sm font-semibold ${
                                theme === 'dark' ? 'text-white' : 'text-gray-900'
                              }`}>
                                {pipeline.resultado_realizado_final} / {pipeline.meta_mensal}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'comparativo' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <BarChart className={`w-5 h-5 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
                <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Comparativo entre Meses
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className={`text-xs mb-2 block font-medium ${
                    theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                  }`}>
                    Mês para Comparar
                  </label>
                  <select
                    value={mesComparacao}
                    onChange={(e) => setMesComparacao(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-white border-cyan-500/30'
                        : 'bg-white text-gray-900 border-gray-300'
                    }`}
                  >
                    <option value="">Selecione um mês fechado</option>
                    {mesesDisponiveis.map(mes => (
                      <option key={mes} value={mes} className="capitalize">
                        {format(new Date(mes + '-01'), 'MMMM yyyy', { locale: ptBR })}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => setShowComparativo(true)}
                    disabled={!mesComparacao || consultores.length === 0}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <BarChart className="w-4 h-4" />
                    Comparar
                  </button>
                </div>
              </div>

              {dadosComparacao && dadosComparacao.mesComparacao ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`rounded-lg border p-4 ${
                      theme === 'dark'
                        ? 'bg-gradient-to-br from-cyan-900/30 to-blue-900/30 border-cyan-500/30'
                        : 'bg-gradient-to-br from-cyan-50 to-blue-50 border-cyan-200'
                    }`}>
                      <h3 className={`text-lg font-bold mb-3 capitalize ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-cyan-900'
                      }`}>
                        {format(new Date(dadosComparacao.mesAtual.mesAno + '-01'), 'MMMM yyyy', { locale: ptBR })}
                        <span className={`ml-2 text-xs px-2 py-1 rounded border ${
                          theme === 'dark'
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                            : 'bg-cyan-100 text-cyan-700 border-cyan-300'
                        }`}>Atual</span>
                      </h3>
                      <div className="space-y-3">
                        {[
                          { label: 'Meta', value: dadosComparacao.mesAtual.meta },
                          { label: 'Realizado', value: dadosComparacao.mesAtual.realizado },
                          { label: 'Ritmo Esperado', value: dadosComparacao.mesAtual.ritmoEsperado },
                          { label: '% Meta', value: `${((dadosComparacao.mesAtual.realizado / dadosComparacao.mesAtual.meta) * 100).toFixed(1)}%` }
                        ].map(({ label, value }) => (
                          <div key={label} className="flex justify-between items-center">
                            <span className={theme === 'dark' ? 'text-cyan-300/70' : 'text-cyan-700'}>
                              {label}:
                            </span>
                            <span className={`text-xl font-bold ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`rounded-lg border p-4 ${
                      theme === 'dark'
                        ? 'bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-purple-500/30'
                        : 'bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200'
                    }`}>
                      <h3 className={`text-lg font-bold mb-3 capitalize ${
                        theme === 'dark' ? 'text-purple-100' : 'text-purple-900'
                      }`}>
                        {format(new Date(mesComparacao + '-01'), 'MMMM yyyy', { locale: ptBR })}
                        <span className={`ml-2 text-xs px-2 py-1 rounded border ${
                          theme === 'dark'
                            ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                            : 'bg-purple-100 text-purple-700 border-purple-300'
                        }`}>Fechado</span>
                      </h3>
                      <div className="space-y-3">
                        {[
                          { label: 'Meta', value: dadosComparacao.mesComparacao.meta_mensal },
                          { label: 'Realizado', value: dadosComparacao.mesComparacao.resultado_realizado },
                          { label: 'Ritmo Esperado', value: dadosComparacao.mesComparacao.ritmo_esperado },
                          { label: '% Meta', value: `${((dadosComparacao.mesComparacao.resultado_realizado / dadosComparacao.mesComparacao.meta_mensal) * 100).toFixed(1)}%` }
                        ].map(({ label, value }) => (
                          <div key={label} className="flex justify-between items-center">
                            <span className={theme === 'dark' ? 'text-purple-300/70' : 'text-purple-700'}>
                              {label}:
                            </span>
                            <span className={`text-xl font-bold ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className={`rounded-lg border p-4 ${
                    theme === 'dark'
                      ? 'bg-gray-700/50 border-cyan-500/20'
                      : 'bg-gray-50 border-gray-300'
                  }`}>
                    <h3 className={`text-lg font-bold mb-3 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      Análise Comparativa
                    </h3>
                    <div className="space-y-2">
                      {[
                        { label: 'Meta', atual: dadosComparacao.mesAtual.meta, anterior: dadosComparacao.mesComparacao.meta_mensal },
                        { label: 'Realizado', atual: dadosComparacao.mesAtual.realizado, anterior: dadosComparacao.mesComparacao.resultado_realizado },
                        { label: 'Ritmo Esperado', atual: dadosComparacao.mesAtual.ritmoEsperado, anterior: dadosComparacao.mesComparacao.ritmo_esperado }
                      ].map(({ label, atual, anterior }) => {
                        const diferenca = atual - anterior;
                        const percentual = anterior > 0 ? ((diferenca / anterior) * 100).toFixed(1) : 0;
                        const positivo = diferenca > 0;

                        return (
                          <div key={label} className={`flex items-center justify-between p-3 rounded-lg ${
                            theme === 'dark' ? 'bg-gray-800/50' : 'bg-white'
                          }`}>
                            <span className={`font-medium ${
                              theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                            }`}>{label}:</span>
                            <div className="flex items-center gap-3">
                              <span className={`font-bold ${
                                positivo ? 'text-green-400' : diferenca < 0 ? 'text-red-400' : 'text-gray-400'
                              }`}>
                                {positivo ? '+' : ''}{diferenca}
                              </span>
                              <span className={`text-xs px-2 py-1 rounded border ${
                                positivo
                                  ? 'bg-green-500/20 text-green-300 border-green-500/30'
                                  : diferenca < 0
                                  ? 'bg-red-500/20 text-red-300 border-red-500/30'
                                  : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
                              }`}>
                                {positivo ? '+' : ''}{percentual}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <BarChart className={`w-16 h-16 mx-auto mb-4 ${
                    theme === 'dark' ? 'text-cyan-500/50' : 'text-blue-400'
                  }`} />
                  <p className={`text-lg ${theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'}`}>
                    Selecione um mês e clique em "Comparar"
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'configuracao' && (
            <div className="space-y-4">
              <div className="border-b border-cyan-500/20">
                <div className="flex gap-4">
                  {['metas', 'feriados', 'plantoes'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setConfigTab(tab as any)}
                      className={`py-2 px-4 font-medium transition-all ${
                        configTab === tab
                          ? theme === 'dark'
                            ? 'text-cyan-400 border-b-2 border-cyan-400'
                            : 'text-blue-600 border-b-2 border-blue-600'
                          : theme === 'dark'
                          ? 'text-gray-400 hover:text-gray-300'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab === 'metas' && 'Metas por Pipeline'}
                      {tab === 'feriados' && 'Feriados'}
                      {tab === 'plantoes' && 'Plantões'}
                    </button>
                  ))}
                </div>
              </div>

              {configTab === 'metas' && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-blue-900/30 border-blue-500/30'
                      : 'bg-blue-50 border-blue-200'
                  }`}>
                    <p className={`text-sm mb-2 ${
                      theme === 'dark' ? 'text-blue-200' : 'text-blue-900'
                    }`}>
                      ℹ️ <strong>Ritmo Esperado:</strong> Calculado automaticamente com base nos dias úteis do mês (seg-sex, excluindo feriados, incluindo sábados com plantão).
                    </p>
                    <p className={`text-xs ${
                      theme === 'dark' ? 'text-blue-300/70' : 'text-blue-700'
                    }`}>
                      Fórmula: (Meta Mensal ÷ Total de Dias Úteis) × Dias Trabalhados
                    </p>
                  </div>

                  <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700/50 border-cyan-500/30'
                      : 'bg-gray-50 border-gray-300'
                  }`}>
                    <div>
                      <label className={`text-xs mb-2 block font-medium ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                      }`}>
                        Pipeline ID
                      </label>
                      <input
                        placeholder="Ex: 16"
                        value={novaMeta.pipeline_nome}
                        onChange={(e) => setNovaMeta({...novaMeta, pipeline_nome: e.target.value})}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white border-cyan-500/30'
                            : 'bg-white text-gray-900 border-gray-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`text-xs mb-2 block font-medium ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                      }`}>
                        Meta Mensal
                      </label>
                      <input
                        type="number"
                        placeholder="80"
                        value={novaMeta.meta_mensal}
                        onChange={(e) => setNovaMeta({...novaMeta, meta_mensal: Number(e.target.value)})}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white border-cyan-500/30'
                            : 'bg-white text-gray-900 border-gray-300'
                        }`}
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={criarMeta}
                        disabled={!novaMeta.pipeline_nome || !novaMeta.meta_mensal}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-4 h-4" />
                        Adicionar
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {metas.length === 0 ? (
                      <p className={`text-center py-8 ${
                        theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-500'
                      }`}>
                        Nenhuma meta configurada
                      </p>
                    ) : (
                      metas.map(meta => (
                        <div key={meta.id} className={`flex items-center justify-between p-3 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-700/50 border-cyan-500/20'
                            : 'bg-gray-50 border-gray-300'
                        }`}>
                          <div className="flex-1">
                            <p className={`font-medium ${
                              theme === 'dark' ? 'text-white' : 'text-gray-900'
                            }`}>
                              {meta.pipeline_nome}
                            </p>
                            <p className={`text-xs ${
                              theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                            }`}>
                              ID: {meta.pipeline_id} | Meta Mensal: {meta.meta_mensal}
                            </p>
                            <p className="text-xs text-green-400">
                              ✓ Ritmo Esperado calculado automaticamente
                            </p>
                          </div>
                          <button
                            onClick={() => deletarMeta(meta.id)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2 rounded transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {configTab === 'feriados' && (
                <div className="space-y-4">
                  <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700/50 border-cyan-500/30'
                      : 'bg-gray-50 border-gray-300'
                  }`}>
                    <div>
                      <label className={`text-xs mb-2 block font-medium ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                      }`}>
                        Data
                      </label>
                      <input
                        type="date"
                        value={newHoliday.date}
                        onChange={(e) => setNewHoliday({...newHoliday, date: e.target.value})}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white border-cyan-500/30'
                            : 'bg-white text-gray-900 border-gray-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`text-xs mb-2 block font-medium ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                      }`}>
                        Nome do Feriado
                      </label>
                      <input
                        placeholder="Ex: Natal"
                        value={newHoliday.name}
                        onChange={(e) => setNewHoliday({...newHoliday, name: e.target.value})}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white border-cyan-500/30'
                            : 'bg-white text-gray-900 border-gray-300'
                        }`}
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={criarFeriado}
                        disabled={!newHoliday.date || !newHoliday.name}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-4 h-4" />
                        Adicionar
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {feriados.length === 0 ? (
                      <p className={`text-center py-8 ${
                        theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-500'
                      }`}>
                        Nenhum feriado cadastrado
                      </p>
                    ) : (
                      feriados
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                        .map(feriado => (
                          <div key={feriado.id} className={`flex items-center justify-between p-3 rounded-lg border ${
                            theme === 'dark'
                              ? 'bg-gray-700/50 border-cyan-500/20'
                              : 'bg-gray-50 border-gray-300'
                          }`}>
                            <div className="flex-1">
                              <p className={`font-medium ${
                                theme === 'dark' ? 'text-white' : 'text-gray-900'
                              }`}>
                                {feriado.name}
                              </p>
                              <p className={`text-xs ${
                                theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                              }`}>
                                {new Date(feriado.date + 'T00:00:00').toLocaleDateString('pt-BR', {
                                  weekday: 'long',
                                  day: '2-digit',
                                  month: 'long',
                                  year: 'numeric'
                                })}
                              </p>
                            </div>
                            <button
                              onClick={() => deletarFeriado(feriado.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2 rounded transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              )}

              {configTab === 'plantoes' && (
                <div className="space-y-4">
                  <div className={`p-3 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-blue-900/30 border-blue-500/30'
                      : 'bg-blue-50 border-blue-200'
                  }`}>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-blue-200' : 'text-blue-900'
                    }`}>
                      ℹ️ Cadastre os sábados com plantão para que sejam contabilizados como dias úteis no cálculo do Ritmo Esperado.
                    </p>
                  </div>

                  <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-700/50 border-cyan-500/30'
                      : 'bg-gray-50 border-gray-300'
                  }`}>
                    <div>
                      <label className={`text-xs mb-2 block font-medium ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                      }`}>
                        Data (Sábado)
                      </label>
                      <input
                        type="date"
                        value={newPlantao.date}
                        onChange={(e) => setNewPlantao({...newPlantao, date: e.target.value})}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white border-cyan-500/30'
                            : 'bg-white text-gray-900 border-gray-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`text-xs mb-2 block font-medium ${
                        theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                      }`}>
                        Descrição (opcional)
                      </label>
                      <input
                        placeholder="Ex: Plantão de vendas"
                        value={newPlantao.description}
                        onChange={(e) => setNewPlantao({...newPlantao, description: e.target.value})}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white border-cyan-500/30'
                            : 'bg-white text-gray-900 border-gray-300'
                        }`}
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={criarPlantao}
                        disabled={!newPlantao.date}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-4 h-4" />
                        Adicionar
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {plantoes.length === 0 ? (
                      <p className={`text-center py-8 ${
                        theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-500'
                      }`}>
                        Nenhum plantão cadastrado
                      </p>
                    ) : (
                      plantoes
                        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                        .map(plantao => {
                          const date = new Date(plantao.date + 'T00:00:00');
                          const diaSemana = date.getDay();
                          const isSabado = diaSemana === 6;

                          return (
                            <div key={plantao.id} className={`flex items-center justify-between p-3 rounded-lg border ${
                              isSabado
                                ? theme === 'dark'
                                  ? 'bg-green-900/20 border-green-500/30'
                                  : 'bg-green-50 border-green-300'
                                : theme === 'dark'
                                ? 'bg-red-900/20 border-red-500/30'
                                : 'bg-red-50 border-red-300'
                            }`}>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className={`font-medium ${
                                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                                  }`}>
                                    {date.toLocaleDateString('pt-BR', {
                                      weekday: 'long',
                                      day: '2-digit',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </p>
                                  {!isSabado && (
                                    <span className="px-2 py-0.5 text-xs rounded border bg-red-500/20 text-red-300 border-red-500/40">
                                      ⚠️ Não é sábado
                                    </span>
                                  )}
                                </div>
                                {plantao.description && (
                                  <p className={`text-xs mt-1 ${
                                    theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
                                  }`}>{plantao.description}</p>
                                )}
                              </div>
                              <button
                                onClick={() => deletarPlantao(plantao.id)}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2 rounded transition-all"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {consultores.length > 0 && activeTab === 'performance' && (
        <div className={`rounded-lg border ${
          theme === 'dark'
            ? 'bg-gray-800 border-cyan-500/20'
            : 'bg-white border-gray-300'
        }`}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className={`w-5 h-5 ${
                  theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                }`} />
                <h2 className={`text-lg font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Performance por Consultor
                </h2>
              </div>
              {autoRefresh && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-xs font-medium">Atualização em Tempo Real</span>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={`border-b ${
                    theme === 'dark' ? 'border-cyan-500/30' : 'border-gray-300'
                  }`}>
                    <th className={`text-left py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Consultor</th>
                    <th className={`text-left py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Pipeline</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Dia</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Matrículas</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Média/Dia</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Meta</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Ritmo Esperado</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Save/Gap</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Projeção Mês</th>
                    <th className={`text-center py-3 px-4 font-bold text-sm ${
                      theme === 'dark' ? 'text-cyan-100' : 'text-gray-700'
                    }`}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {consultoresFiltrados.map((consultor, index) => {
                    const atingiuMeta = consultor.projecaoMes >= consultor.meta;
                    const emRisco = consultor.saveGap < 0;

                    let corQuadrante = '';
                    if (consultor.matriculas >= 50) {
                      corQuadrante = theme === 'dark' ? 'bg-green-600/30' : 'bg-green-50';
                    } else if (consultor.matriculas >= 30) {
                      corQuadrante = theme === 'dark' ? 'bg-yellow-600/30' : 'bg-yellow-50';
                    } else {
                      corQuadrante = theme === 'dark' ? 'bg-red-600/30' : 'bg-red-50';
                    }

                    return (
                      <tr key={index} className={`border-b ${
                        theme === 'dark' ? 'border-cyan-500/20' : 'border-gray-200'
                      } ${corQuadrante}`}>
                        <td className={`py-3 px-4 font-medium ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.nome}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-block px-2 py-1 text-xs rounded border ${
                            theme === 'dark'
                              ? 'border-cyan-500/30 text-cyan-100'
                              : 'border-blue-300 text-blue-700'
                          }`}>
                            {consultor.pipelineNome}
                          </span>
                        </td>
                        <td className={`text-center py-3 px-4 font-bold text-lg ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.ganhosHoje}</td>
                        <td className={`text-center py-3 px-4 font-bold text-lg ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.matriculas}</td>
                        <td className={`text-center py-3 px-4 font-semibold ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.mediaDia.toFixed(2)}</td>
                        <td className={`text-center py-3 px-4 ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.meta}</td>
                        <td className={`text-center py-3 px-4 ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.ritmoEsperado}</td>
                        <td className={`text-center py-3 px-4 font-bold ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {consultor.saveGap > 0 ? '+' : ''}{consultor.saveGap.toFixed(1)}
                        </td>
                        <td className={`text-center py-3 px-4 font-bold ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>{consultor.projecaoMes}</td>
                        <td className="text-center py-3 px-4">
                          {atingiuMeta ? (
                            <CheckCircle2 className="w-5 h-5 text-green-400 mx-auto" />
                          ) : emRisco ? (
                            <AlertTriangle className="w-5 h-5 text-red-400 mx-auto" />
                          ) : (
                            <TrendingDown className="w-5 h-5 text-yellow-400 mx-auto" />
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {consultoresFiltrados.length > 0 && (
                    <tr className={`font-bold border-t-2 ${
                      theme === 'dark'
                        ? 'bg-blue-900/50 border-cyan-500'
                        : 'bg-blue-50 border-blue-500'
                    }`}>
                      <td className={`py-3 px-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>TOTAL</td>
                      <td className="text-center py-3 px-4">-</td>
                      <td className={`text-center py-3 px-4 text-lg ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {consultoresFiltrados.reduce((sum, c) => sum + c.ganhosHoje, 0)}
                      </td>
                      <td className={`text-center py-3 px-4 text-lg ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {consultoresFiltrados.reduce((sum, c) => sum + c.matriculas, 0)}
                      </td>
                      <td className={`text-center py-3 px-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {(consultoresFiltrados.reduce((sum, c) => sum + c.matriculas, 0) /
                          consultoresFiltrados.reduce((sum, c) => sum + c.diasTrabalhados, 0)).toFixed(2)}
                      </td>
                      <td className={`text-center py-3 px-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {consultoresFiltrados.reduce((sum, c) => sum + c.meta, 0)}
                      </td>
                      <td className={`text-center py-3 px-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {consultoresFiltrados.reduce((sum, c) => sum + c.ritmoEsperado, 0)}
                      </td>
                      <td className={`text-center py-3 px-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {consultoresFiltrados.reduce((sum, c) => sum + c.saveGap, 0).toFixed(1)}
                      </td>
                      <td className={`text-center py-3 px-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {consultoresFiltrados.reduce((sum, c) => sum + c.projecaoMes, 0)}
                      </td>
                      <td className="text-center py-3 px-4">-</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {consultores.length === 0 && activeTab === 'performance' && !loading && (
        <div className={`rounded-lg border p-12 text-center ${
          theme === 'dark'
            ? 'bg-gray-800 border-cyan-500/20'
            : 'bg-white border-gray-300'
        }`}>
          <Target className={`w-16 h-16 mx-auto mb-4 ${
            theme === 'dark' ? 'text-cyan-500/50' : 'text-blue-400'
          }`} />
          <p className={`text-lg mb-2 ${
            theme === 'dark' ? 'text-cyan-300/70' : 'text-gray-600'
          }`}>
            Selecione o período e clique em "Buscar Dados"
          </p>
          <p className={`text-sm ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
          }`}>
            Os dados serão carregados diretamente do Bitrix24
          </p>
        </div>
      )}
    </div>
  );
}
