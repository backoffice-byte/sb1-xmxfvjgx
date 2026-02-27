import { ExternalLink, Edit, Eye } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

interface Audit {
  id: string;
  nome_negocio: string;
  consultor: string;
  resultado_avaliacao: string;
  data_auditoria: string | null;
  bitrix_deal_link: string | null;
  motivo_inconsistencia: string | null;
}

interface AuditListProps {
  audits: Audit[];
  onEdit: (audit: Audit) => void;
  onView: (audit: Audit) => void;
  showActions: boolean;
  onRowClick?: (audit: Audit) => void;
}

export default function AuditList({ audits, onEdit, onView, showActions, onRowClick }: AuditListProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-800/50">
          <tr>
            <th className="px-3 py-2 text-left text-xs font-semibold text-cyan-300 uppercase">Status</th>
            <th className="px-3 py-2 text-left text-xs font-semibold text-cyan-300 uppercase">Aluno</th>
            <th className="px-3 py-2 text-left text-xs font-semibold text-cyan-300 uppercase">Consultor</th>
            <th className="px-3 py-2 text-left text-xs font-semibold text-cyan-300 uppercase">Data</th>
            <th className="px-3 py-2 text-left text-xs font-semibold text-cyan-300 uppercase">Motivo</th>
            <th className="px-3 py-2 text-center text-xs font-semibold text-cyan-300 uppercase">Bitrix</th>
            {showActions && (
              <th className="px-3 py-2 text-right text-xs font-semibold text-cyan-300 uppercase">Ações</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-700">
          {audits.map((audit) => (
            <tr
              key={audit.id}
              onClick={() => onRowClick && onRowClick(audit)}
              className={`hover:bg-slate-800/30 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
            >
              <td className="px-3 py-2">
                <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium ${
                  audit.resultado_avaliacao === 'INCONSISTÊNCIA'
                    ? 'bg-red-500/20 text-red-400'
                    : audit.resultado_avaliacao === 'REGULAR'
                    ? 'bg-green-500/20 text-green-400'
                    : audit.resultado_avaliacao === 'PENDENTE'
                    ? 'bg-yellow-500/20 text-yellow-400'
                    : 'bg-blue-500/20 text-blue-400'
                }`}>
                  {audit.resultado_avaliacao}
                </span>
              </td>
              <td className="px-3 py-2 text-white text-sm font-medium">{audit.nome_negocio}</td>
              <td className="px-3 py-2 text-cyan-300/70 text-sm">{audit.consultor}</td>
              <td className="px-3 py-2 text-cyan-300/70 text-xs">
                {audit.data_auditoria
                  ? format(parseISO(audit.data_auditoria), 'dd/MM/yyyy', { locale: ptBR })
                  : '-'}
              </td>
              <td className="px-3 py-2 text-cyan-300/70 text-xs truncate max-w-[200px]">
                {audit.motivo_inconsistencia || '-'}
              </td>
              <td className="px-3 py-2 text-center">
                {audit.bitrix_deal_link ? (
                  <a
                    href={audit.bitrix_deal_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-blue-400 hover:text-blue-300 inline-flex items-center justify-center p-1 hover:bg-blue-500/10 rounded transition-colors"
                    title="Ver no Bitrix24"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <span className="text-gray-500">-</span>
                )}
              </td>
              {showActions && (
                <td className="px-3 py-2 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onView(audit);
                      }}
                      className="text-cyan-400 hover:bg-cyan-500/10 p-1 rounded transition-colors"
                      title="Ver detalhes"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(audit);
                      }}
                      className="text-green-400 hover:bg-green-500/10 p-1 rounded transition-colors"
                      title="Editar"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
