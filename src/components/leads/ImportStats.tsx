import { CheckCircle, XCircle, Shield, FileText } from 'lucide-react';

interface ImportStatsProps {
  stats: {
    total_rows: number;
    successful: number;
    blocked: number;
    errors: number;
  };
}

export default function ImportStats({ stats }: ImportStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
        <div className="flex items-center gap-3 mb-2">
          <FileText className="w-6 h-6 text-blue-600" />
          <h3 className="font-semibold text-gray-700">Total</h3>
        </div>
        <p className="text-3xl font-bold text-gray-900">{stats.total_rows}</p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
        <div className="flex items-center gap-3 mb-2">
          <CheckCircle className="w-6 h-6 text-green-600" />
          <h3 className="font-semibold text-gray-700">Sucesso</h3>
        </div>
        <p className="text-3xl font-bold text-green-600">{stats.successful}</p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-yellow-500">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-6 h-6 text-yellow-600" />
          <h3 className="font-semibold text-gray-700">Bloqueados</h3>
        </div>
        <p className="text-3xl font-bold text-yellow-600">{stats.blocked}</p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
        <div className="flex items-center gap-3 mb-2">
          <XCircle className="w-6 h-6 text-red-600" />
          <h3 className="font-semibold text-gray-700">Erros</h3>
        </div>
        <p className="text-3xl font-bold text-red-600">{stats.errors}</p>
      </div>
    </div>
  );
}
