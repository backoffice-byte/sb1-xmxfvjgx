import { CheckCircle, XCircle } from 'lucide-react';

interface PreviewPanelProps {
  previewData: {
    total_original: number;
    total_final: number;
    removidas_pago: number;
    removidas_inscrito: number;
    mode: string;
  };
  onConfirm: () => void;
  onCancel: () => void;
}

export default function PreviewPanel({ previewData, onConfirm, onCancel }: PreviewPanelProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-yellow-300">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Pré-visualização da Importação</h2>

      <div className="space-y-3 mb-6">
        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
          <span className="text-gray-700">Total de linhas original:</span>
          <span className="font-semibold text-gray-900">{previewData.total_original}</span>
        </div>

        <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
          <span className="text-gray-700">Removidas (Mensalidade Paga):</span>
          <span className="font-semibold text-red-600">{previewData.removidas_pago}</span>
        </div>

        <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
          <span className="text-gray-700">Removidas (Inscrito Por ≠ 6111 DIGITAL):</span>
          <span className="font-semibold text-orange-600">{previewData.removidas_inscrito}</span>
        </div>

        <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
          <span className="text-gray-700 font-semibold">Total a processar:</span>
          <span className="font-bold text-green-600 text-xl">{previewData.total_final}</span>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-900">
          <strong>Modo selecionado:</strong> {previewData.mode === 'bloqueio' ? 'Bloqueio' : 'Envio ao Bitrix24'}
        </p>
        {previewData.mode === 'envio' && (
          <p className="text-sm text-blue-900 mt-2">
            Os leads serão criados no Bitrix24 com CATEGORY_ID: 16
          </p>
        )}
      </div>

      <div className="flex gap-4">
        <button
          onClick={onConfirm}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-5 h-5" />
          Confirmar Importação
        </button>
        <button
          onClick={onCancel}
          className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <XCircle className="w-5 h-5" />
          Cancelar
        </button>
      </div>
    </div>
  );
}
