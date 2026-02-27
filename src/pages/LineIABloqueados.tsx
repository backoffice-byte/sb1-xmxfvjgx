import { useState, useEffect } from 'react';
import { ShieldAlert, Unlock, Eye, Download, Filter, AlertTriangle, CheckCircle, XCircle, History } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface BlockedLead {
  id: string;
  lead_name: string;
  phone: string;
  email: string;
  block_reason: string;
  rule_applied: string;
  blocked_at: string;
  origin: string;
  details: string;
}

export default function LineIABloqueados() {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [blockedLeads, setBlockedLeads] = useState<BlockedLead[]>([]);
  const [selectedLead, setSelectedLead] = useState<BlockedLead | null>(null);
  const [showUnblockModal, setShowUnblockModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');
  const [processingUnlock, setProcessingUnlock] = useState(false);

  const [filters, setFilters] = useState(() => {
    const saved = sessionStorage.getItem('lineIA_bloqueados_filters');
    return saved ? JSON.parse(saved) : {
      startDate: '',
      endDate: '',
      blockReason: '',
      origin: ''
    };
  });

  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    sessionStorage.setItem('lineIA_bloqueados_filters', JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    loadBlockedLeads();
  }, []);

  const loadBlockedLeads = async () => {
    setLoading(true);
    setTimeout(() => {
      const mockLeads: BlockedLead[] = [
        {
          id: '1',
          lead_name: 'João Silva',
          phone: '11999999999',
          email: 'joao@email.com',
          block_reason: 'Telefone duplicado',
          rule_applied: 'REGRA_001: Bloquear leads com telefone duplicado',
          blocked_at: new Date().toISOString(),
          origin: 'Importação CSV',
          details: 'Lead já existe no sistema com o mesmo número de telefone'
        },
        {
          id: '2',
          lead_name: 'Maria Santos',
          phone: '11988888888',
          email: 'maria@email.com',
          block_reason: 'Email inválido',
          rule_applied: 'REGRA_002: Bloquear leads com email inválido',
          blocked_at: new Date(Date.now() - 3600000).toISOString(),
          origin: 'Importação CSV',
          details: 'Email não passa na validação de formato'
        },
        {
          id: '3',
          lead_name: 'Pedro Costa',
          phone: '11977777777',
          email: 'pedro@email.com',
          block_reason: 'Dados incompletos',
          rule_applied: 'REGRA_003: Bloquear leads com campos obrigatórios vazios',
          blocked_at: new Date(Date.now() - 7200000).toISOString(),
          origin: 'API Externa',
          details: 'Faltam campos: Nome completo, CPF'
        }
      ];
      setBlockedLeads(mockLeads);
      setLastUpdate(new Date());
      setLoading(false);
    }, 500);
  };

  const applyFilters = () => {
    loadBlockedLeads();
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      blockReason: '',
      origin: ''
    });
  };

  const handleUnblockClick = (lead: BlockedLead) => {
    setSelectedLead(lead);
    setShowUnblockModal(true);
    setUnlockReason('');
  };

  const handleDetailsClick = (lead: BlockedLead) => {
    setSelectedLead(lead);
    setShowDetailsModal(true);
  };

  const confirmUnblock = async () => {
    if (!unlockReason.trim()) {
      alert('Por favor, informe o motivo do desbloqueio');
      return;
    }

    setProcessingUnlock(true);
    setTimeout(() => {
      setBlockedLeads(prev => prev.filter(l => l.id !== selectedLead?.id));
      setProcessingUnlock(false);
      setShowUnblockModal(false);
      setSelectedLead(null);
      setUnlockReason('');
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-3">
            <ShieldAlert className={`w-6 h-6 ${
              theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
            }`} />
            <div>
              <h1 className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Leads Bloqueados
              </h1>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Controle e auditoria de leads bloqueados pelas regras automáticas
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-xs ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Última atualização
            </div>
            <div className={`text-sm font-medium ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              {lastUpdate.toLocaleString('pt-BR')}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`rounded-lg border p-4 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Total Bloqueados
              </p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {blockedLeads.length}
              </p>
            </div>
            <ShieldAlert className={`w-8 h-8 ${
              theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
            }`} />
          </div>
        </div>

        <div className={`rounded-lg border p-4 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Bloqueados Hoje
              </p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                1
              </p>
            </div>
            <AlertTriangle className={`w-8 h-8 ${
              theme === 'dark' ? 'text-orange-400' : 'text-orange-600'
            }`} />
          </div>
        </div>

        <div className={`rounded-lg border p-4 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Desbloqueados Hoje
              </p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                0
              </p>
            </div>
            <CheckCircle className={`w-8 h-8 ${
              theme === 'dark' ? 'text-green-400' : 'text-green-600'
            }`} />
          </div>
        </div>
      </div>

      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-center gap-2 mb-4">
          <Filter className={`w-5 h-5 ${
            theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
          }`} />
          <h2 className={`text-lg font-semibold ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Filtros
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Data Inicial
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Data Final
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Motivo do Bloqueio
            </label>
            <select
              value={filters.blockReason}
              onChange={(e) => setFilters({ ...filters, blockReason: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <option value="">Todos</option>
              <option value="duplicate">Telefone duplicado</option>
              <option value="invalid_email">Email inválido</option>
              <option value="incomplete">Dados incompletos</option>
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Origem
            </label>
            <select
              value={filters.origin}
              onChange={(e) => setFilters({ ...filters, origin: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <option value="">Todas</option>
              <option value="csv">Importação CSV</option>
              <option value="api">API Externa</option>
              <option value="manual">Manual</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button
            onClick={applyFilters}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            Aplicar Filtros
          </button>
          <button
            onClick={clearFilters}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Limpar Filtros
          </button>
          <button
            className={`ml-auto px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              theme === 'dark'
                ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <Download className="w-4 h-4" />
            Exportar
          </button>
        </div>
      </div>

      <div className={`rounded-lg border ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={`${
              theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
            }`}>
              <tr>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Lead
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Contato
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Motivo do Bloqueio
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Data/Hora
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Origem
                </th>
                <th className={`px-6 py-3 text-right text-xs font-medium uppercase tracking-wider ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${
                        theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
                      }`}></div>
                    </div>
                  </td>
                </tr>
              ) : blockedLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`px-6 py-12 text-center ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Nenhum lead bloqueado encontrado
                  </td>
                </tr>
              ) : (
                blockedLeads.map((lead) => (
                  <tr key={lead.id} className={`${
                    theme === 'dark' ? 'hover:bg-gray-800' : 'hover:bg-gray-50'
                  }`}>
                    <td className={`px-6 py-4 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    }`}>
                      <div className="font-medium">{lead.lead_name}</div>
                    </td>
                    <td className={`px-6 py-4 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <div className="text-sm">{lead.phone}</div>
                      <div className="text-xs text-gray-500">{lead.email}</div>
                    </td>
                    <td className={`px-6 py-4 ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        theme === 'dark'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {lead.block_reason}
                      </span>
                    </td>
                    <td className={`px-6 py-4 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      {new Date(lead.blocked_at).toLocaleString('pt-BR')}
                    </td>
                    <td className={`px-6 py-4 text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      {lead.origin}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDetailsClick(lead)}
                          className={`p-2 rounded-lg transition-colors ${
                            theme === 'dark'
                              ? 'hover:bg-gray-700 text-gray-400'
                              : 'hover:bg-gray-200 text-gray-600'
                          }`}
                          title="Ver detalhes"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleUnblockClick(lead)}
                          className={`p-2 rounded-lg transition-colors ${
                            theme === 'dark'
                              ? 'hover:bg-green-500/20 text-green-400'
                              : 'hover:bg-green-100 text-green-600'
                          }`}
                          title="Desbloquear"
                        >
                          <Unlock className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showUnblockModal && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className={`w-full max-w-md rounded-lg ${
            theme === 'dark' ? 'bg-gray-900' : 'bg-white'
          }`}>
            <div className={`p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h3 className={`text-lg font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Confirmar Desbloqueio
              </h3>
            </div>
            <div className="p-6">
              <p className={`mb-4 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Você está prestes a desbloquear o lead <strong>{selectedLead.lead_name}</strong>.
              </p>
              <div className="mb-4">
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Motivo do desbloqueio *
                </label>
                <textarea
                  value={unlockReason}
                  onChange={(e) => setUnlockReason(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    theme === 'dark'
                      ? 'bg-gray-800 border-gray-700 text-white'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                  rows={3}
                  placeholder="Informe o motivo do desbloqueio..."
                />
              </div>
            </div>
            <div className={`p-6 border-t flex gap-3 ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <button
                onClick={() => {
                  setShowUnblockModal(false);
                  setSelectedLead(null);
                  setUnlockReason('');
                }}
                disabled={processingUnlock}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Cancelar
              </button>
              <button
                onClick={confirmUnblock}
                disabled={processingUnlock}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : 'bg-green-600 text-white hover:bg-green-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {processingUnlock ? 'Desbloqueando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetailsModal && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className={`w-full max-w-2xl rounded-lg ${
            theme === 'dark' ? 'bg-gray-900' : 'bg-white'
          }`}>
            <div className={`p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h3 className={`text-lg font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Detalhes do Lead Bloqueado
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Nome do Lead
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.lead_name}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Telefone
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.phone}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Email
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.email}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Motivo do Bloqueio
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.block_reason}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Regra Aplicada
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.rule_applied}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Detalhes
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.details}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Bloqueado em
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {new Date(selectedLead.blocked_at).toLocaleString('pt-BR')}
                </p>
              </div>
              <div>
                <label className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Origem
                </label>
                <p className={`mt-1 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {selectedLead.origin}
                </p>
              </div>
            </div>
            <div className={`p-6 border-t ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedLead(null);
                }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
