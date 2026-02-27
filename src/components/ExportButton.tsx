import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ExportButtonProps {
  data: any[];
  filename: string;
  sheetName?: string;
  className?: string;
}

export function ExportButton({ data, filename, sheetName = 'Dados', className = '' }: ExportButtonProps) {

  const handleExport = () => {
    if (!data || data.length === 0) {
      alert('Não há dados para exportar');
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const timestamp = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `${filename}_${timestamp}.xlsx`);
  };

  return (
    <button
      onClick={handleExport}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm sm:px-4 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ${className}`}
    >
      <Download className="w-4 h-4" />
      Exportar Relatório
    </button>
  );
}
