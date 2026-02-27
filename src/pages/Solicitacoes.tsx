import { useEffect, useState } from 'react';
import { FileText, Plus, X, AlertCircle, Clock, CheckCircle, XCircle, Loader } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { ExportButton } from '../components/ExportButton';

interface SupervisorRequest {
  id: string;
  supervisor_id: string;
  request_type: 'mentoria' | 'treinamento' | 'sugestao' | 'observacao';
  title: string;
  description: string;
  priority: 'baixa' | 'media' | 'alta';
  status: 'pendente' | 'em_analise' | 'aprovada' | 'rejeitada' | 'concluida';
  target_area: string | null;
  requestor_name: string | null;
  requestor_department: string | null;
  responded_by: string | null;
  responded_by_name: string | null;
  response_notes: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

const requestTypeLabels = {
  mentoria: 'Mentoria',
  treinamento: 'Treinamento',
  sugestao: 'Sugestão',
  observacao: 'Observação'
};

const priorityLabels = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta'
};

const statusLabels = {
  pendente: 'Pendente',
  em_analise: 'Em Análise',
  aprovada: 'Aprovada',
  rejeitada: 'Rejeitada',
  concluida: 'Concluída'
};

export function Solicitacoes() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const [requests, setRequests] = useState<SupervisorRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    request_type: 'sugestao' as SupervisorRequest['request_type'],
    title: '',
    description: '',
    priority: 'media' as SupervisorRequest['priority'],
    target_area: '',
    requestor_name: '',
    requestor_department: ''
  });

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('supervisor_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;

    try {
      setSaving(true);
      const { error } = await supabase
        .from('supervisor_requests')
        .insert({
          supervisor_id: profile.id,
          request_type: formData.request_type,
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          target_area: formData.target_area || null,
          requestor_name: formData.requestor_name || profile.full_name || profile.email,
          requestor_department: formData.requestor_department || null,
          status: 'pendente'
        });

      if (error) throw error;

      setShowForm(false);
      setFormData({
        request_type: 'sugestao',
        title: '',
        description: '',
        priority: 'media',
        target_area: '',
        requestor_name: '',
        requestor_department: ''
      });
      fetchRequests();
    } catch (error) {
      console.error('Erro ao criar solicitação:', error);
      alert('Erro ao criar solicitação');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta solicitação?')) return;

    try {
      const { error } = await supabase
        .from('supervisor_requests')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchRequests();
    } catch (error) {
      console.error('Erro ao excluir solicitação:', error);
      alert('Erro ao excluir solicitação');
    }
  };

  const handleStatusChange = async (id: string, newStatus: SupervisorRequest['status']) => {
    try {
      const { error } = await supabase
        .from('supervisor_requests')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      fetchRequests();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      alert('Erro ao atualizar status');
    }
  };

  const handleApprove = async (id: string) => {
    const notes = prompt('Adicione uma observação (opcional):');
    if (notes === null) return; // User cancelled

    try {
      const { error } = await supabase
        .from('supervisor_requests')
        .update({
          status: 'aprovada',
          responded_by: profile?.id,
          responded_by_name: profile?.full_name || profile?.email,
          response_notes: notes || null,
          responded_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      fetchRequests();
    } catch (error) {
      console.error('Erro ao aprovar solicitação:', error);
      alert('Erro ao aprovar solicitação');
    }
  };

  const handleReject = async (id: string) => {
    const notes = prompt('Motivo da rejeição (obrigatório):');
    if (!notes || notes.trim() === '') {
      alert('Por favor, informe o motivo da rejeição');
      return;
    }

    try {
      const { error } = await supabase
        .from('supervisor_requests')
        .update({
          status: 'rejeitada',
          responded_by: profile?.id,
          responded_by_name: profile?.full_name || profile?.email,
          response_notes: notes,
          responded_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      fetchRequests();
    } catch (error) {
      console.error('Erro ao rejeitar solicitação:', error);
      alert('Erro ao rejeitar solicitação');
    }
  };

  const getStatusIcon = (status: SupervisorRequest['status']) => {
    switch (status) {
      case 'pendente':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'em_analise':
        return <Loader className="w-5 h-5 text-blue-500" />;
      case 'aprovada':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'rejeitada':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'concluida':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
    }
  };

  const getPriorityColor = (priority: SupervisorRequest['priority']) => {
    switch (priority) {
      case 'baixa':
        return theme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-700';
      case 'media':
        return theme === 'dark' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700';
      case 'alta':
        return theme === 'dark' ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700';
    }
  };

  const exportData = requests.map(request => ({
    'Tipo': requestTypeLabels[request.request_type],
    'Título': request.title,
    'Descrição': request.description,
    'Prioridade': priorityLabels[request.priority],
    'Status': statusLabels[request.status],
    'Área Alvo': request.target_area || '-',
    'Data de Criação': new Date(request.created_at).toLocaleDateString('pt-BR'),
    'Última Atualização': new Date(request.updated_at).toLocaleDateString('pt-BR')
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>Solicitações</h1>
          <p className={`mt-2 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Solicite mentorias, treinamentos ou envie sugestões para o setor
          </p>
        </div>
        <div className="flex gap-2">
          <ExportButton
            data={exportData}
            filename="solicitacoes"
            sheetName="Solicitações"
          />
          <button
            onClick={() => setShowForm(true)}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg font-medium transition-all ${
              theme === 'dark'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:shadow-lg hover:shadow-cyan-500/25'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <Plus className="w-3 h-3" />
            Nova Solicitação
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`w-full max-w-2xl rounded-xl shadow-xl max-h-[90vh] overflow-y-auto ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white'
          }`}>
            <div className={`sticky top-0 flex items-center justify-between p-6 ${
              theme === 'dark'
                ? 'bg-gray-800 border-b border-cyan-500/20'
                : 'bg-white border-b border-gray-200'
            }`}>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>Nova Solicitação</h2>
              <button
                onClick={() => setShowForm(false)}
                className={`transition-colors ${
                  theme === 'dark' ? 'text-gray-400 hover:text-cyan-400' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Tipo de Solicitação *
                </label>
                <select
                  value={formData.request_type}
                  onChange={(e) => setFormData({ ...formData, request_type: e.target.value as SupervisorRequest['request_type'] })}
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                  required
                >
                  {Object.entries(requestTypeLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Seu Nome *
                </label>
                <input
                  type="text"
                  value={formData.requestor_name}
                  onChange={(e) => setFormData({ ...formData, requestor_name: e.target.value })}
                  placeholder={profile?.full_name || profile?.email || 'Digite seu nome'}
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Seu Departamento/Setor *
                </label>
                <input
                  type="text"
                  value={formData.requestor_department}
                  onChange={(e) => setFormData({ ...formData, requestor_department: e.target.value })}
                  placeholder="Ex: Vendas, Suporte, RH..."
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Título *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Descrição *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                  required
                />
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Prioridade *
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as SupervisorRequest['priority'] })}
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                  required
                >
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Área Alvo (Opcional)
                </label>
                <input
                  type="text"
                  value={formData.target_area}
                  onChange={(e) => setFormData({ ...formData, target_area: e.target.value })}
                  placeholder="Ex: Vendas, Suporte, Operações..."
                  className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-900 border-cyan-500/20 text-white focus:border-cyan-500'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    theme === 'dark' ? 'focus:ring-cyan-500' : 'focus:ring-blue-500'
                  }`}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className={`flex-1 py-1 px-2 text-xs rounded-lg font-medium transition-all ${
                    theme === 'dark'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:shadow-lg hover:shadow-cyan-500/25 disabled:opacity-50'
                      : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50'
                  }`}
                >
                  {saving ? 'Salvando...' : 'Criar Solicitação'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className={`px-2 py-1 text-xs rounded-lg font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 ${
            theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
          }`}></div>
        </div>
      ) : requests.length === 0 ? (
        <div className={`text-center py-12 rounded-xl ${
          theme === 'dark'
            ? 'bg-gray-800 border border-cyan-500/20'
            : 'bg-white border border-gray-200'
        }`}>
          <FileText className={`w-12 h-12 mx-auto mb-4 ${
            theme === 'dark' ? 'text-gray-600' : 'text-gray-400'
          }`} />
          <p className={`text-lg font-medium ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Nenhuma solicitação encontrada
          </p>
          <p className={`mt-2 ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
          }`}>
            Crie sua primeira solicitação clicando no botão acima
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <div
              key={request.id}
              className={`rounded-xl p-6 transition-all hover:shadow-lg ${
                theme === 'dark'
                  ? 'bg-gray-800 border border-cyan-500/20 hover:border-cyan-500/40'
                  : 'bg-white border border-gray-200 hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(request.status)}
                    <h3 className={`text-lg font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      {request.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      theme === 'dark'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {requestTypeLabels[request.request_type]}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityColor(request.priority)}`}>
                      {priorityLabels[request.priority]}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-gray-300'
                        : 'bg-gray-200 text-gray-700'
                    }`}>
                      {statusLabels[request.status]}
                    </span>
                    {request.target_area && (
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        theme === 'dark'
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'bg-cyan-100 text-cyan-700'
                      }`}>
                        {request.target_area}
                      </span>
                    )}
                  </div>

                  {(request.requestor_name || request.requestor_department) && (
                    <div className={`mb-3 text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {request.requestor_name && (
                        <div>
                          <span className="font-semibold">Solicitante:</span> {request.requestor_name}
                        </div>
                      )}
                      {request.requestor_department && (
                        <div>
                          <span className="font-semibold">Departamento:</span> {request.requestor_department}
                        </div>
                      )}
                    </div>
                  )}

                  <p className={`mb-4 ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    {request.description}
                  </p>

                  {request.response_notes && (
                    <div className={`mb-4 p-3 rounded-lg ${
                      theme === 'dark' ? 'bg-gray-900/50 border border-cyan-500/20' : 'bg-gray-50 border border-gray-200'
                    }`}>
                      <div className={`text-xs font-semibold mb-1 ${
                        theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                      }`}>
                        {request.status === 'rejeitada' ? 'Motivo da Rejeição:' : 'Observações:'}
                      </div>
                      <div className={`text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {request.response_notes}
                      </div>
                      {request.responded_by_name && (
                        <div className={`text-xs mt-2 ${
                          theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                        }`}>
                          Por {request.responded_by_name} em {new Date(request.responded_at!).toLocaleDateString('pt-BR')} às{' '}
                          {new Date(request.responded_at!).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className={`text-sm ${
                    theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                  }`}>
                    Criado em {new Date(request.created_at).toLocaleDateString('pt-BR')} às{' '}
                    {new Date(request.created_at).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>

                <div className="flex gap-2 ml-4">
                  {profile?.role === 'administrador' && (request.status === 'pendente' || request.status === 'em_analise') && (
                    <>
                      <button
                        onClick={() => handleApprove(request.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          theme === 'dark'
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/20'
                            : 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-200'
                        }`}
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleReject(request.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          theme === 'dark'
                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/20'
                            : 'bg-red-100 text-red-700 hover:bg-red-200 border border-red-200'
                        }`}
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  {profile?.role === 'administrador' && request.status !== 'pendente' && request.status !== 'em_analise' && (
                    <select
                      value={request.status}
                      onChange={(e) => handleStatusChange(request.id, e.target.value as SupervisorRequest['status'])}
                      className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                        theme === 'dark'
                          ? 'bg-gray-700 text-white border border-cyan-500/20'
                          : 'bg-gray-100 text-gray-700 border border-gray-300'
                      }`}
                    >
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  )}

                  {request.supervisor_id === profile?.id && request.status === 'pendente' && (
                    <button
                      onClick={() => handleDelete(request.id)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        theme === 'dark'
                          ? 'text-red-400 hover:bg-red-500/20'
                          : 'text-red-600 hover:bg-red-50'
                      }`}
                      title="Excluir solicitação"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
