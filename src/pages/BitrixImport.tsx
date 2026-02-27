import { useState } from 'react';
import { RefreshCw, Trash2, CheckCircle2, Download, ArrowLeft, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import ImportSettings from '../components/bitrix/ImportSettings';
import ImportResults from '../components/bitrix/ImportResults';

const BITRIX_WEBHOOK = 'https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s/';
const BITRIX_DEAL_BASE_URL = 'https://hagperformance.bitrix24.com.br/crm/deal/details/';
const CATEGORY_ID = 16;

const CAMPO_CURSO = 'UF_CRM_68758C547A09F';
const CAMPO_BOLETO = 'UF_CRM_6837261081BF4';
const CAMPO_CANDIDATO = 'UF_CRM_1749572908';
const CAMPO_OMNICHAT = 'UF_CRM_1750085308772';

interface LogEntry {
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
}

export default function BitrixImport() {
  const [loading, setLoading] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, { message, type, timestamp: new Date() }]);
  };

  const mapCourses = async () => {
    try {
      const response = await fetch(`${BITRIX_WEBHOOK}crm.deal.fields`);
      const data = await response.json();
      const courseField = data.result?.[CAMPO_CURSO];
      const items = courseField?.items || [];
      const map: Record<string, string> = {};
      items.forEach((item: any) => {
        map[item.ID] = item.VALUE;
      });
      return map;
    } catch (error) {
      addLog('⚠️ Erro ao mapear cursos, usando valores diretos', 'warning');
      return {};
    }
  };

  const getUserName = async (userId: string) => {
    try {
      const response = await fetch(`${BITRIX_WEBHOOK}user.get?ID=${userId}`);
      const data = await response.json();
      if (data.result && data.result[0]) {
        const user = data.result[0];
        return `${user.NAME || ''} ${user.LAST_NAME || ''}`.trim();
      }
      return 'Não informado';
    } catch (error) {
      return 'Não informado';
    }
  };

  const fetchBitrixDeals = async (startDate: string, endDate: string) => {
    addLog('🔄 Conectando ao Bitrix24...', 'info');

    try {
      addLog(`📋 Pipeline: Unicesumar Graduação (ID: ${CATEGORY_ID})`, 'info');
      addLog('🔍 Buscando TODOS os negócios ganhos (STAGE_SEMANTIC_ID: S)...', 'info');

      const dataInicio = `${startDate}T00:00:00-03:00`;
      const dataFim = `${endDate}T23:59:59-03:00`;

      addLog(`📅 Intervalo: ${dataInicio} até ${dataFim}`, 'info');

      const filter = {
        'CATEGORY_ID': CATEGORY_ID,
        'STAGE_SEMANTIC_ID': 'S',
        '>=CLOSEDATE': dataInicio,
        '<=CLOSEDATE': dataFim
      };

      const dealsUrl = `${BITRIX_WEBHOOK}crm.deal.list`;
      let allDeals: any[] = [];
      let start = 0;
      let hasMore = true;

      while (hasMore) {
        const response = await fetch(dealsUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filter: filter,
            select: [
              'ID',
              'TITLE',
              'ASSIGNED_BY_ID',
              'CLOSEDATE',
              'DATE_MODIFY',
              'MOVED_TIME',
              CAMPO_CURSO,
              CAMPO_BOLETO,
              CAMPO_CANDIDATO,
              CAMPO_OMNICHAT
            ],
            order: { 'CLOSEDATE': 'DESC' },
            start: start
          })
        });

        const data = await response.json();

        if (!data.result || data.result.length === 0) {
          hasMore = false;
        } else {
          allDeals = allDeals.concat(data.result);
          start += 50;

          if (data.total && allDeals.length >= data.total) {
            hasMore = false;
          } else if (data.result.length < 50) {
            hasMore = false;
          }

          addLog(`📥 Buscados ${allDeals.length} negócio(s)...`, 'info');
        }
      }

      if (allDeals.length === 0) {
        addLog('ℹ️ Nenhum negócio encontrado no período selecionado', 'info');
        return [];
      }

      const uniqueDeals: any[] = [];
      const seenIds = new Set<string>();

      for (const deal of allDeals) {
        if (!seenIds.has(deal.ID)) {
          seenIds.add(deal.ID);
          uniqueDeals.push(deal);
        }
      }

      if (uniqueDeals.length !== allDeals.length) {
        addLog(`⚠️ Removidas ${allDeals.length - uniqueDeals.length} duplicata(s) da API`, 'warning');
      }

      addLog(`✅ Total: ${uniqueDeals.length} negócio(s) encontrado(s)`, 'success');
      return uniqueDeals;

    } catch (error: any) {
      addLog(`❌ Erro ao buscar negócios: ${error.message}`, 'error');
      throw error;
    }
  };

  const processAndImportDeals = async (deals: any[], coursesMap: Record<string, string>) => {
    let imported = 0;
    let skipped = 0;
    let errors = 0;

    addLog(`📦 Processando ${deals.length} negócio(s)...`, 'info');

    const { data: existingRecords } = await supabase
      .from('audits')
      .select('bitrix_deal_id')
      .not('bitrix_deal_id', 'is', null);

    const existingBitrixIds = new Set(
      (existingRecords || []).map((r: any) => r.bitrix_deal_id)
    );

    for (const deal of deals) {
      try {
        const dealId = deal.ID;

        if (existingBitrixIds.has(dealId)) {
          addLog(`⏭️ Negócio #${dealId} já existe, pulando...`, 'info');
          skipped++;
          continue;
        }

        const responsibleName = await getUserName(deal.ASSIGNED_BY_ID);

        const cursoId = deal[CAMPO_CURSO];
        const cursoNome = coursesMap[cursoId] || cursoId || 'Curso não informado';

        const auditData = {
          bitrix_deal_id: dealId,
          bitrix_deal_link: `${BITRIX_DEAL_BASE_URL}${dealId}/`,
          nome_negocio: deal.TITLE || 'Não informado',
          consultor: responsibleName,
          data_mudanca_etapa: deal.MOVED_TIME || deal.CLOSEDATE || deal.DATE_MODIFY || null,
          resultado_avaliacao: 'PENDENTE',
          data_importacao: new Date().toISOString(),
          curso: cursoNome,
          nome_candidato: deal[CAMPO_CANDIDATO] || 'Candidato não informado',
          link_conversa: deal[CAMPO_OMNICHAT] || '',
          consultant_name: responsibleName,
          sale_date: deal.CLOSEDATE ? new Date(deal.CLOSEDATE).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          sale_value: 0,
          status: 'ok'
        };

        const { error } = await supabase
          .from('audits')
          .insert(auditData);

        if (error) throw error;

        imported++;
        addLog(`✅ Negócio #${dealId} "${deal.TITLE}" importado com sucesso`, 'success');

      } catch (error: any) {
        errors++;
        addLog(`❌ Erro ao importar negócio #${deal.ID}: ${error.message}`, 'error');
      }
    }

    return { imported, skipped, errors };
  };

  const handleClearData = async () => {
    if (!confirm('⚠️ Tem certeza que deseja EXCLUIR TODOS os registros de auditoria? Esta ação não pode ser desfeita!')) {
      return;
    }

    try {
      setLoading(true);
      addLog('🗑️ Excluindo todos os registros...', 'info');

      const { error } = await supabase
        .from('audits')
        .delete()
        .not('id', 'is', null);

      if (error) throw error;

      addLog('✅ Todos os registros foram excluídos', 'success');
      alert('Todos os registros foram excluídos com sucesso!');
    } catch (error: any) {
      addLog(`❌ Erro ao excluir dados: ${error.message}`, 'error');
      alert('Erro ao excluir dados');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (dateRange: { start: string; end: string }) => {
    setLoading(true);
    setImportResults(null);
    setLogs([]);

    const startTime = Date.now();

    try {
      addLog('🚀 Iniciando importação do Bitrix24...', 'info');
      addLog(`📅 Período: ${dateRange.start} até ${dateRange.end}`, 'info');

      addLog('📚 Mapeando cursos...', 'info');
      const coursesMap = await mapCourses();
      addLog(`✅ ${Object.keys(coursesMap).length} curso(s) mapeado(s)`, 'success');

      const deals = await fetchBitrixDeals(dateRange.start, dateRange.end);

      if (deals.length === 0) {
        alert('Nenhum negócio encontrado no período selecionado');
        setImportResults({
          total: 0,
          imported: 0,
          skipped: 0,
          errors: 0,
          duration: (Date.now() - startTime) / 1000
        });
        return;
      }

      const { imported, skipped, errors } = await processAndImportDeals(deals, coursesMap);

      const duration = (Date.now() - startTime) / 1000;

      setImportResults({
        total: deals.length,
        imported,
        skipped,
        errors,
        duration
      });

      addLog('🎉 Importação concluída!', 'success');

      if (imported > 0) {
        alert(`${imported} negócio(s) importado(s) com sucesso!`);
      }

    } catch (error: any) {
      alert('Erro ao importar negócios do Bitrix24');
      addLog(`❌ Erro fatal: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent uppercase tracking-tight">
            Importação Bitrix24
          </h1>
          <p className="text-cyan-300/70 mt-1 text-sm">
            Importe automaticamente negócios ganhos do pipeline Unicesumar Graduação
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 hover:border-red-500 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            Limpar Dados
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-800 rounded-lg text-sm">
            <CheckCircle2 className="w-4 h-4" />
            Conectado
          </div>
        </div>
      </div>

      <ImportSettings onImport={handleImport} loading={loading} />

      {importResults && <ImportResults results={importResults} />}

      {logs.length > 0 && (
        <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-cyan-300 mb-4 flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Log de Importação
          </h2>
          <div className="bg-slate-900 text-slate-100 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
            {logs.map((log, index) => (
              <div key={index} className="mb-1">
                <span className="text-slate-500">
                  [{log.timestamp.toLocaleTimeString()}]
                </span>{' '}
                <span className={
                  log.type === 'error' ? 'text-red-400' :
                  log.type === 'success' ? 'text-green-400' :
                  log.type === 'warning' ? 'text-yellow-400' :
                  'text-slate-300'
                }>
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-cyan-300 mb-4">Informações da Integração</h2>
        <div className="space-y-3 text-sm text-cyan-300/80">
          <div className="flex items-start gap-2">
            <span className="font-medium text-cyan-300 min-w-[120px]">Webhook:</span>
            <code className="text-xs bg-slate-800 text-cyan-200 px-2 py-1 rounded border border-cyan-500/30">
              {BITRIX_WEBHOOK}
            </code>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium text-cyan-300 min-w-[120px]">Pipeline:</span>
            <span className="text-cyan-100">Unicesumar Graduação (apenas negócios ganhos)</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium text-cyan-300 min-w-[120px]">Fuso Horário:</span>
            <span className="text-cyan-100">UTC-3 (Horário de Brasília)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
