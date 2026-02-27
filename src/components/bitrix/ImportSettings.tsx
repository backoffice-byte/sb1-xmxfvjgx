import { useState } from 'react';
import { Calendar, Play } from 'lucide-react';

interface ImportSettingsProps {
  onImport: (dateRange: { start: string; end: string }) => void;
  loading: boolean;
}

export default function ImportSettings({ onImport, loading }: ImportSettingsProps) {
  const today = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .split('T')[0];

  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);

  const handleImport = () => {
    if (!startDate || !endDate) {
      alert('Por favor, selecione o período de importação');
      return;
    }
    onImport({ start: startDate, end: endDate });
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-cyan-300 mb-4 flex items-center gap-2">
        <Calendar className="w-5 h-5" />
        Configurar Importação
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-cyan-300/80 mb-2">
            Data Inicial
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={loading}
            className="w-full px-4 py-2 bg-slate-800 border border-cyan-500/30 rounded-lg text-cyan-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-cyan-300/80 mb-2">
            Data Final
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={loading}
            className="w-full px-4 py-2 bg-slate-800 border border-cyan-500/30 rounded-lg text-cyan-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-50"
          />
        </div>

        <button
          onClick={handleImport}
          disabled={loading}
          className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4" />
          {loading ? 'Importando...' : 'Iniciar Importação'}
        </button>
      </div>

      <p className="mt-4 text-xs text-cyan-300/60">
        * Serão importados apenas negócios com status "GANHO" do pipeline Unicesumar Graduação no período selecionado.
      </p>
    </div>
  );
}
