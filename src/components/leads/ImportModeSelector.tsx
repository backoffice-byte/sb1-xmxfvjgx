import { Shield, Send } from 'lucide-react';

interface ImportModeSelectorProps {
  selectedMode: string;
  onModeChange: (mode: string) => void;
  disabled: boolean;
}

export default function ImportModeSelector({ selectedMode, onModeChange, disabled }: ImportModeSelectorProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Modo de Operação</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => onModeChange('bloqueio')}
          disabled={disabled}
          className={`p-6 rounded-lg border-2 transition-all ${
            selectedMode === 'bloqueio'
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 hover:border-gray-300'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
              selectedMode === 'bloqueio' ? 'bg-blue-500' : 'bg-gray-200'
            }`}>
              <Shield className={`w-6 h-6 ${
                selectedMode === 'bloqueio' ? 'text-white' : 'text-gray-600'
              }`} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Modo Bloqueio</h3>
          </div>
          <p className="text-sm text-gray-600">
            Registra leads como bloqueados sem criar contatos ou negócios no Bitrix24
          </p>
        </button>

        <button
          onClick={() => onModeChange('envio')}
          disabled={disabled}
          className={`p-6 rounded-lg border-2 transition-all ${
            selectedMode === 'envio'
              ? 'border-green-500 bg-green-50'
              : 'border-gray-200 hover:border-gray-300'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
              selectedMode === 'envio' ? 'bg-green-500' : 'bg-gray-200'
            }`}>
              <Send className={`w-6 h-6 ${
                selectedMode === 'envio' ? 'text-white' : 'text-gray-600'
              }`} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Modo Envio</h3>
          </div>
          <p className="text-sm text-gray-600">
            Cria contatos e negócios no Bitrix24 (CATEGORY_ID: 16)
          </p>
        </button>
      </div>
    </div>
  );
}
