import { CheckCircle, XCircle, Shield, Loader2 } from 'lucide-react';

interface Log {
  row: number;
  name: string;
  phone: string;
  status: string;
  reason: string;
}

interface ImportLogProps {
  logs: Log[];
  isProcessing: boolean;
}

export default function ImportLog({ logs, isProcessing }: ImportLogProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">Log de Processamento</h2>
        {isProcessing && (
          <div className="flex items-center gap-2 text-blue-600">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Processando...</span>
          </div>
        )}
      </div>

      <div className="max-h-96 overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-gray-50">
            <tr>
              <th className="text-left p-3 text-sm font-semibold text-gray-700">Linha</th>
              <th className="text-left p-3 text-sm font-semibold text-gray-700">Nome</th>
              <th className="text-left p-3 text-sm font-semibold text-gray-700">Telefone</th>
              <th className="text-left p-3 text-sm font-semibold text-gray-700">Status</th>
              <th className="text-left p-3 text-sm font-semibold text-gray-700">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, index) => (
              <tr key={index} className="border-t border-gray-200 hover:bg-gray-50">
                <td className="p-3 text-sm text-gray-900">{log.row}</td>
                <td className="p-3 text-sm text-gray-900">{log.name}</td>
                <td className="p-3 text-sm text-gray-600 font-mono">{log.phone}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    {log.status === 'sucesso' && (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    )}
                    {log.status === 'bloqueado' && (
                      <Shield className="w-4 h-4 text-yellow-600" />
                    )}
                    {log.status === 'erro' && (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                    <span className={`text-sm font-medium ${
                      log.status === 'sucesso' ? 'text-green-600' :
                      log.status === 'bloqueado' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {log.status.toUpperCase()}
                    </span>
                  </div>
                </td>
                <td className="p-3 text-sm text-gray-600">{log.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
