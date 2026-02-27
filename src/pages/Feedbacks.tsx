import { useEffect, useState } from 'react';
import { MessageSquare, Plus, Search, Filter, X, Clock, CheckCircle, AlertTriangle, ClipboardCheck, AlertOctagon, Lightbulb, Upload, FileText, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { StatCard } from '../components/StatCard';
import { ExportButton } from '../components/ExportButton';
import { PRODUCTS } from '../constants/products';
import { useCollaborators } from '../hooks/useCollaborators';

interface QualityAudit {
  id: string;
  audit_date: string;
  score: number;
  status: string;
  consultant_name: string;
  auditor_name: string;
  call_reference: string | null;
  type: string;
  feedback: string;
  feedback_type?: string;
  positive_point?: string;
  improvement_point?: string;
  action_plan?: string;
  deadline?: string;
  month_year?: string;
  attachment_url?: string | null;
}

interface Consultant {
  id: string;
  full_name: string;
}

export function Feedbacks() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct, setSelectedProduct } = useProduct();
  const { collaborators, loading: loadingCollaborators } = useCollaborators({
    filterByProduct: selectedProduct || undefined,
    filterActive: true
  });
  const [audits, setAudits] = useState<QualityAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'feedback' | 'advertencia' | 'sugestao'>('feedback');
  const [myConsultantId, setMyConsultantId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    feedbacks: 0,
    advertencias: 0,
    sugestoes: 0
  });
  const [formData, setFormData] = useState({
    consultant_id: '',
    audit_date: new Date().toISOString().split('T')[0],
    score: '',
    call_reference: '',
    feedback: '',
    status: 'pendente',
    positive_point: '',
    improvement_point: '',
    action_plan: '',
    deadline: '',
    month_year: '',
    is_monthly: false,
    feedback_type: 'construtivo'
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<QualityAudit | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    if (collaborators.length > 0) {
      loadAudits();
      loadMyConsultantId();
    }
  }, [profile, selectedProduct, collaborators]);

  const loadMyConsultantId = async () => {
    if (!profile || profile.role !== 'consultor') return;

    const myCollaborator = collaborators.find(c => c.id === profile.id);
    if (myCollaborator?.consultant_id) {
      setMyConsultantId(myCollaborator.consultant_id);
    }
  };

  const loadAudits = async () => {
    if (!profile) return;

    try {
      let consultantIds: string[] | null = null;
      if (selectedProduct && collaborators.length > 0) {
        consultantIds = collaborators
          .filter(c => c.consultant_id)
          .map(c => c.consultant_id!);

        if (consultantIds.length === 0) {
          setAudits([]);
          setStats({ total: 0, feedbacks: 0, advertencias: 0, sugestoes: 0 });
          setLoading(false);
          return;
        }
      }

      let query = supabase
        .from('quality_audits')
        .select(`
          id,
          audit_date,
          score,
          status,
          call_reference,
          type,
          feedback,
          feedback_type,
          positive_point,
          improvement_point,
          action_plan,
          deadline,
          month_year,
          attachment_url,
          consultant_id,
          auditor_id
        `)
        .order('audit_date', { ascending: false })
        .limit(100);

      if (profile.role === 'consultor') {
        const myCollaborator = collaborators.find(c => c.id === profile.id);
        if (myCollaborator?.consultant_id) {
          query = query.eq('consultant_id', myCollaborator.consultant_id);
        }
      } else if (profile.role === 'avaliador') {
        query = query.eq('auditor_id', profile.id);
      }

      if (consultantIds) {
        query = query.in('consultant_id', consultantIds);
      }

      const { data, error } = await query;

      if (error) throw error;

      const formattedAudits = data?.map((audit: any) => {
        const consultant = collaborators.find(c => c.consultant_id === audit.consultant_id);
        const auditor = collaborators.find(c => c.id === audit.auditor_id);

        return {
          id: audit.id,
          audit_date: audit.audit_date,
          score: audit.score,
          status: audit.status,
          consultant_name: consultant?.full_name || 'Desconhecido',
          auditor_name: auditor?.full_name || 'Sistema',
          call_reference: audit.call_reference,
          type: audit.type || 'feedback',
          feedback: audit.feedback || '',
          feedback_type: audit.feedback_type,
          positive_point: audit.positive_point,
          improvement_point: audit.improvement_point,
          action_plan: audit.action_plan,
          deadline: audit.deadline,
          month_year: audit.month_year,
          attachment_url: audit.attachment_url,
        };
      }).filter((audit: any) => audit.consultant_name !== 'Desconhecido') || [];

      setAudits(formattedAudits);

      const feedbacks = formattedAudits.filter(a => a.type === 'feedback').length;
      const advertencias = formattedAudits.filter(a => a.type === 'advertencia').length;
      const sugestoes = formattedAudits.filter(a => a.type === 'sugestao').length;

      setStats({
        total: formattedAudits.length,
        feedbacks,
        advertencias,
        sugestoes
      });
    } catch (error) {
      console.error('Error loading audits:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAudits = audits.filter((audit) => {
    const matchesSearch = audit.consultant_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.auditor_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'todos' || audit.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getScoreColor = (score: number) => {
    if (score >= 9) return 'text-green-700 bg-green-50';
    if (score >= 7) return 'text-blue-700 bg-blue-50';
    if (score >= 5) return 'text-orange-700 bg-orange-50';
    return 'text-red-700 bg-red-50';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pendente: 'Pendente',
      em_analise: 'Em Análise',
      concluido: 'Concluído',
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      feedback: 'Feedback',
      advertencia: 'Advertência',
      sugestao: 'Sugestão',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type: string) => {
    if (type === 'advertencia') return 'bg-red-500/10 text-red-600';
    if (type === 'sugestao') return 'bg-blue-500/10 text-blue-600';
    return 'bg-green-500/10 text-green-600';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        alert('Arquivo muito grande. Tamanho máximo: 10MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    try {
      let attachmentUrl = null;

      if (selectedFile) {
        setUploadingFile(true);
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `feedbacks/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, selectedFile);

        if (uploadError) {
          console.error('Error uploading file:', uploadError);
          alert('Erro ao fazer upload do arquivo. Continuando sem anexo.');
        } else {
          const { data: urlData } = supabase.storage
            .from('documents')
            .getPublicUrl(filePath);
          attachmentUrl = urlData.publicUrl;
        }
        setUploadingFile(false);
      }

      const insertData: any = {
        type: modalType,
        audit_date: formData.audit_date,
        call_reference: formData.call_reference || null,
        feedback: formData.feedback,
        status: formData.status,
        attachment_url: attachmentUrl,
        feedback_type: modalType === 'feedback' ? formData.feedback_type : null
      };

      if (formData.is_monthly && modalType === 'feedback') {
        const [year, month] = formData.audit_date.split('-');
        insertData.month_year = `${year}-${month}`;
        insertData.positive_point = formData.positive_point || null;
        insertData.improvement_point = formData.improvement_point || null;
        insertData.action_plan = formData.action_plan || null;
        insertData.deadline = formData.deadline || null;
      }

      if (modalType === 'sugestao') {
        insertData.consultant_id = myConsultantId;
        insertData.auditor_id = profile.id;
        insertData.score = 0;
      } else if (modalType === 'feedback') {
        insertData.consultant_id = formData.consultant_id;
        insertData.auditor_id = profile.id;
        insertData.score = 0;
      } else if (modalType === 'advertencia') {
        insertData.consultant_id = formData.consultant_id;
        insertData.auditor_id = profile.id;
        insertData.score = 0;
      }

      const { data: insertResult, error } = await supabase.from('quality_audits').insert(insertData).select();

      if (error) {
        console.error('Erro detalhado ao inserir:', JSON.stringify(error, null, 2));
        alert(`Erro ao criar feedback: ${error.message || 'Erro de permissão'}`);
        throw error;
      }

      console.log('Registro criado com sucesso:', insertResult);

      setShowModal(false);
      setSelectedFile(null);
      setFormData({
        consultant_id: '',
        audit_date: new Date().toISOString().split('T')[0],
        score: '',
        call_reference: '',
        feedback: '',
        status: 'pendente',
        positive_point: '',
        improvement_point: '',
        action_plan: '',
        deadline: '',
        month_year: '',
        is_monthly: false,
        feedback_type: 'construtivo'
      });
      loadAudits();
    } catch (error) {
      console.error('Error creating audit:', error);
      alert('Erro ao criar registro. Tente novamente.');
    } finally {
      setSaving(false);
      setUploadingFile(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAudit) return;

    const confirmDelete = confirm(
      `Tem certeza que deseja excluir este ${
        selectedAudit.type === 'feedback' ? 'feedback' :
        selectedAudit.type === 'advertencia' ? 'advertência' :
        'sugestão'
      }? Esta ação não pode ser desfeita.`
    );

    if (!confirmDelete) return;

    try {
      const { error } = await supabase
        .from('quality_audits')
        .delete()
        .eq('id', selectedAudit.id);

      if (error) throw error;

      setShowDetailsModal(false);
      setSelectedAudit(null);
      loadAudits();
    } catch (error) {
      console.error('Error deleting audit:', error);
      alert('Erro ao excluir registro. Tente novamente.');
    }
  };

  const openModal = (type: 'feedback' | 'advertencia' | 'sugestao') => {
    setModalType(type);
    setShowModal(true);
  };

  const getModalTitle = () => {
    if (modalType === 'advertencia') return 'Nova Advertência';
    if (modalType === 'sugestao') return 'Nova Sugestão';
    return 'Novo Feedback';
  };

  const exportData = filteredAudits.map(audit => ({
    'Data': new Date(audit.audit_date).toLocaleDateString('pt-BR'),
    'Tipo': getTypeLabel(audit.type),
    'Consultor': audit.consultant_name,
    'Avaliador': audit.auditor_name,
    'Nota': audit.score,
    'Status': getStatusLabel(audit.status),
    'Referência': audit.call_reference || '-',
    'Feedback': audit.feedback
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Feedbacks e Comunicações</h1>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
            Avaliações, advertências e sugestões
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-gray-800 text-white border border-cyan-500/20 hover:border-cyan-500/40'
                : 'bg-white text-gray-700 border border-gray-300 hover:border-gray-400'
            }`}
          >
            <option value="">Todos os Produtos</option>
            {PRODUCTS.map(product => (
              <option key={product} value={product}>{product}</option>
            ))}
          </select>

          <ExportButton
            data={exportData}
            filename="feedbacks"
            sheetName="Feedbacks"
          />
          {(profile?.role === 'avaliador' || profile?.role === 'supervisor' || profile?.role === 'administrador') && (
            <>
              <button
                onClick={() => openModal('feedback')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Novo Feedback
              </button>
              <button
                onClick={() => openModal('advertencia')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
              >
                <AlertOctagon className="w-4 h-4" />
                Advertência
              </button>
            </>
          )}
          {profile?.role === 'consultor' && (
            <button
              onClick={() => openModal('sugestao')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Lightbulb className="w-4 h-4" />
              Fazer Sugestão
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total"
          value={stats.total}
          icon={MessageSquare}
          color="blue"
        />
        <StatCard
          title="Feedbacks"
          value={stats.feedbacks}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Advertências"
          value={stats.advertencias}
          icon={AlertOctagon}
          color="red"
        />
        <StatCard
          title="Sugestões"
          value={stats.sugestoes}
          icon={Lightbulb}
          color="purple"
        />
      </div>

      <div className={`rounded-xl shadow-sm p-6 ${
        theme === 'dark'
          ? 'bg-gray-800 border border-cyan-500/20'
          : 'bg-white border border-gray-200'
      }`}>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`} />
            <input
              type="text"
              placeholder="Buscar por consultor ou avaliador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'border border-gray-300'
              }`}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={`px-4 py-2 rounded-lg ${
              theme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'border border-gray-300'
            }`}
          >
            <option value="todos">Todos os Tipos</option>
            <option value="feedback">Feedbacks</option>
            <option value="advertencia">Advertências</option>
            <option value="sugestao">Sugestões</option>
          </select>
        </div>

        {(loading || loadingCollaborators) ? (
          <div className="flex items-center justify-center h-64">
            <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
              theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
            }`}></div>
          </div>
        ) : filteredAudits.length === 0 ? (
          <div className="text-center py-12">
            <ClipboardCheck className={`w-12 h-12 mx-auto mb-4 ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
            }`} />
            <h3 className={`text-lg font-medium mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>Nenhum registro encontrado</h3>
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
              {profile?.role === 'consultor'
                ? 'Você ainda não possui feedbacks registrados.'
                : 'Comece criando um novo feedback ou advertência.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`border-b ${
                  theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                }`}>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Tipo</th>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Data</th>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Consultor</th>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Responsável</th>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Nota</th>
                  <th className={`text-left py-3 px-4 text-sm font-semibold ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>Mensagem</th>
                </tr>
              </thead>
              <tbody>
                {filteredAudits.map((audit) => (
                  <tr
                    key={audit.id}
                    onClick={() => {
                      setSelectedAudit(audit);
                      setShowDetailsModal(true);
                    }}
                    className={`border-b cursor-pointer ${
                      theme === 'dark'
                        ? 'border-gray-700 hover:bg-gray-700'
                        : 'border-gray-100 hover:bg-gray-50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(audit.type)}`}>
                        {audit.type === 'advertencia' && <AlertOctagon className="w-3 h-3" />}
                        {audit.type === 'sugestao' && <Lightbulb className="w-3 h-3" />}
                        {audit.type === 'feedback' && <MessageSquare className="w-3 h-3" />}
                        {getTypeLabel(audit.type)}
                      </span>
                    </td>
                    <td className={`py-3 px-4 text-sm ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {new Date(audit.audit_date).toLocaleDateString('pt-BR')}
                    </td>
                    <td className={`py-3 px-4 text-sm ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{audit.consultant_name}</td>
                    <td className={`py-3 px-4 text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>{audit.auditor_name}</td>
                    <td className="py-3 px-4">
                      {audit.type !== 'sugestao' && audit.score > 0 ? (
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(audit.score)}`}>
                          {audit.score.toFixed(1)}
                        </span>
                      ) : (
                        <span className={`text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>-</span>
                      )}
                    </td>
                    <td className={`py-3 px-4 text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      <div className="max-w-xs truncate">
                        {audit.feedback || '-'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>{getModalTitle()}</h2>
              <button
                onClick={() => setShowModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {modalType !== 'sugestao' && (
                <>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Consultor
                    </label>
                    <select
                      required
                      value={formData.consultant_id}
                      onChange={(e) => setFormData({ ...formData, consultant_id: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white'
                          : 'border border-gray-300'
                      }`}
                    >
                      <option value="">Selecione um consultor</option>
                      {collaborators
                        .filter(c => c.consultant_id)
                        .map((collaborator) => (
                          <option key={collaborator.consultant_id} value={collaborator.consultant_id}>
                            {collaborator.full_name}
                          </option>
                        ))}
                    </select>
                  </div>

                  {modalType === 'feedback' && (
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        Tipo de Feedback
                      </label>
                      <select
                        required
                        value={formData.feedback_type}
                        onChange={(e) => setFormData({ ...formData, feedback_type: e.target.value })}
                        className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          theme === 'dark'
                            ? 'bg-gray-700 border-gray-600 text-white'
                            : 'border border-gray-300'
                        }`}
                      >
                        <option value="construtivo">Construtivo</option>
                        <option value="corretivo">Corretivo</option>
                        <option value="rotina">Rotina</option>
                      </select>
                    </div>
                  )}
                </>
              )}

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data
                </label>
                <input
                  type="date"
                  required
                  value={formData.audit_date}
                  onChange={(e) => setFormData({ ...formData, audit_date: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'border border-gray-300'
                  }`}
                />
              </div>

              {modalType === 'feedback' && (
                <div className={`p-4 rounded-lg border ${
                  theme === 'dark'
                    ? 'bg-gray-700/50 border-cyan-500/30'
                    : 'bg-blue-50 border-blue-200'
                }`}>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_monthly}
                      onChange={(e) => setFormData({ ...formData, is_monthly: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-cyan-300' : 'text-blue-900'
                    }`}>
                      Feedback Mensal Estruturado
                    </span>
                  </label>
                  <p className={`text-xs mt-1 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-blue-700'
                  }`}>
                    Marque esta opção para registrar o feedback mensal obrigatório com campos estruturados
                  </p>
                </div>
              )}

              {formData.is_monthly && modalType === 'feedback' ? (
                <>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Ponto Positivo
                    </label>
                    <textarea
                      required
                      value={formData.positive_point}
                      onChange={(e) => setFormData({ ...formData, positive_point: e.target.value })}
                      rows={3}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                          : 'border border-gray-300'
                      }`}
                      placeholder="Descreva os pontos positivos do desempenho..."
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Ponto de Melhoria
                    </label>
                    <textarea
                      required
                      value={formData.improvement_point}
                      onChange={(e) => setFormData({ ...formData, improvement_point: e.target.value })}
                      rows={3}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                          : 'border border-gray-300'
                      }`}
                      placeholder="Descreva os pontos que precisam ser melhorados..."
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Plano de Ação
                    </label>
                    <textarea
                      required
                      value={formData.action_plan}
                      onChange={(e) => setFormData({ ...formData, action_plan: e.target.value })}
                      rows={3}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                          : 'border border-gray-300'
                      }`}
                      placeholder="Descreva as ações necessárias para melhoria..."
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Prazo
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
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
                      Observações Gerais (opcional)
                    </label>
                    <textarea
                      value={formData.feedback}
                      onChange={(e) => setFormData({ ...formData, feedback: e.target.value })}
                      rows={2}
                      className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                          : 'border border-gray-300'
                      }`}
                      placeholder="Comentários adicionais..."
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {modalType === 'advertencia' ? 'Motivo da Advertência' :
                     modalType === 'sugestao' ? 'Sua Sugestão' :
                     'Feedback'}
                  </label>
                  <textarea
                    required
                    value={formData.feedback}
                    onChange={(e) => setFormData({ ...formData, feedback: e.target.value })}
                    rows={5}
                    className={`w-full px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                        : 'border border-gray-300'
                    }`}
                    placeholder={
                      modalType === 'advertencia' ? 'Descreva o motivo da advertência...' :
                      modalType === 'sugestao' ? 'Descreva sua sugestão de melhoria...' :
                      'Descreva os pontos positivos e pontos de melhoria...'
                    }
                  />
                </div>
              )}

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Anexar Arquivo (opcional)
                </label>
                <div className={`relative border-2 border-dashed rounded-lg p-4 transition-colors ${
                  theme === 'dark'
                    ? 'border-gray-600 hover:border-cyan-500 bg-gray-700/30'
                    : 'border-gray-300 hover:border-blue-400 bg-gray-50'
                }`}>
                  <input
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="text-center">
                    {selectedFile ? (
                      <div className="flex items-center justify-center gap-2">
                        <FileText className={`w-5 h-5 ${
                          theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                        }`} />
                        <span className={`text-sm ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {selectedFile.name}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFile(null);
                          }}
                          className={`p-1 rounded transition-colors ${
                            theme === 'dark'
                              ? 'hover:bg-red-900/30 text-red-400'
                              : 'hover:bg-red-50 text-red-600'
                          }`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload className={`w-8 h-8 mx-auto mb-2 ${
                          theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                        }`} />
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          Clique ou arraste um arquivo aqui
                        </p>
                        <p className={`text-xs mt-1 ${
                          theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                        }`}>
                          PDF, DOC, TXT, JPG, PNG (máx. 10MB)
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'border border-gray-600 hover:bg-gray-700 text-white'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingFile}
                  className={`px-4 py-2 rounded-lg transition-colors disabled:opacity-50 ${
                    modalType === 'advertencia'
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : modalType === 'sugestao'
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  {uploadingFile ? 'Enviando arquivo...' :
                   saving ? 'Salvando...' :
                   modalType === 'advertencia' ? 'Registrar Advertência' :
                   modalType === 'sugestao' ? 'Enviar Sugestão' :
                   'Criar Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailsModal && selectedAudit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`flex items-center justify-between p-6 ${
              theme === 'dark' ? 'border-b border-gray-700' : 'border-b border-gray-200'
            }`}>
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium ${getTypeColor(selectedAudit.type)}`}>
                  {selectedAudit.type === 'advertencia' && <AlertOctagon className="w-4 h-4" />}
                  {selectedAudit.type === 'sugestao' && <Lightbulb className="w-4 h-4" />}
                  {selectedAudit.type === 'feedback' && <MessageSquare className="w-4 h-4" />}
                  {getTypeLabel(selectedAudit.type)}
                </span>
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Detalhes</h2>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className={theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Consultor
                  </label>
                  <p className={`text-base ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{selectedAudit.consultant_name}</p>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Responsável
                  </label>
                  <p className={`text-base ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{selectedAudit.auditor_name}</p>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Data
                  </label>
                  <p className={`text-base ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{new Date(selectedAudit.audit_date).toLocaleDateString('pt-BR')}</p>
                </div>

                {selectedAudit.call_reference && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Referência
                    </label>
                    <p className={`text-base ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{selectedAudit.call_reference}</p>
                  </div>
                )}

                {selectedAudit.type !== 'sugestao' && selectedAudit.score > 0 && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Nota
                    </label>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(selectedAudit.score)}`}>
                      {selectedAudit.score.toFixed(1)}
                    </span>
                  </div>
                )}

                {selectedAudit.feedback_type && (
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Tipo de Feedback
                    </label>
                    <p className={`text-base capitalize ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{selectedAudit.feedback_type}</p>
                  </div>
                )}
              </div>

              {selectedAudit.month_year && (
                <div className={`p-4 rounded-lg ${
                  theme === 'dark' ? 'bg-cyan-500/10 border border-cyan-500/30' : 'bg-blue-50 border border-blue-200'
                }`}>
                  <p className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-cyan-300' : 'text-blue-900'
                  }`}>
                    Feedback Mensal Estruturado
                  </p>
                </div>
              )}

              {selectedAudit.positive_point && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Ponto Positivo
                  </label>
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <p className={`text-base whitespace-pre-wrap ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{selectedAudit.positive_point}</p>
                  </div>
                </div>
              )}

              {selectedAudit.improvement_point && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Ponto de Melhoria
                  </label>
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <p className={`text-base whitespace-pre-wrap ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{selectedAudit.improvement_point}</p>
                  </div>
                </div>
              )}

              {selectedAudit.action_plan && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Plano de Ação
                  </label>
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <p className={`text-base whitespace-pre-wrap ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{selectedAudit.action_plan}</p>
                  </div>
                </div>
              )}

              {selectedAudit.deadline && (
                <div>
                  <label className={`block text-sm font-medium mb-1 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Prazo
                  </label>
                  <p className={`text-base ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{new Date(selectedAudit.deadline).toLocaleDateString('pt-BR')}</p>
                </div>
              )}

              {selectedAudit.feedback && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {selectedAudit.type === 'advertencia' ? 'Motivo da Advertência' :
                     selectedAudit.type === 'sugestao' ? 'Sugestão' :
                     selectedAudit.month_year ? 'Observações Gerais' :
                     'Feedback'}
                  </label>
                  <div className={`p-4 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <p className={`text-base whitespace-pre-wrap ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>{selectedAudit.feedback}</p>
                  </div>
                </div>
              )}

              {selectedAudit.attachment_url && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Arquivo Anexado
                  </label>
                  <a
                    href={selectedAudit.attachment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-4 py-3 rounded-lg transition-colors ${
                      theme === 'dark'
                        ? 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200'
                    }`}
                  >
                    <FileText className="w-5 h-5" />
                    <span className="font-medium">Visualizar Arquivo</span>
                  </a>
                </div>
              )}

              <div className="flex justify-between items-center pt-4">
                {profile?.role === 'administrador' && (
                  <button
                    onClick={handleDelete}
                    className={`inline-flex items-center gap-2 px-6 py-2 rounded-lg transition-colors ${
                      theme === 'dark'
                        ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-200'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir
                  </button>
                )}
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className={`px-6 py-2 rounded-lg transition-colors ml-auto ${
                    theme === 'dark'
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                  }`}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
