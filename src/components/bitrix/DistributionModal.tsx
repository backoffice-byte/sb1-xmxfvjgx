import { useState, useEffect } from 'react';
import { X, Share2, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../lib/supabase';

interface DealWin {
  deal_id: string;
  title: string;
  pipeline_id: string;
  pipeline_name?: string;
  assigned_by_id: string;
  assigned_by_name: string;
}

interface DistributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDeals: DealWin[];
  onDistributionComplete: () => void;
}

interface Consultant {
  id: string;
  name: string;
  bitrix_id: string;
}

interface DistributionLog {
  deal_id: string;
  title: string;
  status: 'success' | 'error' | 'processing';
  message: string;
}

export default function DistributionModal({
  isOpen,
  onClose,
  selectedDeals,
  onDistributionComplete
}: DistributionModalProps) {
  const { theme } = useTheme();
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [selectedConsultant, setSelectedConsultant] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<DistributionLog[]>([]);
  const [stats, setStats] = useState({ total: 0, successful: 0, errors: 0 });
  const [showPreview, setShowPreview] = useState(true);

  useEffect(() => {
    console.log('DistributionModal useEffect:', { isOpen, selectedDealsCount: selectedDeals.length });
    if (isOpen) {
      loadConsultants();
      setStats({ total: selectedDeals.length, successful: 0, errors: 0 });
      setLogs([]);
      setShowPreview(true);
    }
  }, [isOpen, selectedDeals]);

  const loadConsultants = async () => {
    try {
      const { data, error } = await supabase
        .from('v_collaborators')
        .select('id, name, bitrix_id')
        .not('bitrix_id', 'is', null)
        .order('name');

      if (error) throw error;
      setConsultants(data || []);
    } catch (error) {
      console.error('Error loading consultants:', error);
    }
  };

  const handleDistribute = async () => {
    if (!selectedConsultant) {
      alert('Selecione um consultor para distribuir os negócios.');
      return;
    }

    const consultant = consultants.find(c => c.id === selectedConsultant);
    if (!consultant || !consultant.bitrix_id) {
      alert('Consultor inválido ou sem ID do Bitrix.');
      return;
    }

    setIsProcessing(true);
    setShowPreview(false);

    try {
      const distributionRecord = await supabase
        .from('deal_distributions')
        .insert({
          consultant_id: consultant.id,
          consultant_name: consultant.name,
          total_deals: selectedDeals.length,
          status: 'processing'
        })
        .select()
        .single();

      let successCount = 0;
      let errorCount = 0;
      const processedLogs: DistributionLog[] = [];

      for (const deal of selectedDeals) {
        const log: DistributionLog = {
          deal_id: deal.deal_id,
          title: deal.title,
          status: 'processing',
          message: 'Processando...'
        };

        processedLogs.push(log);
        setLogs([...processedLogs]);

        try {
          const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/move-bitrix-deal`;

          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              dealId: deal.deal_id,
              newAssignedById: consultant.bitrix_id
            })
          });

          if (!response.ok) {
            throw new Error(`Erro ao mover negócio: ${response.status}`);
          }

          log.status = 'success';
          log.message = `Distribuído para ${consultant.name}`;
          successCount++;
        } catch (error: any) {
          log.status = 'error';
          log.message = error.message || 'Erro ao distribuir';
          errorCount++;
        }

        setLogs([...processedLogs]);
        setStats({ total: selectedDeals.length, successful: successCount, errors: errorCount });
      }

      await supabase
        .from('deal_distributions')
        .update({
          successful: successCount,
          errors: errorCount,
          status: 'completed',
          logs: processedLogs
        })
        .eq('id', distributionRecord.data.id);

      onDistributionComplete();
    } catch (error) {
      console.error('Error distributing deals:', error);
      alert('Erro ao distribuir negócios.');
    } finally {
      setIsProcessing(false);
    }
  };

  console.log('DistributionModal render:', { isOpen, selectedDealsCount: selectedDeals.length });
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className={`w-full max-w-4xl rounded-2xl shadow-2xl ${
        theme === 'dark' ? 'bg-gray-800' : 'bg-white'
      } max-h-[90vh] overflow-hidden flex flex-col`}>
        <div className={`px-6 py-4 border-b ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        } flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              theme === 'dark' ? 'bg-purple-600' : 'bg-purple-600'
            }`}>
              <Share2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Distribuir Negócios
              </h2>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {selectedDeals.length} negócio(s) selecionado(s)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className={`p-2 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'hover:bg-gray-700 text-gray-400'
                : 'hover:bg-gray-100 text-gray-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {showPreview && (
            <>
              <div className={`rounded-xl p-6 ${
                theme === 'dark' ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'
              }`}>
                <div className="flex items-start gap-3">
                  <AlertCircle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                    theme === 'dark' ? 'text-blue-400' : 'text-blue-600'
                  }`} />
                  <div>
                    <h3 className={`font-semibold mb-2 ${
                      theme === 'dark' ? 'text-blue-300' : 'text-blue-900'
                    }`}>
                      Confirme a Distribuição
                    </h3>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-blue-200' : 'text-blue-800'
                    }`}>
                      Os negócios selecionados serão redistribuídos para o consultor escolhido no Bitrix24.
                      Esta ação não pode ser desfeita automaticamente.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Selecione o Consultor
                </label>
                <select
                  value={selectedConsultant}
                  onChange={(e) => setSelectedConsultant(e.target.value)}
                  disabled={isProcessing}
                  className={`w-full px-4 py-3 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border border-gray-300'
                  } disabled:opacity-50`}
                >
                  <option value="">Escolha um consultor...</option>
                  {consultants.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} (ID Bitrix: {c.bitrix_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <h3 className={`font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Negócios a Distribuir ({selectedDeals.length})
                </h3>
                <div className={`rounded-lg border max-h-64 overflow-y-auto ${
                  theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                }`}>
                  <div className="divide-y divide-gray-700">
                    {selectedDeals.map(deal => (
                      <div key={deal.deal_id} className={`p-3 ${
                        theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'
                      }`}>
                        <div className={`font-medium ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {deal.title}
                        </div>
                        <div className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {deal.pipeline_name} • Responsável atual: {deal.assigned_by_name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {!showPreview && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className={`rounded-lg p-4 ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
                }`}>
                  <div className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Total
                  </div>
                  <div className={`text-2xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>
                    {stats.total}
                  </div>
                </div>
                <div className={`rounded-lg p-4 ${
                  theme === 'dark' ? 'bg-green-900/20' : 'bg-green-100'
                }`}>
                  <div className={`text-sm ${
                    theme === 'dark' ? 'text-green-400' : 'text-green-700'
                  }`}>
                    Sucesso
                  </div>
                  <div className={`text-2xl font-bold ${
                    theme === 'dark' ? 'text-green-400' : 'text-green-600'
                  }`}>
                    {stats.successful}
                  </div>
                </div>
                <div className={`rounded-lg p-4 ${
                  theme === 'dark' ? 'bg-red-900/20' : 'bg-red-100'
                }`}>
                  <div className={`text-sm ${
                    theme === 'dark' ? 'text-red-400' : 'text-red-700'
                  }`}>
                    Erros
                  </div>
                  <div className={`text-2xl font-bold ${
                    theme === 'dark' ? 'text-red-400' : 'text-red-600'
                  }`}>
                    {stats.errors}
                  </div>
                </div>
              </div>

              <div>
                <h3 className={`font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  Log de Processamento
                </h3>
                <div className={`rounded-lg border max-h-96 overflow-y-auto ${
                  theme === 'dark' ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'
                }`}>
                  <div className="divide-y divide-gray-700">
                    {logs.map((log, idx) => (
                      <div key={idx} className="p-3 flex items-start gap-3">
                        {log.status === 'success' && (
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        )}
                        {log.status === 'error' && (
                          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        )}
                        {log.status === 'processing' && (
                          <Loader className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5 animate-spin" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium truncate ${
                            theme === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}>
                            {log.title}
                          </div>
                          <div className={`text-sm ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            {log.message}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className={`px-6 py-4 border-t ${
          theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
        } flex items-center justify-end gap-3`}>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isProcessing ? 'Processando...' : showPreview ? 'Cancelar' : 'Fechar'}
          </button>
          {showPreview && (
            <button
              onClick={handleDistribute}
              disabled={!selectedConsultant || isProcessing}
              className="px-6 py-2.5 rounded-lg font-medium transition-colors bg-purple-600 hover:bg-purple-700 text-white disabled:bg-gray-600 disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <Share2 className="w-5 h-5" />
                Confirmar Distribuição
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
