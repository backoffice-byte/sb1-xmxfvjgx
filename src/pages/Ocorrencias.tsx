import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Calendar, CheckCircle, Clock, X, Trash2, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { ExportButton } from '../components/ExportButton';
import { PRODUCTS } from '../constants/products';

interface Occurrence {
  id: string;
  occurrence_date: string;
  consultant_name: string;
  supervisor_name: string;
  origin: 'e-mail' | 'ouvidoria' | 'planilha_gp';
  failure_type?: 'sistemica' | 'operacional' | 'comportamental' | 'processo' | 'infraestrutura' | 'comunicacao' | 'outros' | null;
  description: string;
  required_action: string;
  status: 'pendente' | 'em_andamento' | 'concluida';
  resolution_date: string | null;
  resolution_notes: string | null;
}

export function Ocorrencias() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct } = useProduct();

  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [consultants, setConsultants] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pendente' | 'em_andamento' | 'concluida'>('all');
  const [occurrenceToResolve, setOccurrenceToResolve] = useState<string | null>(null);
  const [occurrenceToDelete, setOccurrenceToDelete] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    consultant_id: '',
    occurrence_date: new Date().toISOString().split('T')[0],
    origin: 'e-mail' as 'e-mail' | 'ouvidoria' | 'planilha_gp',
    failure_type: '' as '' | 'sistemica' | 'operacional' | 'comportamental' | 'processo' | 'infraestrutura' | 'comunicacao' | 'outros',
    reason: '',
    description: '',
    required_action: '',
    supervisor_feedback: ''
  });

  const [resolveFormData, setResolveFormData] = useState({
    status: 'concluida' as 'em_andamento' | 'concluida',
    resolution_date: new Date().toISOString().split('T')[0],
    resolution_notes: ''
  });

  useEffect(() => {
    loadOccurrences();
    loadConsultants();
  }, [profile, selectedProduct]);

  const loadConsultants = async () => {
    try {
      console.log('🔍 Loading consultants for product:', selectedProduct || 'ALL');

      // Build query with JOIN to get profile name in one go
      // Note: Using specific foreign key because consultants has TWO relationships with profiles
      // (profile_id and supervisor_id)
      let query = supabase
        .from('consultants')
        .select(`
          id,
          product,
          profile:profiles!consultants_profile_id_fkey(full_name)
        `)
        .eq('status', 'ativo')
        .not('profile_id', 'is', null);

      // Filter by product if selected (ignore 'all' string)
      if (selectedProduct && selectedProduct !== 'all') {
        query = query.eq('product', selectedProduct);
      }

      const { data, error } = await query;

      if (error) {
        console.error('❌ Error loading consultants:', error);
        setConsultants([]);
        return;
      }

      if (!data || data.length === 0) {
        console.log('⚠️ No consultants found');
        setConsultants([]);
        return;
      }

      // Format consultants with profile names
      const formattedConsultants = data
        .filter((c: any) => c.profile?.full_name) // Only include consultants with valid profile names
        .map((c: any) => ({
          id: c.id,
          name: c.profile.full_name
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      console.log('✅ Loaded', formattedConsultants.length, 'consultants');
      console.log('📋 Sample:', formattedConsultants.slice(0, 3));

      setConsultants(formattedConsultants);
    } catch (error) {
      console.error('❌ Unexpected error loading consultants:', error);
      setConsultants([]);
    }
  };

  const loadOccurrences = async () => {
    if (!profile) {
      console.log('⚠️ No profile, skipping load');
      return;
    }

    try {
      console.log('🔄 Loading occurrences for product:', selectedProduct || 'ALL');
      setLoading(true);
      let consultantIds: string[] | null = null;

      if (selectedProduct && selectedProduct !== 'all') {
        console.log('🔍 Filtering by product:', selectedProduct);
        const { data: consultantData, error: consultantError } = await supabase
          .from('consultants')
          .select('id')
          .eq('product', selectedProduct);

        if (consultantError) {
          console.error('❌ Error loading consultants for filter:', consultantError);
          throw consultantError;
        }

        consultantIds = consultantData?.map(c => c.id) || [];
        console.log('👥 Found', consultantIds.length, 'consultants for product');

        if (consultantIds.length === 0) {
          console.log('⚠️ No consultants found for this product');
          setOccurrences([]);
          setLoading(false);
          return;
        }
      }

      let occQuery = supabase
        .from('occurrences')
        .select('*');

      if (consultantIds) {
        occQuery = occQuery.in('consultant_id', consultantIds);
      }

      console.log('📡 Fetching occurrences...');
      const { data: occData, error: occError } = await occQuery
        .order('occurrence_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (occError) {
        console.error('❌ Error loading occurrences:', occError);
        throw occError;
      }

      console.log('📋 Raw occurrences found:', occData?.length || 0);
      console.log('📋 Raw occurrences data:', occData);

      if (!occData || occData.length === 0) {
        console.log('⚠️ No occurrences found in database');
        setOccurrences([]);
        setLoading(false);
        return;
      }

      console.log('👥 Fetching consultant and supervisor names...');

      const consultantIdsToFetch = [...new Set(occData.map((o: any) => o.consultant_id))];
      const supervisorIdsToFetch = [...new Set(occData.map((o: any) => o.supervisor_id))];

      console.log('🔍 Consultant IDs to fetch:', consultantIdsToFetch.length);
      console.log('🔍 Supervisor IDs to fetch:', supervisorIdsToFetch.length);

      const { data: consultantsData, error: consultantsError } = await supabase
        .from('consultants')
        .select('id, profile_id, profiles!consultants_profile_id_fkey(full_name)')
        .in('id', consultantIdsToFetch);

      if (consultantsError) {
        console.error('❌ Error loading consultants:', consultantsError);
      }

      console.log('👥 Consultants data loaded:', consultantsData?.length || 0);
      console.log('👥 Consultants:', consultantsData);

      const { data: supervisorsData, error: supervisorsError } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', supervisorIdsToFetch);

      if (supervisorsError) {
        console.error('❌ Error loading supervisors:', supervisorsError);
      }

      console.log('👔 Supervisors data loaded:', supervisorsData?.length || 0);
      console.log('👔 Supervisors:', supervisorsData);

      const consultantMap = new Map(
        consultantsData?.map((c: any) => [c.id, c.profiles?.full_name || 'Nome não encontrado']) || []
      );

      const supervisorMap = new Map(
        supervisorsData?.map((s: any) => [s.id, s.full_name || 'Nome não encontrado']) || []
      );

      console.log('🗺️ Consultant map size:', consultantMap.size);
      console.log('🗺️ Supervisor map size:', supervisorMap.size);

      const formattedOccurrences = occData.map((occ: any) => {
        const consultantName = consultantMap.get(occ.consultant_id) || 'Consultor não encontrado';
        const supervisorName = supervisorMap.get(occ.supervisor_id) || 'Supervisor não encontrado';

        return {
          id: occ.id,
          occurrence_date: occ.occurrence_date,
          consultant_name: consultantName,
          supervisor_name: supervisorName,
          origin: occ.origin,
          failure_type: occ.failure_type,
          description: occ.description,
          required_action: occ.required_action,
          status: occ.status,
          resolution_date: occ.resolution_date,
          resolution_notes: occ.resolution_notes
        };
      });

      console.log('✅ Formatted', formattedOccurrences.length, 'occurrences');
      console.log('✅ Sample occurrence:', formattedOccurrences[0]);

      setOccurrences(formattedOccurrences);
    } catch (error) {
      console.error('Error loading occurrences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      console.error('❌ No profile found');
      alert('Erro: Usuário não autenticado');
      return;
    }

    console.log('👤 Current profile:', {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      full_name: profile.full_name
    });

    if (!formData.consultant_id) {
      alert('Por favor, selecione um colaborador');
      return;
    }

    if (!formData.description.trim()) {
      alert('Por favor, preencha a descrição');
      return;
    }

    if (!formData.required_action.trim()) {
      alert('Por favor, preencha a ação requerida');
      return;
    }

    setSaving(true);
    try {
      const insertData = {
        consultant_id: formData.consultant_id,
        supervisor_id: profile.id,
        occurrence_date: formData.occurrence_date,
        origin: formData.origin,
        failure_type: formData.failure_type || null,
        reason: formData.reason || '',
        description: formData.description,
        required_action: formData.required_action,
        supervisor_feedback: formData.supervisor_feedback || '',
        status: 'pendente'
      };

      console.log('🔍 Attempting to create occurrence with data:', insertData);

      const { data, error } = await supabase
        .from('occurrences')
        .insert(insertData)
        .select();

      if (error) {
        console.error('❌ Insert error:', error);
        console.error('Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        throw error;
      }

      console.log('✅ Occurrence created successfully:', data);
      alert('Ocorrência criada com sucesso!');

      setShowModal(false);
      setFormData({
        consultant_id: '',
        occurrence_date: new Date().toISOString().split('T')[0],
        origin: 'e-mail',
        failure_type: '',
        reason: '',
        description: '',
        required_action: '',
        supervisor_feedback: ''
      });
      await loadOccurrences();
    } catch (error: any) {
      console.error('❌ Error creating occurrence:', error);
      const errorMessage = error?.message || 'Erro desconhecido';
      const errorCode = error?.code || 'N/A';
      const errorHint = error?.hint || 'N/A';
      alert(`Erro ao criar ocorrência:\n\nMensagem: ${errorMessage}\nCódigo: ${errorCode}\nDica: ${errorHint}\n\nVerifique o console (F12) para mais detalhes.`);
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!occurrenceToResolve) return;

    setSaving(true);
    try {
      const updateData: any = {
        status: resolveFormData.status,
        updated_at: new Date().toISOString()
      };

      if (resolveFormData.status === 'concluida') {
        updateData.resolution_date = resolveFormData.resolution_date;
        updateData.resolution_notes = resolveFormData.resolution_notes || null;
      }

      const { error } = await supabase
        .from('occurrences')
        .update(updateData)
        .eq('id', occurrenceToResolve);

      if (error) throw error;

      setShowResolveModal(false);
      setOccurrenceToResolve(null);
      setResolveFormData({
        status: 'concluida',
        resolution_date: new Date().toISOString().split('T')[0],
        resolution_notes: ''
      });
      loadOccurrences();
    } catch (error) {
      console.error('Error resolving occurrence:', error);
      alert('Erro ao atualizar ocorrência. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const openResolveModal = (occurrenceId: string) => {
    setOccurrenceToResolve(occurrenceId);
    setShowResolveModal(true);
  };

  const confirmDelete = (occurrenceId: string) => {
    setOccurrenceToDelete(occurrenceId);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!occurrenceToDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('occurrences')
        .delete()
        .eq('id', occurrenceToDelete);

      if (error) throw error;

      setShowDeleteModal(false);
      setOccurrenceToDelete(null);
      loadOccurrences();
    } catch (error) {
      console.error('Error deleting occurrence:', error);
      alert('Erro ao excluir ocorrência. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredOccurrences = occurrences.filter((occ) =>
    filter === 'all' ? true : occ.status === filter
  );

  const stats = {
    total: occurrences.length,
    pendente: occurrences.filter(o => o.status === 'pendente').length,
    em_andamento: occurrences.filter(o => o.status === 'em_andamento').length,
    concluida: occurrences.filter(o => o.status === 'concluida').length
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pendente':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
            <Clock className="w-3 h-3" />
            Pendente
          </span>
        );
      case 'em_andamento':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
            <AlertTriangle className="w-3 h-3" />
            Em Andamento
          </span>
        );
      case 'concluida':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
            <CheckCircle className="w-3 h-3" />
            Concluída
          </span>
        );
      default:
        return null;
    }
  };

  const getOriginLabel = (origin: string) => {
    switch (origin) {
      case 'e-mail': return 'E-mail';
      case 'ouvidoria': return 'Ouvidoria';
      case 'planilha_gp': return 'Planilha GP';
      default: return origin;
    }
  };

  const getFailureTypeLabel = (type: string | null | undefined) => {
    if (!type) return '-';
    switch (type) {
      case 'sistemica': return 'Sistêmica';
      case 'operacional': return 'Operacional';
      case 'comportamental': return 'Comportamental';
      case 'processo': return 'Processo';
      case 'infraestrutura': return 'Infraestrutura';
      case 'comunicacao': return 'Comunicação';
      case 'outros': return 'Outros';
      default: return type;
    }
  };

  const exportData = occurrences.map((occ) => ({
    'Data': new Date(occ.occurrence_date).toLocaleDateString('pt-BR'),
    'Colaborador': occ.consultant_name,
    'Supervisor': occ.supervisor_name,
    'Origem': getOriginLabel(occ.origin),
    'Tipo de Falha': getFailureTypeLabel(occ.failure_type),
    'Descrição': occ.description,
    'Ação Necessária': occ.required_action,
    'Status': occ.status === 'pendente' ? 'Pendente' : occ.status === 'em_andamento' ? 'Em Andamento' : 'Concluída',
    'Data Resolução': occ.resolution_date ? new Date(occ.resolution_date).toLocaleDateString('pt-BR') : '',
    'Observações': occ.resolution_notes || ''
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4 ${
            theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
          }`}></div>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Carregando ocorrências...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Ocorrências</h1>
          <p className={`mt-1 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>Gerenciamento de ocorrências recebidas da sede</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedProduct || ''}
            onChange={(e) => useProduct.getState().setSelectedProduct(e.target.value || null)}
            className={`px-3 py-1.5 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              theme === 'dark'
                ? 'bg-gray-800 border-gray-700 text-white'
                : 'bg-white border-gray-300'
            }`}
          >
            <option value="">Todos os Produtos</option>
            {PRODUCTS.map((product) => (
              <option key={product} value={product}>{product}</option>
            ))}
          </select>

          <ExportButton
            data={exportData}
            filename="ocorrencias"
            sheetName="Ocorrências"
          />
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova Ocorrência
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div
          onClick={() => setFilter('all')}
          className={`cursor-pointer rounded-xl shadow-sm p-6 transition-all ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20 hover:border-cyan-500/40'
              : 'bg-white border border-gray-200 hover:shadow-md'
          } ${filter === 'all' ? 'ring-2 ring-blue-500' : ''}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Total</p>
              <p className={`text-3xl font-bold mt-2 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>{stats.total}</p>
            </div>
            <FileText className={`w-8 h-8 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
          </div>
        </div>

        <div
          onClick={() => setFilter('pendente')}
          className={`cursor-pointer rounded-xl shadow-sm p-6 transition-all ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20 hover:border-cyan-500/40'
              : 'bg-white border border-gray-200 hover:shadow-md'
          } ${filter === 'pendente' ? 'ring-2 ring-red-500' : ''}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Pendentes</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.pendente}</p>
            </div>
            <Clock className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div
          onClick={() => setFilter('em_andamento')}
          className={`cursor-pointer rounded-xl shadow-sm p-6 transition-all ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20 hover:border-cyan-500/40'
              : 'bg-white border border-gray-200 hover:shadow-md'
          } ${filter === 'em_andamento' ? 'ring-2 ring-yellow-500' : ''}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Em Andamento</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.em_andamento}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-yellow-600" />
          </div>
        </div>

        <div
          onClick={() => setFilter('concluida')}
          className={`cursor-pointer rounded-xl shadow-sm p-6 transition-all ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20 hover:border-cyan-500/40'
              : 'bg-white border border-gray-200 hover:shadow-md'
          } ${filter === 'concluida' ? 'ring-2 ring-green-500' : ''}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>Concluídas</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.concluida}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <h2 className={`text-xl font-bold mb-4 ${
          theme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>
          {filter === 'all' ? 'Todas as Ocorrências' :
           filter === 'pendente' ? 'Ocorrências Pendentes' :
           filter === 'em_andamento' ? 'Ocorrências Em Andamento' :
           'Ocorrências Concluídas'}
        </h2>

        {filteredOccurrences.length === 0 ? (
          <div className="text-center py-12">
            <AlertTriangle className={`w-12 h-12 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Nenhuma ocorrência encontrada</h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
              {filter === 'all'
                ? 'Registre ocorrências recebidas da sede.'
                : 'Não há ocorrências com este status.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOccurrences.map((occurrence) => (
              <div
                key={occurrence.id}
                className={`rounded-lg p-4 transition-shadow ${
                  theme === 'dark'
                    ? 'border border-gray-700 hover:border-cyan-500/40'
                    : 'border border-gray-200 hover:shadow-md'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{occurrence.consultant_name}</h4>
                      {getStatusBadge(occurrence.status)}
                    </div>
                    <div className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      <p>Supervisor: {occurrence.supervisor_name}</p>
                      <p>Origem: {getOriginLabel(occurrence.origin)}</p>
                      {occurrence.failure_type && (
                        <p>Tipo de Falha: {getFailureTypeLabel(occurrence.failure_type)}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      <Calendar className="w-4 h-4" />
                      {new Date(occurrence.occurrence_date).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    {profile?.role === 'administrador' && (
                      <button
                        onClick={() => confirmDelete(occurrence.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Excluir ocorrência"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <p className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>Descrição:</p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>{occurrence.description}</p>
                  </div>

                  <div>
                    <p className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>Ação Necessária:</p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>{occurrence.required_action}</p>
                  </div>

                  {occurrence.resolution_date && (
                    <div>
                      <p className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Data de Resolução:</p>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{new Date(occurrence.resolution_date).toLocaleDateString('pt-BR')}</p>
                    </div>
                  )}

                  {occurrence.resolution_notes && (
                    <div>
                      <p className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>Observações da Resolução:</p>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{occurrence.resolution_notes}</p>
                    </div>
                  )}

                  {occurrence.status !== 'concluida' && (
                    <div className="flex justify-end pt-2">
                      <button
                        onClick={() => openResolveModal(occurrence.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Atualizar Status
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <div className="flex items-center gap-3">
                <AlertTriangle className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Nova Ocorrência</h2>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Colaborador
                </label>
                <select
                  required
                  value={formData.consultant_id}
                  onChange={(e) => setFormData({ ...formData, consultant_id: e.target.value })}
                  disabled={consultants.length === 0}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">
                    {consultants.length === 0
                      ? 'Nenhum colaborador encontrado'
                      : 'Selecione um colaborador'}
                  </option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {consultants.length === 0 && (
                  <p className="mt-1 text-sm text-yellow-600">
                    {selectedProduct
                      ? `Nenhum colaborador ativo encontrado para ${selectedProduct}`
                      : 'Nenhum colaborador ativo encontrado'}
                  </p>
                )}
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data da Ocorrência
                </label>
                <input
                  type="date"
                  required
                  value={formData.occurrence_date}
                  onChange={(e) => setFormData({ ...formData, occurrence_date: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Origem da Ocorrência
                </label>
                <select
                  required
                  value={formData.origin}
                  onChange={(e) => setFormData({ ...formData, origin: e.target.value as 'e-mail' | 'ouvidoria' | 'planilha_gp' })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="e-mail">E-mail</option>
                  <option value="ouvidoria">Ouvidoria</option>
                  <option value="planilha_gp">Planilha GP</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Tipo de Falha
                </label>
                <select
                  value={formData.failure_type}
                  onChange={(e) => setFormData({ ...formData, failure_type: e.target.value as any })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="">Selecione o tipo de falha</option>
                  <option value="sistemica">Sistêmica</option>
                  <option value="operacional">Operacional</option>
                  <option value="comportamental">Comportamental</option>
                  <option value="processo">Processo</option>
                  <option value="infraestrutura">Infraestrutura</option>
                  <option value="comunicacao">Comunicação</option>
                  <option value="outros">Outros</option>
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Motivo da Ocorrência
                </label>
                <input
                  type="text"
                  required
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Ex: Reclamação, Atraso, Erro no processo..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Descrição da Ocorrência
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Descreva detalhadamente a ocorrência reportada pela sede..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Ação Necessária
                </label>
                <textarea
                  required
                  value={formData.required_action}
                  onChange={(e) => setFormData({ ...formData, required_action: e.target.value })}
                  rows={3}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Descreva as ações que precisam ser tomadas..."
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Solicitação de Retorno do Supervisor
                </label>
                <textarea
                  required
                  value={formData.supervisor_feedback}
                  onChange={(e) => setFormData({ ...formData, supervisor_feedback: e.target.value })}
                  rows={3}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="O que o supervisor deve informar ou providenciar..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Criar Ocorrência'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showResolveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-md w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Atualizar Status</h2>
              <button
                onClick={() => {
                  setShowResolveModal(false);
                  setOccurrenceToResolve(null);
                }}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleResolve} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Novo Status
                </label>
                <select
                  required
                  value={resolveFormData.status}
                  onChange={(e) => setResolveFormData({ ...resolveFormData, status: e.target.value as 'em_andamento' | 'concluida' })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                >
                  <option value="em_andamento">Em Andamento</option>
                  <option value="concluida">Concluída</option>
                </select>
              </div>

              {resolveFormData.status === 'concluida' && (
                <>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Data de Resolução
                    </label>
                    <input
                      type="date"
                      required
                      value={resolveFormData.resolution_date}
                      onChange={(e) => setResolveFormData({ ...resolveFormData, resolution_date: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white'
                          : 'border border-gray-300'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Observações da Resolução
                    </label>
                    <textarea
                      value={resolveFormData.resolution_notes}
                      onChange={(e) => setResolveFormData({ ...resolveFormData, resolution_notes: e.target.value })}
                      rows={4}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                          : 'border border-gray-300'
                      }`}
                      placeholder="Descreva como a ocorrência foi resolvida..."
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowResolveModal(false);
                    setOccurrenceToResolve(null);
                  }}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Atualizar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-md w-full ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Confirmar Exclusão</h2>
            </div>

            <div className="p-6">
              <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                Tem certeza que deseja excluir esta ocorrência? Esta ação não pode ser desfeita.
              </p>
            </div>

            <div className="flex justify-end gap-3 p-6 pt-0">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setOccurrenceToDelete(null);
                }}
                disabled={deleting}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  theme === 'dark'
                    ? 'border border-gray-600 hover:bg-gray-700 text-gray-300'
                    : 'border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
