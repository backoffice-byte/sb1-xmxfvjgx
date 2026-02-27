import { useEffect, useState } from 'react';
import { Calendar, TrendingUp, Plus, Save, X, Edit2, Trash2, Award, RefreshCw, Package, Filter } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { ConsultantPerformance, PerformancePeriod, DailyProduction } from '../types/database';

interface ExtendedDailyProduction extends DailyProduction {
  consultant_name?: string;
}

interface DealWin {
  deal_id: string;
  title: string;
  pipeline_id: string;
  pipeline_name?: string;
  assigned_by_id: string;
  date_won: string;
  date_modify: string;
  stage_id: string;
  value: string;
}

export default function Producao() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct } = useProduct();
  const [periods, setPeriods] = useState<PerformancePeriod[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [performance, setPerformance] = useState<ConsultantPerformance | null>(null);
  const [dailyProductions, setDailyProductions] = useState<ExtendedDailyProduction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    enrollments: '',
    notes: ''
  });
  const [syncing, setSyncing] = useState(false);
  const [dealWins, setDealWins] = useState<DealWin[]>([]);
  const [loadingDeals, setLoadingDeals] = useState(false);
  const [showBitrixData, setShowBitrixData] = useState(false);
  const [dateFilter, setDateFilter] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [bitrixStats, setBitrixStats] = useState({
    total: 0,
    totalValue: 0,
    pipelines: 0,
    consultants: 0
  });

  useEffect(() => {
    loadPeriods();
  }, []);

  useEffect(() => {
    if (selectedPeriod && profile) {
      loadPerformanceData();
    }
  }, [selectedPeriod, profile, selectedProduct]);

  const loadPeriods = async () => {
    try {
      const { data, error } = await supabase
        .from('performance_periods')
        .select('*')
        .eq('is_active', true)
        .order('start_date', { ascending: false });

      if (error) throw error;

      setPeriods(data || []);
      if (data && data.length > 0) {
        setSelectedPeriod(data[0].id);
      }
    } catch (error) {
      console.error('Error loading periods:', error);
    }
  };

  const loadPerformanceData = async () => {
    setLoading(true);
    try {
      if (profile?.role === 'consultor') {
        const { data: consultantData } = await supabase
          .from('consultants')
          .select('id')
          .eq('profile_id', profile.id)
          .maybeSingle();

        if (consultantData) {
          const { data: perfData } = await supabase
            .from('consultant_performance_view')
            .select('*')
            .eq('consultant_id', consultantData.id)
            .eq('period_id', selectedPeriod)
            .maybeSingle();

          setPerformance(perfData);

          const { data: dailyData, error } = await supabase
            .from('daily_production')
            .select('*')
            .eq('consultant_id', consultantData.id)
            .eq('period_id', selectedPeriod)
            .order('production_date', { ascending: false });

          if (error) throw error;
          setDailyProductions(dailyData?.map(d => ({
            ...d,
            consultant_name: profile.full_name
          })) || []);
        }
      } else {
        let query = supabase
          .from('daily_production')
          .select(`
            *,
            consultants!inner(
              product,
              profiles(
                full_name
              )
            )
          `)
          .eq('period_id', selectedPeriod)
          .order('production_date', { ascending: false })
          .limit(100);

        if (selectedProduct) {
          query = query.eq('consultants.product', selectedProduct);
        }

        const { data, error } = await query;
        if (error) throw error;

        setDailyProductions(data?.map((d: any) => ({
          id: d.id,
          consultant_id: d.consultant_id,
          period_id: d.period_id,
          production_date: d.production_date,
          enrollments: d.enrollments,
          notes: d.notes,
          created_at: d.created_at,
          updated_at: d.updated_at,
          consultant_name: d.consultants.profiles.full_name
        })) || []);
      }
    } catch (error) {
      console.error('Error loading performance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: consultantData } = await supabase
        .from('consultants')
        .select('id')
        .eq('profile_id', profile?.id)
        .maybeSingle();

      if (!consultantData) {
        alert('Consultor não encontrado');
        return;
      }

      if (editingId) {
        const { error } = await supabase
          .from('daily_production')
          .update({
            enrollments: parseInt(formData.enrollments),
            notes: formData.notes || null
          })
          .eq('id', editingId);

        if (error) throw error;
        alert('Produção atualizada com sucesso!');
      } else {
        const { error } = await supabase
          .from('daily_production')
          .insert({
            consultant_id: consultantData.id,
            period_id: selectedPeriod,
            production_date: formData.date,
            enrollments: parseInt(formData.enrollments),
            notes: formData.notes || null
          });

        if (error) {
          if (error.code === '23505') {
            alert('Já existe um registro para esta data. Use a opção de editar.');
          } else {
            throw error;
          }
          return;
        }
        alert('Produção registrada com sucesso!');
      }

      setShowModal(false);
      setEditingId(null);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        enrollments: '',
        notes: ''
      });
      loadPerformanceData();
    } catch (error) {
      console.error('Error saving production:', error);
      alert('Erro ao salvar produção. Tente novamente.');
    }
  };

  const handleEdit = (production: ExtendedDailyProduction) => {
    setEditingId(production.id);
    setFormData({
      date: production.production_date,
      enrollments: production.enrollments.toString(),
      notes: production.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este registro?')) return;

    try {
      const { error } = await supabase
        .from('daily_production')
        .delete()
        .eq('id', id);

      if (error) throw error;
      alert('Registro excluído com sucesso!');
      loadPerformanceData();
    } catch (error) {
      console.error('Error deleting production:', error);
      alert('Erro ao excluir registro.');
    }
  };

  const handleSyncBitrix = async () => {
    if (!confirm('Deseja sincronizar os negócios ganhos do Bitrix24 de hoje?')) return;

    setSyncing(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-bitrix-results`;

      const headers = {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(apiUrl, { headers });

      if (!response.ok) {
        throw new Error(`Erro ao sincronizar: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success) {
        alert(`Sincronização concluída!\n\n${result.total_deals} negócios processados\n${result.consultants_updated} consultores atualizados\n${result.enrollments_inserted} novos registros criados`);
        loadPerformanceData();
        if (showBitrixData) {
          loadBitrixDeals();
        }
      } else {
        alert(`Erro na sincronização: ${result.error}`);
      }
    } catch (error) {
      console.error('Error syncing Bitrix:', error);
      alert('Erro ao sincronizar com Bitrix24. Verifique o console para mais detalhes.');
    } finally {
      setSyncing(false);
    }
  };

  const loadBitrixDeals = async () => {
    setLoadingDeals(true);
    try {
      const { data: deals, error } = await supabase
        .from('deal_wins')
        .select(`
          deal_id,
          title,
          pipeline_id,
          assigned_by_id,
          date_won,
          date_modify,
          stage_id,
          value,
          bitrix_pipelines(name)
        `)
        .gte('date_won', dateFilter.start)
        .lte('date_won', dateFilter.end)
        .order('date_won', { ascending: false })
        .limit(100);

      if (error) throw error;

      const formattedDeals = deals?.map((deal: any) => ({
        deal_id: deal.deal_id,
        title: deal.title,
        pipeline_id: deal.pipeline_id,
        pipeline_name: deal.bitrix_pipelines?.name || 'N/A',
        assigned_by_id: deal.assigned_by_id,
        date_won: deal.date_won,
        date_modify: deal.date_modify,
        stage_id: deal.stage_id,
        value: deal.value
      })) || [];

      setDealWins(formattedDeals);

      const { data: stats } = await supabase
        .from('deal_wins')
        .select('deal_id, value, pipeline_id, assigned_by_id')
        .gte('date_won', dateFilter.start)
        .lte('date_won', dateFilter.end);

      if (stats) {
        const totalValue = stats.reduce((sum, deal) => sum + parseFloat(deal.value || '0'), 0);
        const uniquePipelines = new Set(stats.map(d => d.pipeline_id)).size;
        const uniqueConsultants = new Set(stats.map(d => d.assigned_by_id)).size;

        setBitrixStats({
          total: stats.length,
          totalValue,
          pipelines: uniquePipelines,
          consultants: uniqueConsultants
        });
      }
    } catch (error) {
      console.error('Error loading Bitrix deals:', error);
    } finally {
      setLoadingDeals(false);
    }
  };

  useEffect(() => {
    if (showBitrixData) {
      loadBitrixDeals();
    }
  }, [dateFilter, showBitrixData]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const getQuadrantColor = (quadrant: string) => {
    if (quadrant === '1º Quadrante') return 'text-green-600 bg-green-100 border-green-300';
    if (quadrant === '2º Quadrante') return 'text-blue-600 bg-blue-100 border-blue-300';
    if (quadrant === '3º Quadrante') return 'text-yellow-600 bg-yellow-100 border-yellow-300';
    return 'text-red-600 bg-red-100 border-red-300';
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calendar className={`w-8 h-8 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
          <div>
            <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Produção e Performance
            </h1>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Registre matrículas e acompanhe suas métricas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className={`px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 ${
              theme === 'dark'
                ? 'bg-gray-800 border-gray-600 text-white'
                : 'bg-white border-gray-300'
            }`}
          >
            {periods.map(period => (
              <option key={period.id} value={period.id}>{period.name}</option>
            ))}
          </select>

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
              {syncing ? 'Sincronizando...' : 'Sincronizar Bitrix24'}
            </button>
          )}

          {profile?.role === 'consultor' && (
            <button
              onClick={() => {
                setEditingId(null);
                setFormData({
                  date: new Date().toISOString().split('T')[0],
                  enrollments: '',
                  notes: ''
                });
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Registrar Produção
            </button>
          )}
        </div>
      </div>

      {performance && profile?.role === 'consultor' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`rounded-xl p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className={`text-sm font-medium mb-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Resultado até a Data
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {performance.result_to_date}
            </div>
            <div className={`text-xs mt-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              {performance.days_worked} dias trabalhados
            </div>
          </div>

          <div className={`rounded-xl p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className={`text-sm font-medium mb-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Média Diária
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`}>
              {performance.daily_average.toFixed(2)}
            </div>
            <div className={`text-xs mt-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              matrículas/dia
            </div>
          </div>

          <div className={`rounded-xl p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className={`text-sm font-medium mb-1 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Projeção do Período
            </div>
            <div className={`text-3xl font-bold ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {Math.round(performance.period_projection)}
            </div>
            <div className={`text-xs mt-1 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              {performance.goal_total ? `Meta: ${performance.goal_total}` : 'Sem meta definida'}
            </div>
          </div>

          <div className={`rounded-xl p-6 border-2 ${getQuadrantColor(performance.quadrant)}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-medium">
                Quadrante
              </div>
              <Award className="w-6 h-6" />
            </div>
            <div className="text-2xl font-bold">
              {performance.quadrant}
            </div>
            <div className="text-xs mt-1 opacity-75">
              Baseado na média diária
            </div>
          </div>
        </div>
      )}

      <div className={`rounded-xl shadow-sm overflow-hidden ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data
                </th>
                {profile?.role !== 'consultor' && (
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Consultor
                  </th>
                )}
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Matrículas
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Observações
                </th>
                {profile?.role === 'consultor' && (
                  <th className={`px-6 py-3 text-right text-xs font-medium uppercase tracking-wider ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Ações
                  </th>
                )}
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {dailyProductions.length === 0 ? (
                <tr>
                  <td colSpan={profile?.role === 'consultor' ? 4 : 4} className="px-6 py-8 text-center">
                    <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Nenhum registro de produção encontrado
                    </div>
                  </td>
                </tr>
              ) : (
                dailyProductions.map((production) => (
                  <tr key={production.id} className={theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                      {formatDate(production.production_date)}
                    </td>
                    {profile?.role !== 'consultor' && (
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                      }`}>
                        {production.consultant_name}
                      </td>
                    )}
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`}>
                      {production.enrollments}
                    </td>
                    <td className={`px-6 py-4 text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {production.notes || '-'}
                    </td>
                    {profile?.role === 'consultor' && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(production)}
                            className={`p-1 rounded hover:bg-opacity-10 ${
                              theme === 'dark' ? 'hover:bg-white text-cyan-400' : 'hover:bg-gray-200 text-blue-600'
                            }`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(production.id)}
                            className={`p-1 rounded hover:bg-opacity-10 ${
                              theme === 'dark' ? 'hover:bg-white text-red-400' : 'hover:bg-gray-200 text-red-600'
                            }`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Package className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
            <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Negócios Ganhos - Bitrix24
            </h2>
          </div>
          <button
            onClick={() => setShowBitrixData(!showBitrixData)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            <Filter className="w-4 h-4" />
            {showBitrixData ? 'Ocultar Dados' : 'Mostrar Dados'}
          </button>
        </div>

        {showBitrixData && (
          <div className="space-y-4">
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data Início
                </label>
                <input
                  type="date"
                  value={dateFilter.start}
                  onChange={(e) => setDateFilter({ ...dateFilter, start: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                />
              </div>
              <div className="flex-1">
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data Fim
                </label>
                <input
                  type="date"
                  value={dateFilter.end}
                  onChange={(e) => setDateFilter({ ...dateFilter, end: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300'
                  }`}
                />
              </div>
            </div>

            {loadingDeals ? (
              <div className="text-center py-8">
                <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Carregando dados...
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className={`rounded-lg p-4 ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <div className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Total de Negócios
                    </div>
                    <div className={`text-2xl font-bold mt-1 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {bitrixStats.total.toLocaleString()}
                    </div>
                  </div>

                  <div className={`rounded-lg p-4 ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <div className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Valor Total
                    </div>
                    <div className={`text-2xl font-bold mt-1 ${
                      theme === 'dark' ? 'text-green-400' : 'text-green-600'
                    }`}>
                      R$ {bitrixStats.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className={`rounded-lg p-4 ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <div className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Pipelines Ativos
                    </div>
                    <div className={`text-2xl font-bold mt-1 ${
                      theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                    }`}>
                      {bitrixStats.pipelines}
                    </div>
                  </div>

                  <div className={`rounded-lg p-4 ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <div className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Consultores
                    </div>
                    <div className={`text-2xl font-bold mt-1 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {bitrixStats.consultants}
                    </div>
                  </div>
                </div>

                <div className={`rounded-lg overflow-hidden border ${
                  theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                }`}>
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full">
                      <thead className={`sticky top-0 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <tr>
                          <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            Data
                          </th>
                          <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            Cliente
                          </th>
                          <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            Pipeline
                          </th>
                          <th className={`px-4 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            ID Responsável
                          </th>
                          <th className={`px-4 py-3 text-right text-xs font-medium uppercase tracking-wider ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            Valor
                          </th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
                        {dealWins.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center">
                              <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                                Nenhum negócio encontrado para o período selecionado
                              </div>
                            </td>
                          </tr>
                        ) : (
                          dealWins.map((deal) => (
                            <tr key={deal.deal_id} className={theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                              <td className={`px-4 py-3 whitespace-nowrap text-sm ${
                                theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                              }`}>
                                {formatDate(deal.date_won)}
                              </td>
                              <td className={`px-4 py-3 text-sm ${
                                theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                              }`}>
                                <div className="max-w-xs truncate">{deal.title}</div>
                              </td>
                              <td className={`px-4 py-3 text-sm ${
                                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              }`}>
                                {deal.pipeline_name}
                              </td>
                              <td className={`px-4 py-3 whitespace-nowrap text-sm ${
                                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              }`}>
                                {deal.assigned_by_id}
                              </td>
                              <td className={`px-4 py-3 whitespace-nowrap text-sm text-right font-semibold ${
                                theme === 'dark' ? 'text-green-400' : 'text-green-600'
                              }`}>
                                R$ {parseFloat(deal.value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-xl shadow-xl max-w-md w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {editingId ? 'Editar Produção' : 'Registrar Produção'}
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingId(null);
                  }}
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                  }`}
                >
                  <X className={`w-5 h-5 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data *
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  disabled={!!editingId}
                  className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  } ${editingId ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Número de Matrículas *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.enrollments}
                  onChange={(e) => setFormData({ ...formData, enrollments: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="0"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-1 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Observações
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className={`w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Adicione observações sobre o dia..."
                />
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingId(null);
                  }}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-700 text-white rounded-lg font-medium hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {editingId ? 'Atualizar' : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
