import { useState, useEffect } from 'react';
import { History, Search, Filter, Download, Eye, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface HistoryEvent {
  id: string;
  event: string;
  origin: 'automatic' | 'manual';
  status: 'success' | 'error' | 'warning';
  details: string;
  timestamp: string;
  lead_id?: string;
  user?: string;
}

export default function LineIAHistorico() {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<HistoryEvent[]>([]);
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);

  const [filters, setFilters] = useState(() => {
    const saved = sessionStorage.getItem('lineIA_historico_filters');
    return saved ? JSON.parse(saved) : {
      startDate: '',
      endDate: '',
      status: '',
      origin: '',
      eventType: ''
    };
  });

  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    sessionStorage.setItem('lineIA_historico_filters', JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    setTimeout(() => {
      const mockEvents: HistoryEvent[] = [
        {
          id: '1',
          event: 'Lead criado automaticamente',
          origin: 'automatic',
          status: 'success',
          details: 'Lead importado do arquivo CSV e criado no Bitrix24',
          timestamp: new Date().toISOString(),
          lead_id: 'LEAD-001',
        },
        {
          id: '2',
          event: 'Lead bloqueado',
          origin: 'automatic',
          status: 'warning',
          details: 'Lead bloqueado por duplicidade de telefone',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          lead_id: 'LEAD-002',
        },
        {
          id: '3',
          event: 'Lead desbloqueado manualmente',
          origin: 'manual',
          status: 'success',
          details: 'Desbloqueio autorizado pelo supervisor',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          lead_id: 'LEAD-003',
          user: 'João Silva'
        },
        {
          id: '4',
          event: 'Erro ao criar lead',
          origin: 'automatic',
          status: 'error',
          details: 'Falha na comunicação com Bitrix24 API',
          timestamp: new Date(Date.now() - 10800000).toISOString(),
          lead_id: 'LEAD-004',
        }
      ];
      setEvents(mockEvents);
      setLastUpdate(new Date());
      setLoading(false);
    }, 500);
  };

  const applyFilters = () => {
    loadEvents();
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      status: '',
      origin: '',
      eventType: ''
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getOriginBadge = (origin: string) => {
    return origin === 'automatic' ? (
      <span className={`px-2 py-1 text-xs rounded-full ${
        theme === 'dark'
          ? 'bg-cyan-500/20 text-cyan-400'
          : 'bg-blue-100 text-blue-700'
      }`}>
        Automático
      </span>
    ) : (
      <span className={`px-2 py-1 text-xs rounded-full ${
        theme === 'dark'
          ? 'bg-purple-500/20 text-purple-400'
          : 'bg-purple-100 text-purple-700'
      }`}>
        Manual
      </span>
    );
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
            <History className={`w-6 h-6 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <div>
              <h1 className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Histórico de Eventos
              </h1>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Rastreabilidade completa de todas as ações do Line.IA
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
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
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <option value="">Todos</option>
              <option value="success">Sucesso</option>
              <option value="error">Erro</option>
              <option value="warning">Aviso</option>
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
              <option value="automatic">Automática</option>
              <option value="manual">Manual</option>
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium mb-2 ${
              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}>
              Tipo de Evento
            </label>
            <select
              value={filters.eventType}
              onChange={(e) => setFilters({ ...filters, eventType: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <option value="">Todos</option>
              <option value="created">Lead Criado</option>
              <option value="blocked">Lead Bloqueado</option>
              <option value="unblocked">Lead Desbloqueado</option>
              <option value="error">Erro</option>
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
        <div className="p-6">
          <h2 className={`text-lg font-semibold mb-4 ${
            theme === 'dark' ? 'text-white' : 'text-gray-900'
          }`}>
            Linha do Tempo
          </h2>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${
                theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
              }`}></div>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event, index) => (
                <div
                  key={event.id}
                  className={`relative pl-8 pb-4 ${
                    index !== events.length - 1 ? 'border-l-2' : ''
                  } ${
                    theme === 'dark' ? 'border-gray-700' : 'border-gray-300'
                  }`}
                >
                  <div className="absolute left-0 top-0 -translate-x-1/2">
                    {getStatusIcon(event.status)}
                  </div>

                  <div className={`rounded-lg border p-4 ${
                    theme === 'dark'
                      ? 'bg-gray-800 border-gray-700'
                      : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className={`font-semibold ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {event.event}
                          </h3>
                          {getOriginBadge(event.origin)}
                        </div>
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {new Date(event.timestamp).toLocaleString('pt-BR')}
                        </p>
                      </div>

                      <button
                        onClick={() => setExpandedEvent(expandedEvent === event.id ? null : event.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          theme === 'dark'
                            ? 'hover:bg-gray-700 text-gray-400'
                            : 'hover:bg-gray-200 text-gray-600'
                        }`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>

                    {expandedEvent === event.id && (
                      <div className={`mt-3 pt-3 border-t space-y-2 ${
                        theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                      }`}>
                        <div>
                          <span className={`text-sm font-medium ${
                            theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            Detalhes:
                          </span>
                          <p className={`text-sm mt-1 ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            {event.details}
                          </p>
                        </div>
                        {event.lead_id && (
                          <div>
                            <span className={`text-sm font-medium ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              ID do Lead:
                            </span>
                            <p className={`text-sm mt-1 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              {event.lead_id}
                            </p>
                          </div>
                        )}
                        {event.user && (
                          <div>
                            <span className={`text-sm font-medium ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              Responsável:
                            </span>
                            <p className={`text-sm mt-1 ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              {event.user}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
