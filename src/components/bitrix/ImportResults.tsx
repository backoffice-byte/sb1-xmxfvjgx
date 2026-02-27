import { CheckCircle2, XCircle, AlertCircle, Clock } from 'lucide-react';

interface ImportResultsProps {
  results: {
    total: number;
    imported: number;
    skipped: number;
    errors: number;
    duration: number;
  };
}

export default function ImportResults({ results }: ImportResultsProps) {
  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-cyan-300 mb-4">Resultados da Importação</h2>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-blue-300">Total Encontrado</span>
            <AlertCircle className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-blue-100">{results.total}</div>
        </div>

        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-green-300">Importados</span>
            <CheckCircle2 className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-2xl font-bold text-green-100">{results.imported}</div>
        </div>

        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-yellow-300">Ignorados</span>
            <AlertCircle className="w-5 h-5 text-yellow-400" />
          </div>
          <div className="text-2xl font-bold text-yellow-100">{results.skipped}</div>
          <div className="text-xs text-yellow-300/70 mt-1">Já existentes</div>
        </div>

        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-red-300">Erros</span>
            <XCircle className="w-5 h-5 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-100">{results.errors}</div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-cyan-300/70">
        <Clock className="w-4 h-4" />
        <span>Duração: {results.duration.toFixed(2)}s</span>
      </div>
    </div>
  );
}
