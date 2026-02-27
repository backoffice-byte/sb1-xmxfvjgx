import { CheckCircle, XCircle, AlertTriangle, FileText } from 'lucide-react';

interface DetailedReportProps {
  report: {
    total_linhas: number;
    removidas_pago: number;
    removidas_inscrito: number;
    salvas_bloqueio: number;
    duplicadas: number;
    erros_celular: number;
  };
}

export default function DetailedReport({ report }: DetailedReportProps) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-blue-200">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Relatório Detalhado - Modo Bloqueio</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-6 h-6 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Total Processado</h3>
          </div>
          <p className="text-3xl font-bold text-blue-600">{report.total_linhas}</p>
        </div>

        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-6 h-6 text-green-600" />
            <h3 className="font-semibold text-gray-900">Salvos como Bloqueio</h3>
          </div>
          <p className="text-3xl font-bold text-green-600">{report.salvas_bloqueio}</p>
        </div>

        <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="w-6 h-6 text-yellow-600" />
            <h3 className="font-semibold text-gray-900">Duplicados</h3>
          </div>
          <p className="text-3xl font-bold text-yellow-600">{report.duplicadas}</p>
        </div>

        <div className="bg-red-50 rounded-lg p-4 border border-red-200">
          <div className="flex items-center gap-3 mb-2">
            <XCircle className="w-6 h-6 text-red-600" />
            <h3 className="font-semibold text-gray-900">Erros de Celular</h3>
          </div>
          <p className="text-3xl font-bold text-red-600">{report.erros_celular}</p>
        </div>
      </div>

      <div className="mt-6 bg-gray-50 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 mb-2">Resumo de Filtros Aplicados</h4>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>• Leads com mensalidade paga removidos: {report.removidas_pago}</li>
          <li>• Leads com inscrito_por ≠ 6111 DIGITAL removidos: {report.removidas_inscrito}</li>
        </ul>
      </div>
    </div>
  );
}
