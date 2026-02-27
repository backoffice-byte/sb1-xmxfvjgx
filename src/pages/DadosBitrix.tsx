import { useEffect, useState } from 'react';
import { Database, Filter, RefreshCw, Download, X, Share2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import * as XLSX from 'xlsx';
import DistributionModal from '../components/bitrix/DistributionModal';

interface DealWin {
  deal_id: string;
  title: string;
  pipeline_id: string;
  pipeline_name?: string;
  category_id: string;
  assigned_by_id: string;
  assigned_by_name: string;
  date_won: string;
  date_modify: string;
  stage_id: string;
  value: number;
  created_at: string;
}

interface FilterState {
  startDate: string;
  endDate: string;
  pipelineId: string;
  assignedById: string;
  stageId: string;
}

export default function DadosBitrix() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const [deals, setDeals] = useState<DealWin[]>([]);
  const [filteredDeals, setFilteredDeals] = useState<DealWin[]>([]);
  const [selectedDeals, setSelectedDeals] = useState<Set<string>>(new Set());
  const [pipelines, setPipelines] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [showDistributionModal, setShowDistributionModal] = useState(false);

  const defaultStartDate = '2025-05-29';
  const defaultEndDate = '2025-08-19';

  const [filters, setFilters] = useState<FilterState>({
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    pipelineId: '',
    assignedById: '',
    stageId: 'WON'
  });

  useEffect(() => {
    loadPipelines();
    loadDeals();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [deals, filters]);

  const loadPipelines = async () => {
    try {
      const { data, error } = await supabase
        .from('bitrix_pipelines')
        .select('id, name')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setPipelines(data || []);
    } catch (error) {
      console.error('Error loading pipelines:', error);
    }
  };


  const loadDeals = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('deal_wins')
        .select(`
          *,
          pipeline:bitrix_pipelines(name)
        `)
        .order('date_won', { ascending: false });

      if (error) throw error;

      const dealsWithPipeline = (data || []).map((deal: any) => ({
        ...deal,
        pipeline_name: deal.pipeline?.name || 'PIPELINE NÃO IDENTIFICADO',
        assigned_by_name: deal.assigned_by_name || 'RESPONSÁVEL NÃO ENCONTRADO'
      }));

      setDeals(dealsWithPipeline);
    } catch (error) {
      console.error('Error loading deals:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...deals];

    if (filters.startDate) {
      filtered = filtered.filter(deal => deal.date_modify >= filters.startDate);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(deal => new Date(deal.date_modify) <= endDate);
    }

    if (filters.pipelineId) {
      filtered = filtered.filter(deal => deal.pipeline_id === filters.pipelineId);
    }

    if (filters.stageId) {
      filtered = filtered.filter(deal => deal.stage_id.includes(filters.stageId));
    }

    setFilteredDeals(filtered);
  };

  const handleSelectAll = () => {
    if (selectedDeals.size === filteredDeals.length) {
      setSelectedDeals(new Set());
    } else {
      setSelectedDeals(new Set(filteredDeals.map(d => d.deal_id)));
    }
  };

  const handleSelectDeal = (dealId: string) => {
    const newSelected = new Set(selectedDeals);
    if (newSelected.has(dealId)) {
      newSelected.delete(dealId);
    } else {
      newSelected.add(dealId);
    }
    setSelectedDeals(newSelected);
  };

  const handleSyncBitrix = async () => {
    if (!confirm('Deseja sincronizar os negócios ganhos do Bitrix24?')) return;

    setSyncing(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-bitrix-all-wins`;

      const headers = {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(apiUrl, { headers });

      if (!response.ok) {
        throw new Error(`Erro ao sincronizar: ${response.status}`);
      }

      alert('Sincronização iniciada! Aguarde alguns minutos e recarregue a página.');
      setTimeout(() => loadDeals(), 5000);
    } catch (error) {
      console.error('Error syncing Bitrix:', error);
      alert('Erro ao sincronizar com Bitrix24.');
    } finally {
      setSyncing(false);
    }
  };

  const handleExport = () => {
    const dealsToExport = filteredDeals.filter(deal =>
      selectedDeals.size === 0 || selectedDeals.has(deal.deal_id)
    );

    const exportData = dealsToExport.map(deal => ({
      'Responsável': deal.assigned_by_name,
      'Pipeline': deal.pipeline_name,
      'Candidato': deal.title,
      'Etapa': deal.stage_id,
      'Data Mudança Etapa': new Date(deal.date_won).toLocaleString('pt-BR'),
      'ID Pipeline': deal.category_id,
      'ID Responsável': deal.assigned_by_id,
      'ID Negócio': deal.deal_id,
      'Status': 'GANHO'
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Negócios Ganhos');
    XLSX.writeFile(wb, `negocios_bitrix_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const clearFilters = () => {
    setFilters({
      startDate: defaultStartDate,
      endDate: defaultEndDate,
      pipelineId: '',
      assignedById: '',
      stageId: 'WON'
    });
  };

  const handleDistribuir = () => {
    console.log('handleDistribuir chamado', { selectedDealsCount: selectedDeals.size });
    if (selectedDeals.size === 0) {
      alert('Selecione pelo menos um negócio para distribuir.');
      return;
    }
    console.log('Abrindo modal de distribuição');
    setShowDistributionModal(true);
  };

  const handleDistributionComplete = () => {
    setSelectedDeals(new Set());
    loadDeals();
  };

  const getSelectedDealsData = () => {
    const selected = filteredDeals.filter(deal => selectedDeals.has(deal.deal_id));
    console.log('getSelectedDealsData:', selected);
    return selected;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Carregando...
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <DistributionModal
        isOpen={showDistributionModal}
        onClose={() => setShowDistributionModal(false)}
        selectedDeals={getSelectedDealsData()}
        onDistributionComplete={handleDistributionComplete}
      />

      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Database className={`w-8 h-8 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
          <div>
            <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Dados Bitrix24
            </h1>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Negócios ganhos importados do Bitrix24
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
            }`}
          >
            <Filter className="w-5 h-5" />
            {showFilters ? 'Ocultar' : 'Mostrar'} Filtros
          </button>

          <button
            onClick={handleDistribuir}
            disabled={selectedDeals.size === 0}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              selectedDeals.size === 0 ? 'cursor-not-allowed' : 'cursor-pointer'
            } ${
              theme === 'dark'
                ? 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-700 disabled:text-gray-500 disabled:hover:bg-gray-700'
                : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-300 disabled:text-gray-500 disabled:hover:bg-gray-300'
            }`}
            title={selectedDeals.size === 0 ? 'Selecione negócios para distribuir' : `Distribuir ${selectedDeals.size} negócio(s)`}
          >
            <Share2 className="w-5 h-5" />
            Distribuir ({selectedDeals.size})
          </button>

          {(profile?.role === 'administrador' || profile?.role === 'supervisor') && (
            <button
              onClick={handleSyncBitrix}
              disabled={syncing}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'bg-cyan-600 hover:bg-cyan-700 text-white disabled:bg-gray-600'
                  : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-400'
              }`}
            >
              <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Sincronizando...' : 'Sincronizar'}
            </button>
          )}

          <button
            onClick={handleExport}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            <Download className="w-5 h-5" />
            Exportar
          </button>
        </div>
      </div>

      {showFilters && (
        <div className={`rounded-xl p-6 ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Filtros
            </h3>
            <button
              onClick={clearFilters}
              className={`inline-flex items-center gap-1 px-3 py-1 text-sm rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'text-cyan-400 hover:bg-gray-700'
                  : 'text-blue-600 hover:bg-gray-100'
              }`}
            >
              <X className="w-4 h-4" />
              Limpar Filtros
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-1 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Grupo de fase
              </label>
              <select
                value={filters.stageId}
                onChange={(e) => setFilters({ ...filters, stageId: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'border border-gray-300'
                }`}
              >
                <option value="">Todas as etapas</option>
                <option value="WON">Etapa "Negócio ganho"</option>
              </select>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Data inicial
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'border border-gray-300'
                }`}
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Data final
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'border border-gray-300'
                }`}
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Pipeline
              </label>
              <select
                value={filters.pipelineId}
                onChange={(e) => setFilters({ ...filters, pipelineId: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'border border-gray-300'
                }`}
              >
                <option value="">Todos os pipelines</option>
                {pipelines.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

          </div>
        </div>
      )}

      <div className={`rounded-xl p-4 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
            SELECIONADO: {selectedDeals.size} / {filteredDeals.length} &nbsp;&nbsp;&nbsp;
            TOTAL: {deals.length}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                <th className={`px-4 py-3 text-left ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  <input
                    type="checkbox"
                    checked={selectedDeals.size === filteredDeals.length && filteredDeals.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded cursor-pointer"
                    title="Selecionar todos"
                  />
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Responsável
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Pipeline
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Candidato
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Etapa
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data Mudança Etapa
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  ID Pipeline
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  ID Responsável
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  ID Negócio
                </th>
                <th className={`px-4 py-3 text-left text-xs font-medium uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {filteredDeals.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center">
                    <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Nenhum negócio encontrado com os filtros aplicados
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDeals.map((deal) => (
                  <tr
                    key={deal.deal_id}
                    className={`${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedDeals.has(deal.deal_id)}
                        onChange={() => handleSelectDeal(deal.deal_id)}
                        className="w-4 h-4 rounded cursor-pointer"
                      />
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.assigned_by_name}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.pipeline_name}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.title}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.stage_id}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {new Date(deal.date_won).toLocaleString('pt-BR')}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.category_id || '—'}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.assigned_by_id || '—'}
                    </td>
                    <td className={`px-4 py-3 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {deal.deal_id}
                    </td>
                    <td className={`px-4 py-3 text-sm font-medium ${
                      theme === 'dark' ? 'text-green-400' : 'text-green-600'
                    }`}>
                      GANHO
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </>
  );
}
