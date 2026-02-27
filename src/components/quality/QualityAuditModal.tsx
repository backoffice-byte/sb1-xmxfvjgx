import { useState, useEffect } from 'react';
import { X, ExternalLink, Save, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface DealWin {
  id: string;
  deal_id: string;
  title: string;
  consultant_id: string;
  value: number;
  date_won: string;
  bitrix_deal_link?: string;
  omnichat_link?: string;
  quality_status: string;
  assigned_by_name?: string;
  consultant?: {
    name: string;
  };
}

interface QualityAuditModalProps {
  deal: DealWin;
  onClose: () => void;
  onSave: () => void;
}

const AUDIT_RESULTS = ['Aprovado', 'Reprovado', 'Necessita Ajustes'];
const PROBLEM_CLASSIFICATIONS = [
  'Documentação Incompleta',
  'Dados Incorretos',
  'Contato Inválido',
  'Informações Desatualizadas',
  'Processo Não Seguido',
  'Comunicação Inadequada',
  'Outro'
];

export default function QualityAuditModal({ deal, onClose, onSave }: QualityAuditModalProps) {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    observations: '',
    audit_result: '',
    problem_classification: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.observations.trim()) {
      setError('O campo de observações é obrigatório.');
      return;
    }

    if (!formData.audit_result) {
      setError('Selecione o resultado da auditoria.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const qualityStatusMap: Record<string, string> = {
        'Aprovado': 'approved',
        'Reprovado': 'rejected',
        'Necessita Ajustes': 'needs_adjustments'
      };

      const bitrixLink = deal.deal_id
        ? `https://houseofandy.bitrix24.com.br/crm/deal/details/${deal.deal_id}/`
        : undefined;

      const { error: insertError } = await supabase
        .from('sales_quality_audits')
        .insert({
          deal_win_id: deal.id,
          deal_id: deal.deal_id,
          consultant_id: deal.consultant_id,
          quality_status: qualityStatusMap[formData.audit_result],
          audit_result: formData.audit_result,
          observations: formData.observations,
          problem_classification: formData.problem_classification || null,
          auditor_id: profile?.id,
          auditor_name: profile?.name || profile?.email,
          bitrix_deal_link: bitrixLink,
          omnichat_link: deal.omnichat_link,
          audit_date: new Date().toISOString()
        });

      if (insertError) throw insertError;

      onSave();
      onClose();
    } catch (err) {
      console.error('Erro ao salvar auditoria:', err);
      setError('Erro ao salvar auditoria. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const bitrixLink = deal.deal_id
    ? `https://houseofandy.bitrix24.com.br/crm/deal/details/${deal.deal_id}/`
    : undefined;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-cyan-500/30">
        <div className="sticky top-0 bg-gray-900 border-b border-cyan-500/30 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Auditoria de Qualidade de Venda</h2>
            <p className="text-sm text-gray-400 mt-1">{deal.title}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <p className="text-xs text-gray-400 mb-1">Consultor</p>
              <p className="text-white font-medium">{deal.consultant?.name || deal.assigned_by_name || 'N/A'}</p>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <p className="text-xs text-gray-400 mb-1">Valor</p>
              <p className="text-white font-medium">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                }).format(deal.value)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {bitrixLink && (
              <a
                href={bitrixLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white rounded-lg transition-colors font-medium text-sm"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir no Bitrix24
              </a>
            )}
            {deal.omnichat_link && (
              <a
                href={deal.omnichat_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-400 hover:to-green-500 text-white rounded-lg transition-colors font-medium text-sm"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir Conversa no Omnichat
              </a>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Resultado da Auditoria <span className="text-red-400">*</span>
            </label>
            <select
              value={formData.audit_result}
              onChange={(e) => setFormData({ ...formData, audit_result: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-800 text-white border border-gray-700 rounded-lg focus:outline-none focus:border-cyan-500 transition-colors"
              required
            >
              <option value="">Selecione o resultado</option>
              {AUDIT_RESULTS.map((result) => (
                <option key={result} value={result}>
                  {result}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Classificação do Problema
            </label>
            <select
              value={formData.problem_classification}
              onChange={(e) => setFormData({ ...formData, problem_classification: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-800 text-white border border-gray-700 rounded-lg focus:outline-none focus:border-cyan-500 transition-colors"
            >
              <option value="">Selecione (opcional)</option>
              {PROBLEM_CLASSIFICATIONS.map((classification) => (
                <option key={classification} value={classification}>
                  {classification}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Observações da Qualidade <span className="text-red-400">*</span>
            </label>
            <textarea
              value={formData.observations}
              onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
              rows={6}
              placeholder="Descreva detalhadamente as observações da auditoria..."
              className="w-full px-4 py-3 bg-gray-800 text-white border border-gray-700 rounded-lg focus:outline-none focus:border-cyan-500 transition-colors resize-none"
              required
            />
            <p className="text-xs text-gray-400 mt-1">
              {formData.observations.length} caracteres
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Salvando...' : 'Salvar Auditoria'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
