import { useEffect, useState } from 'react';
import { GraduationCap, Plus, Calendar, CheckCircle, XCircle, X, BookOpen, CalendarCheck, TrendingUp, ChevronDown, Trash2, Users, Save, Search, UserPlus, FileSpreadsheet } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { ExportButton } from '../components/ExportButton';
import { StatCard } from '../components/StatCard';
import { PRODUCTS } from '../constants/products';
import * as XLSX from 'xlsx';

interface Training {
  id: string;
  title: string;
  description: string | null;
  category: string;
  product: string | null;
  training_date: string;
  training_time?: string | null;
  duration_hours: number | null;
  instructor_name: string | null;
  is_mandatory: boolean;
  status?: string;
  attended?: boolean;
  observations?: string | null;
}

interface Consultant {
  id: string;
  name: string;
  attended: boolean;
}

export function Treinamentos() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct, setSelectedProduct } = useProduct();
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTraining, setSelectedTraining] = useState<Training | null>(null);
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [loadingConsultants, setLoadingConsultants] = useState(false);
  const [editedStatus, setEditedStatus] = useState<string>('pendente');
  const [editedObservations, setEditedObservations] = useState<string>('');
  const [editedDate, setEditedDate] = useState<string>('');
  const [editedTime, setEditedTime] = useState<string>('');
  const [editedTitle, setEditedTitle] = useState<string>('');
  const [editedDescription, setEditedDescription] = useState<string>('');
  const [editedCategory, setEditedCategory] = useState<string>('');
  const [editedProduct, setEditedProduct] = useState<string>('');
  const [editedDuration, setEditedDuration] = useState<string>('');
  const [editedInstructor, setEditedInstructor] = useState<string>('');
  const [editedMandatory, setEditedMandatory] = useState<boolean>(false);
  const [savingTraining, setSavingTraining] = useState(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showAllConsultants, setShowAllConsultants] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'produto',
    product: '',
    training_date: new Date().toISOString().split('T')[0],
    training_time: '',
    duration_hours: '',
    instructor_name: '',
    is_mandatory: false
  });

  useEffect(() => {
    loadTrainings();
  }, [profile, selectedProduct]);

  const exportDetailedReport = async () => {
    try {
      // Buscar todos os treinamentos
      let trainingsQuery = supabase
        .from('trainings')
        .select('*')
        .order('training_date', { ascending: false });

      if (selectedProduct && selectedProduct !== 'all') {
        trainingsQuery = trainingsQuery.eq('product', selectedProduct);
      }

      const { data: allTrainings, error: trainingsError } = await trainingsQuery;

      if (trainingsError) throw trainingsError;

      // Buscar todos os participantes com seus nomes
      const { data: allParticipants, error: participantsError } = await supabase
        .from('training_participants')
        .select('training_id, attended, consultant_id');

      if (participantsError) console.error('Error fetching participants:', participantsError);

      // Buscar nomes dos colaboradores
      const { data: collaborators, error: collabError } = await supabase
        .from('v_collaborators')
        .select('consultant_id, full_name')
        .not('consultant_id', 'is', null);

      if (collabError) console.error('Error fetching collaborators:', collabError);

      // Criar mapa de nomes
      const namesMap = new Map<string, string>();
      collaborators?.forEach(c => {
        if (c.consultant_id) {
          namesMap.set(c.consultant_id, c.full_name || 'Sem nome');
        }
      });

      // Criar mapa de participantes por treinamento
      const participantsMap = new Map<string, any[]>();
      allParticipants?.forEach((p: any) => {
        if (!participantsMap.has(p.training_id)) {
          participantsMap.set(p.training_id, []);
        }
        participantsMap.get(p.training_id)?.push(p);
      });

      // Aba 1: Resumo Geral
      const resumoData = [{
        'Total de Treinamentos': allTrainings?.length || 0,
        'Treinamentos Planejados': allTrainings?.filter(t => new Date(t.training_date) >= new Date()).length || 0,
        'Treinamentos Realizados': allTrainings?.filter(t => new Date(t.training_date) < new Date()).length || 0,
        'Treinamentos Concluídos': allTrainings?.filter(t => t.status === 'concluido').length || 0,
        'Treinamentos Obrigatórios': allTrainings?.filter(t => t.is_mandatory).length || 0,
        'Data do Relatório': new Date().toLocaleString('pt-BR')
      }];

      // Aba 2: Lista Completa de Treinamentos
      const treinamentosData = allTrainings?.map(training => {
        const participants = participantsMap.get(training.id) || [];
        const totalParticipants = participants.length;
        const attendedCount = participants.filter((p: any) => p.attended).length;

        return {
          'Título': training.title,
          'Descrição': training.description || '-',
          'Categoria': getCategoryLabel(training.category),
          'Produto': training.product || 'Todos',
          'Data': new Date(training.training_date).toLocaleDateString('pt-BR'),
          'Horário': training.training_time || '-',
          'Duração (horas)': training.duration_hours || '-',
          'Instrutor': training.instructor_name || '-',
          'Obrigatório': training.is_mandatory ? 'Sim' : 'Não',
          'Status': training.status === 'concluido' ? 'Concluído' : 'Pendente',
          'Total Participantes': totalParticipants,
          'Presentes': attendedCount,
          'Taxa Presença': totalParticipants > 0 ? `${Math.round((attendedCount / totalParticipants) * 100)}%` : '-',
          'Observações': training.observations || '-'
        };
      }) || [];

      // Aba 3: Detalhamento por Participantes
      const participantesData: any[] = [];
      allTrainings?.forEach(training => {
        const participants = participantsMap.get(training.id) || [];
        participants.forEach((p: any) => {
          participantesData.push({
            'Treinamento': training.title,
            'Data': new Date(training.training_date).toLocaleDateString('pt-BR'),
            'Categoria': getCategoryLabel(training.category),
            'Participante': namesMap.get(p.consultant_id) || 'Não identificado',
            'Presença': p.attended ? 'Presente' : 'Ausente',
            'Obrigatório': training.is_mandatory ? 'Sim' : 'Não',
            'Status Treinamento': training.status === 'concluido' ? 'Concluído' : 'Pendente'
          });
        });
      });

      // Aba 4: Estatísticas por Categoria
      const categorias = [...new Set(allTrainings?.map(t => t.category) || [])];
      const categoriasData = categorias.map(cat => {
        const trainingsInCategory = allTrainings?.filter(t => t.category === cat) || [];
        return {
          'Categoria': getCategoryLabel(cat),
          'Total Treinamentos': trainingsInCategory.length,
          'Concluídos': trainingsInCategory.filter(t => t.status === 'concluido').length,
          'Pendentes': trainingsInCategory.filter(t => t.status !== 'concluido').length,
          'Obrigatórios': trainingsInCategory.filter(t => t.is_mandatory).length
        };
      });

      // Criar workbook
      const wb = XLSX.utils.book_new();

      // Adicionar abas
      const ws1 = XLSX.utils.json_to_sheet(resumoData);
      XLSX.utils.book_append_sheet(wb, ws1, 'Resumo Geral');

      const ws2 = XLSX.utils.json_to_sheet(treinamentosData);
      XLSX.utils.book_append_sheet(wb, ws2, 'Treinamentos');

      if (participantesData.length > 0) {
        const ws3 = XLSX.utils.json_to_sheet(participantesData);
        XLSX.utils.book_append_sheet(wb, ws3, 'Participantes');
      }

      const ws4 = XLSX.utils.json_to_sheet(categoriasData);
      XLSX.utils.book_append_sheet(wb, ws4, 'Por Categoria');

      // Gerar arquivo
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `Relatorio_Treinamentos_${timestamp}.xlsx`;
      XLSX.writeFile(wb, filename);

    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      alert('Erro ao exportar relatório. Tente novamente.');
    }
  };

  const loadTrainings = async () => {
    if (!profile) {
      setLoading(false);
      return;
    }

    try {
      if (profile.role === 'consultor') {
        const { data: consultant, error: consultantError } = await supabase
          .from('consultants')
          .select('id')
          .eq('profile_id', profile.id)
          .maybeSingle() as any;

        if (consultantError) {
          console.error('Error fetching consultant:', consultantError);
        }

        if (consultant) {
          const { data: participations, error: participationsError } = await supabase
            .from('training_participants')
            .select('training_id, attended')
            .eq('consultant_id', consultant.id) as any;

          if (participationsError) {
            console.error('Error fetching participations:', participationsError);
          }

          const participationMap = new Map(
            participations?.map((p: any) => [p.training_id, p.attended]) || []
          );

          let trainingsQuery = supabase
            .from('trainings')
            .select('id, title, description, category, product, training_date, training_time, duration_hours, instructor_name, is_mandatory, status, observations, created_by, created_at')
            .order('training_date', { ascending: true });

          if (selectedProduct && selectedProduct !== 'all') {
            trainingsQuery = trainingsQuery.eq('product', selectedProduct);
          }

          const { data: allTrainings, error: trainingsError } = await trainingsQuery as any;

          if (trainingsError) {
            console.error('Error fetching trainings:', trainingsError);
          }

          const trainingsWithStatus = allTrainings?.map((training: any) => ({
            ...training,
            attended: participationMap.get(training.id) || false,
          })) || [];

          setTrainings(trainingsWithStatus);
        }
      } else {
        let trainingsQuery = supabase
          .from('trainings')
          .select('id, title, description, category, product, training_date, training_time, duration_hours, instructor_name, is_mandatory, status, observations, created_by, created_at')
          .order('training_date', { ascending: true });

        if (selectedProduct && selectedProduct !== 'all') {
          trainingsQuery = trainingsQuery.eq('product', selectedProduct);
        }

        const { data, error } = await trainingsQuery;

        if (error) {
          console.error('Error fetching trainings:', error);
        }

        setTrainings(data || []);
      }
    } catch (error) {
      console.error('Error loading trainings:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      produto: 'Produto',
      tecnica_vendas: 'Técnica de Vendas',
      atendimento: 'Atendimento',
      sistema: 'Sistema',
      compliance: 'Compliance',
      desenvolvimento_pessoal: 'Desenvolvimento Pessoal',
    };
    return labels[category] || category;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      produto: 'bg-blue-50 text-blue-700',
      tecnica_vendas: 'bg-green-50 text-green-700',
      atendimento: 'bg-orange-50 text-orange-700',
      sistema: 'bg-purple-50 text-purple-700',
      compliance: 'bg-red-50 text-red-700',
      desenvolvimento_pessoal: 'bg-teal-50 text-teal-700',
    };
    return colors[category] || 'bg-gray-50 text-gray-700';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      const trainingData = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        category: formData.category,
        product: formData.product && formData.product.trim() !== '' ? formData.product : null,
        training_date: formData.training_date,
        training_time: formData.training_time && formData.training_time.trim() !== '' ? formData.training_time : null,
        duration_hours: formData.duration_hours ? parseFloat(formData.duration_hours) : null,
        instructor_name: formData.instructor_name.trim() || null,
        is_mandatory: formData.is_mandatory,
        created_by: profile.id
      };

      const { error } = await supabase.from('trainings').insert(trainingData);

      if (error) {
        console.error('Error details:', error);
        throw error;
      }

      setShowModal(false);
      setFormData({
        title: '',
        description: '',
        category: 'produto',
        product: '',
        training_date: new Date().toISOString().split('T')[0],
        training_time: '',
        duration_hours: '',
        instructor_name: '',
        is_mandatory: false
      });
      loadTrainings();
    } catch (error: any) {
      console.error('Error creating training:', error);
      const errorMessage = error?.message || 'Erro ao criar treinamento. Tente novamente.';
      alert(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTraining = async (trainingId: string) => {
    if (!confirm('Tem certeza que deseja excluir este treinamento? Esta ação não pode ser desfeita.')) return;

    try {
      const { error } = await supabase
        .from('trainings')
        .delete()
        .eq('id', trainingId);

      if (error) {
        console.error('Error deleting training:', error);
        alert(`Erro ao excluir treinamento: ${error.message}\n\nSe o erro persistir, tente fazer logout e login novamente.`);
        return;
      }

      loadTrainings();
      alert('Treinamento excluído com sucesso!');
    } catch (error: any) {
      console.error('Error deleting training:', error);
      alert(`Erro ao excluir treinamento: ${error?.message || 'Erro desconhecido'}\n\nSe o erro persistir, tente fazer logout e login novamente.`);
    }
  };

  const handleToggleStatus = async (trainingId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'concluido' ? 'pendente' : 'concluido';

      const { error } = await supabase
        .from('trainings')
        .update({ status: newStatus })
        .eq('id', trainingId);

      if (error) throw error;

      loadTrainings();
    } catch (error) {
      console.error('Error toggling status:', error);
      alert('Erro ao atualizar status');
    }
  };

  const openTrainingDetails = async (training: Training) => {
    setSelectedTraining(training);
    setEditedStatus(training.status || 'pendente');
    setEditedObservations(training.observations || '');
    setEditedDate(training.training_date);
    setEditedTime(training.training_time || '');
    setEditedTitle(training.title);
    setEditedDescription(training.description || '');
    setEditedCategory(training.category);
    setEditedProduct(training.product || '');
    setEditedDuration(training.duration_hours?.toString() || '');
    setEditedInstructor(training.instructor_name || '');
    setEditedMandatory(training.is_mandatory);
    setSearchTerm('');
    setShowAllConsultants(false);
    setShowDetailsModal(true);
    await loadConsultantsForTraining(training.id);
  };

  const handleSaveTraining = async () => {
    if (!selectedTraining) return;

    if (!editedTitle.trim()) {
      alert('O título é obrigatório');
      return;
    }

    try {
      setSavingTraining(true);

      const { error } = await supabase
        .from('trainings')
        .update({
          title: editedTitle.trim(),
          description: editedDescription.trim() || null,
          category: editedCategory,
          product: editedProduct.trim() || null,
          status: editedStatus,
          observations: editedObservations.trim() || null,
          training_date: editedDate,
          training_time: editedTime.trim() || null,
          duration_hours: editedDuration ? parseFloat(editedDuration) : null,
          instructor_name: editedInstructor.trim() || null,
          is_mandatory: editedMandatory
        })
        .eq('id', selectedTraining.id);

      if (error) throw error;

      alert('Treinamento atualizado com sucesso!');
      setShowDetailsModal(false);
      loadTrainings();
    } catch (error) {
      console.error('Error saving training:', error);
      alert('Erro ao salvar alterações');
    } finally {
      setSavingTraining(false);
    }
  };

  const loadConsultantsForTraining = async (trainingId: string) => {
    try {
      setLoadingConsultants(true);

      const { data: allConsultants, error: consultantsError } = await supabase
        .from('v_collaborators')
        .select('consultant_id, full_name')
        .not('consultant_id', 'is', null)
        .order('full_name');

      if (consultantsError) throw consultantsError;

      const { data: participations, error: participationsError } = await supabase
        .from('training_participants')
        .select('consultant_id, attended')
        .eq('training_id', trainingId);

      if (participationsError) throw participationsError;

      const participationMap = new Map(
        participations?.map(p => [p.consultant_id, p.attended]) || []
      );

      const consultantsWithStatus = allConsultants?.map(c => ({
        id: c.consultant_id,
        name: c.full_name || 'Sem nome',
        attended: participationMap.get(c.consultant_id) || false
      })) || [];

      setConsultants(consultantsWithStatus);
    } catch (error) {
      console.error('Error loading consultants:', error);
      alert('Erro ao carregar consultores');
    } finally {
      setLoadingConsultants(false);
    }
  };

  const handleToggleAttendance = async (consultantId: string, currentAttendance: boolean) => {
    if (!selectedTraining) return;

    try {
      // Usar upsert para inserir ou atualizar automaticamente
      const { error: upsertError } = await supabase
        .from('training_participants')
        .upsert(
          {
            training_id: selectedTraining.id,
            consultant_id: consultantId,
            attended: !currentAttendance
          },
          {
            onConflict: 'training_id,consultant_id',
            ignoreDuplicates: false
          }
        );

      if (upsertError) {
        console.error('Error updating attendance:', upsertError);
        throw upsertError;
      }

      // Atualizar estado local imediatamente
      setConsultants(prev =>
        prev.map(c =>
          c.id === consultantId
            ? { ...c, attended: !currentAttendance }
            : c
        )
      );

      // Recarregar a lista de participantes para garantir sincronização
      await loadConsultantsForTraining(selectedTraining.id);
    } catch (error: any) {
      console.error('Error toggling attendance:', error);
      const errorMessage = error?.message || 'Erro desconhecido';
      alert(`Erro ao atualizar presença: ${errorMessage}`);
    }
  };

  const filteredTrainings = trainings;

  const upcomingTrainings = filteredTrainings.filter((t) => new Date(t.training_date) >= new Date());
  const pastTrainings = filteredTrainings.filter((t) => new Date(t.training_date) < new Date());

  const totalTrainings = filteredTrainings.length;
  const plannedTrainings = upcomingTrainings.length;

  const attendedTrainings = profile?.role === 'consultor'
    ? filteredTrainings.filter(t => t.attended).length
    : pastTrainings.length;

  const participationRate = profile?.role === 'consultor' && totalTrainings > 0
    ? Math.round((attendedTrainings / totalTrainings) * 100)
    : 0;

  const exportData = filteredTrainings.map(training => ({
    'Título': training.title,
    'Descrição': training.description || '-',
    'Categoria': getCategoryLabel(training.category),
    'Produto': training.product || 'Todos',
    'Data': new Date(training.training_date).toLocaleDateString('pt-BR'),
    'Duração (horas)': training.duration_hours || '-',
    'Instrutor': training.instructor_name || '-',
    'Obrigatório': training.is_mandatory ? 'Sim' : 'Não',
    'Participou': training.attended ? 'Sim' : 'Não'
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Treinamentos</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Gestão e acompanhamento de treinamentos</p>
        </div>

        <div className="flex gap-2">
          <div className="relative">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className={`pl-3 pr-8 py-1.5 text-sm rounded-lg border appearance-none cursor-pointer transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600'
                  : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400'
              }`}
            >
              <option value="">Todos os Produtos</option>
              {PRODUCTS.map(product => (
                <option key={product} value={product}>{product}</option>
              ))}
            </select>
            <ChevronDown className={`absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            }`} />
          </div>
          <button
            onClick={exportDetailedReport}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors font-medium ${
              theme === 'dark'
                ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white'
                : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white'
            }`}
            title="Exportar relatório completo com estatísticas detalhadas"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Relatório Completo
          </button>
          {(profile?.role === 'supervisor' || profile?.role === 'administrador' || profile?.role === 'qualidade') && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Novo Treinamento
            </button>
          )}
        </div>
      </div>

      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total de Treinamentos"
            value={totalTrainings}
            icon={BookOpen}
            color="blue"
          />
          <StatCard
            title="Treinamentos Planejados"
            value={plannedTrainings}
            icon={CalendarCheck}
            color="orange"
          />
          <StatCard
            title={profile?.role === 'consultor' ? 'Taxa de Participação' : 'Realizados'}
            value={profile?.role === 'consultor' ? `${participationRate}%` : attendedTrainings}
            icon={TrendingUp}
            color="green"
          />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
            theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
          }`}></div>
        </div>
      ) : filteredTrainings.length === 0 ? (
        <div className={`rounded-xl shadow-sm p-12 text-center ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <GraduationCap className={`w-16 h-16 mx-auto mb-4 ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
          }`} />
          <h3 className={`text-xl font-semibold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Nenhum treinamento encontrado</h3>
          <p className={`mb-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Não há treinamentos cadastrados no momento.
          </p>
          {(profile?.role === 'supervisor' || profile?.role === 'administrador' || profile?.role === 'qualidade') && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Criar Primeiro Treinamento
            </button>
          )}
        </div>
      ) : (
        <>
          {upcomingTrainings.length > 0 && (
            <div className={`rounded-xl shadow-sm p-6 ${
              theme === 'dark'
                ? 'bg-gray-800 border border-cyan-500/20'
                : 'bg-white border border-gray-200'
            }`}>
              <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                <Calendar className={`w-5 h-5 ${
                  theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                }`} />
                Próximos Treinamentos
              </h3>
              <div className="space-y-4">
                {upcomingTrainings.map((training) => (
                  <div
                    key={training.id}
                    onClick={() => openTrainingDetails(training)}
                    className={`rounded-lg p-4 transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'border border-gray-700 hover:border-cyan-500/40 hover:bg-gray-700/50'
                        : 'border border-gray-200 hover:shadow-md hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className={`font-semibold ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{training.title}</h4>
                          {training.is_mandatory && (
                            <span className={`px-2 py-1 text-xs font-medium rounded ${
                              theme === 'dark'
                                ? 'bg-red-500/20 text-red-400'
                                : 'bg-red-50 text-red-700'
                            }`}>
                              Obrigatório
                            </span>
                          )}
                        </div>
                        <p className={`text-sm mb-2 ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>{training.description || '-'}</p>
                        <div className={`flex items-center gap-3 text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(training.training_date).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            })}
                            {training.training_time && ` às ${training.training_time}`}
                          </span>
                          <span>{training.duration_hours ? `${training.duration_hours}h` : '-'}</span>
                          <span>Instrutor: {training.instructor_name || '-'}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(training.category)}`}>
                          {getCategoryLabel(training.category)}
                        </span>
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          training.status === 'concluido'
                            ? theme === 'dark'
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-green-50 text-green-700'
                            : theme === 'dark'
                              ? 'bg-yellow-500/20 text-yellow-400'
                              : 'bg-yellow-50 text-yellow-700'
                        }`}>
                          {training.status === 'concluido' ? 'Concluído' : 'Pendente'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`rounded-xl shadow-sm p-6 ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Histórico de Treinamentos</h3>

            {pastTrainings.length === 0 ? (
              <div className="text-center py-12">
                <GraduationCap className={`w-12 h-12 mx-auto mb-4 ${
                  theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                }`} />
                <h3 className={`text-lg font-medium mb-2 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Nenhum treinamento realizado</h3>
                <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>O histórico de treinamentos aparecerá aqui.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pastTrainings.map((training) => (
                  <div
                    key={training.id}
                    onClick={() => openTrainingDetails(training)}
                    className={`rounded-lg p-4 transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'border border-gray-700 hover:bg-gray-700 hover:border-cyan-500/40'
                        : 'border border-gray-200 hover:bg-gray-50 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className={`font-medium ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>{training.title}</h4>
                          {profile?.role === 'consultor' && (
                            training.attended ? (
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600" />
                            )
                          )}
                        </div>
                        <div className={`flex items-center gap-3 text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          <span>
                            {new Date(training.training_date).toLocaleDateString('pt-BR')}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs ${getCategoryColor(training.category)}`}>
                            {getCategoryLabel(training.category)}
                          </span>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        training.status === 'concluido'
                          ? theme === 'dark'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-green-50 text-green-700'
                          : theme === 'dark'
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : 'bg-yellow-50 text-yellow-700'
                      }`}>
                        {training.status === 'concluido' ? 'Concluído' : 'Pendente'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Novo Treinamento</h2>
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
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Ex: Treinamento de Produto X"
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'border border-gray-300'
                  }`}
                  placeholder="Descreva o conteúdo do treinamento..."
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Categoria
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  >
                    <option value="produto">Produto</option>
                    <option value="tecnica_vendas">Técnica de Vendas</option>
                    <option value="atendimento">Atendimento</option>
                    <option value="sistema">Sistema</option>
                    <option value="compliance">Compliance</option>
                    <option value="desenvolvimento_pessoal">Desenvolvimento Pessoal</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Produto
                  </label>
                  <select
                    value={formData.product}
                    onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  >
                    <option value="">Todos</option>
                    {PRODUCTS.map(product => (
                      <option key={product} value={product}>{product}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Data do Treinamento
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.training_date}
                    onChange={(e) => setFormData({ ...formData, training_date: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Horário
                  </label>
                  <input
                    type="time"
                    value={formData.training_time}
                    onChange={(e) => setFormData({ ...formData, training_time: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Duração (horas)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formData.duration_hours}
                    onChange={(e) => setFormData({ ...formData, duration_hours: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'border border-gray-300'
                    }`}
                    placeholder="Ex: 2"
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Instrutor
                  </label>
                  <input
                    type="text"
                    value={formData.instructor_name}
                    onChange={(e) => setFormData({ ...formData, instructor_name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'border border-gray-300'
                    }`}
                    placeholder="Nome do instrutor"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_mandatory"
                  checked={formData.is_mandatory}
                  onChange={(e) => setFormData({ ...formData, is_mandatory: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor="is_mandatory"
                  className={`ml-2 text-sm ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}
                >
                  Treinamento obrigatório
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700'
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
                  {saving ? 'Salvando...' : 'Criar Treinamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailsModal && selectedTraining && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <div className="flex-1">
                <h2 className={`text-2xl font-bold mb-2 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>{selectedTraining.title}</h2>
                <div className="flex items-center gap-3 text-sm">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(selectedTraining.category)}`}>
                    {getCategoryLabel(selectedTraining.category)}
                  </span>
                  <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                    {new Date(selectedTraining.training_date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  {selectedTraining.duration_hours && (
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      {selectedTraining.duration_hours}h
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {(profile?.role === 'supervisor' || profile?.role === 'administrador' || profile?.role === 'qualidade') && (
                <div className={`p-4 rounded-lg mb-6 ${
                  theme === 'dark' ? 'bg-gray-700/50' : 'bg-blue-50'
                }`}>
                  <h3 className={`text-sm font-semibold mb-3 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>Editar Treinamento</h3>

                  <div className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Título *
                      </label>
                      <input
                        type="text"
                        value={editedTitle}
                        onChange={(e) => setEditedTitle(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white'
                            : 'border border-gray-300 bg-white'
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Descrição
                      </label>
                      <textarea
                        value={editedDescription}
                        onChange={(e) => setEditedDescription(e.target.value)}
                        rows={2}
                        className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'border border-gray-300 bg-white'
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Categoria
                        </label>
                        <select
                          value={editedCategory}
                          onChange={(e) => setEditedCategory(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            theme === 'dark'
                              ? 'bg-gray-600 border-gray-500 text-white'
                              : 'border border-gray-300 bg-white'
                          }`}
                        >
                          <option value="produto">Produto</option>
                          <option value="tecnica_vendas">Técnica de Vendas</option>
                          <option value="atendimento">Atendimento</option>
                          <option value="sistema">Sistema</option>
                          <option value="compliance">Compliance</option>
                          <option value="desenvolvimento_pessoal">Desenvolvimento Pessoal</option>
                        </select>
                      </div>

                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Produto
                        </label>
                        <select
                          value={editedProduct}
                          onChange={(e) => setEditedProduct(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            theme === 'dark'
                              ? 'bg-gray-600 border-gray-500 text-white'
                              : 'border border-gray-300 bg-white'
                          }`}
                        >
                          <option value="">Todos</option>
                          {PRODUCTS.map(product => (
                            <option key={product} value={product}>{product}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Data
                        </label>
                        <input
                          type="date"
                          value={editedDate}
                          onChange={(e) => setEditedDate(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            theme === 'dark'
                              ? 'bg-gray-600 border-gray-500 text-white'
                              : 'border border-gray-300 bg-white'
                          }`}
                        />
                      </div>

                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Horário
                        </label>
                        <input
                          type="time"
                          value={editedTime}
                          onChange={(e) => setEditedTime(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            theme === 'dark'
                              ? 'bg-gray-600 border-gray-500 text-white'
                              : 'border border-gray-300 bg-white'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Duração (horas)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={editedDuration}
                          onChange={(e) => setEditedDuration(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            theme === 'dark'
                              ? 'bg-gray-600 border-gray-500 text-white'
                              : 'border border-gray-300 bg-white'
                          }`}
                        />
                      </div>

                      <div>
                        <label className={`block text-sm font-medium mb-2 ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          Instrutor
                        </label>
                        <input
                          type="text"
                          value={editedInstructor}
                          onChange={(e) => setEditedInstructor(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            theme === 'dark'
                              ? 'bg-gray-600 border-gray-500 text-white'
                              : 'border border-gray-300 bg-white'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Status
                      </label>
                      <select
                        value={editedStatus}
                        onChange={(e) => setEditedStatus(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white'
                            : 'border border-gray-300 bg-white'
                        }`}
                      >
                        <option value="pendente">Pendente</option>
                        <option value="concluido">Concluído</option>
                      </select>
                    </div>

                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Observações
                      </label>
                      <textarea
                        value={editedObservations}
                        onChange={(e) => setEditedObservations(e.target.value)}
                        rows={3}
                        placeholder="Adicione observações sobre o treinamento..."
                        className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          theme === 'dark'
                            ? 'bg-gray-600 border-gray-500 text-white placeholder-gray-400'
                            : 'border border-gray-300 bg-white'
                        }`}
                      />
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="edit_is_mandatory"
                        checked={editedMandatory}
                        onChange={(e) => setEditedMandatory(e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <label
                        htmlFor="edit_is_mandatory"
                        className={`ml-2 text-sm ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}
                      >
                        Treinamento obrigatório
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className={`border-t pt-6 ${
                theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-lg font-semibold flex items-center gap-2 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    <Users className="w-5 h-5" />
                    Participantes ({consultants.filter(c => c.attended).length})
                  </h3>
                  {!showAllConsultants && consultants.length > 0 && (
                    <button
                      onClick={() => setShowAllConsultants(true)}
                      className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition-colors ${
                        theme === 'dark'
                          ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      <UserPlus className="w-4 h-4" />
                      Adicionar Participantes
                    </button>
                  )}
                </div>

                {loadingConsultants ? (
                  <div className="flex items-center justify-center py-12">
                    <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${
                      theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
                    }`}></div>
                  </div>
                ) : consultants.length === 0 ? (
                  <div className={`text-center py-8 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700/30' : 'bg-gray-50'
                  }`}>
                    <Users className={`w-12 h-12 mx-auto mb-3 ${
                      theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                    }`} />
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Nenhum colaborador encontrado no sistema
                    </p>
                  </div>
                ) : (
                  <>
                    {showAllConsultants && (
                      <div className="mb-4">
                        <div className="relative">
                          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`} />
                          <input
                            type="text"
                            placeholder="Buscar colaborador..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`w-full pl-10 pr-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                              theme === 'dark'
                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                                : 'border border-gray-300 bg-white'
                            }`}
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {(() => {
                        const filteredConsultants = showAllConsultants
                          ? consultants.filter(c =>
                              c.name.toLowerCase().includes(searchTerm.toLowerCase())
                            )
                          : consultants.filter(c => c.attended);

                        const sortedConsultants = [...filteredConsultants].sort((a, b) => {
                          if (a.attended === b.attended) {
                            return a.name.localeCompare(b.name);
                          }
                          return a.attended ? -1 : 1;
                        });

                        if (sortedConsultants.length === 0 && showAllConsultants) {
                          return (
                            <div className={`text-center py-6 rounded-lg ${
                              theme === 'dark' ? 'bg-gray-700/30' : 'bg-gray-50'
                            }`}>
                              <p className={`text-sm ${
                                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              }`}>
                                Nenhum colaborador encontrado com "{searchTerm}"
                              </p>
                            </div>
                          );
                        }

                        if (sortedConsultants.length === 0 && !showAllConsultants) {
                          return (
                            <div className={`text-center py-6 rounded-lg ${
                              theme === 'dark' ? 'bg-gray-700/30' : 'bg-gray-50'
                            }`}>
                              <p className={`text-sm ${
                                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              }`}>
                                Nenhum participante adicionado ainda
                              </p>
                            </div>
                          );
                        }

                        return sortedConsultants.map((consultant) => (
                          <div
                            key={consultant.id}
                            className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                              theme === 'dark'
                                ? 'bg-gray-700/50 hover:bg-gray-700'
                                : 'bg-gray-50 hover:bg-gray-100'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                                consultant.attended
                                  ? 'bg-green-500/20 text-green-400'
                                  : theme === 'dark'
                                    ? 'bg-gray-600 text-gray-400'
                                    : 'bg-gray-200 text-gray-600'
                              }`}>
                                {consultant.name.charAt(0).toUpperCase()}
                              </div>
                              <span className={`text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                                {consultant.name}
                              </span>
                            </div>
                            <button
                              onClick={() => handleToggleAttendance(consultant.id, consultant.attended)}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                                consultant.attended
                                  ? theme === 'dark'
                                    ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                                    : 'bg-green-50 text-green-700 hover:bg-green-100'
                                  : theme === 'dark'
                                    ? 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              }`}
                            >
                              {consultant.attended ? (
                                <>
                                  <CheckCircle className="w-4 h-4" />
                                  Presente
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-4 h-4" />
                                  Ausente
                                </>
                              )}
                            </button>
                          </div>
                        ));
                      })()}
                    </div>

                    {showAllConsultants && (
                      <button
                        onClick={() => {
                          setShowAllConsultants(false);
                          setSearchTerm('');
                        }}
                        className={`w-full mt-3 px-3 py-2 text-sm rounded-lg transition-colors ${
                          theme === 'dark'
                            ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        }`}
                      >
                        Mostrar apenas participantes
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className={`flex justify-between items-center gap-3 p-6 border-t ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              {(profile?.role === 'supervisor' || profile?.role === 'administrador' || profile?.role === 'qualidade') && (
                <button
                  onClick={() => {
                    if (confirm('Tem certeza que deseja excluir este treinamento? Esta ação não pode ser desfeita.')) {
                      handleDeleteTraining(selectedTraining.id);
                      setShowDetailsModal(false);
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'bg-red-900/30 hover:bg-red-900/50 text-red-400'
                      : 'bg-red-50 hover:bg-red-100 text-red-600'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir
                </button>
              )}

              <div className="flex gap-3 ml-auto">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                  }`}
                >
                  Fechar
                </button>

                {(profile?.role === 'supervisor' || profile?.role === 'administrador' || profile?.role === 'qualidade') && (
                  <button
                    onClick={handleSaveTraining}
                    disabled={savingTraining}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {savingTraining ? 'Salvando...' : 'Salvar'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
