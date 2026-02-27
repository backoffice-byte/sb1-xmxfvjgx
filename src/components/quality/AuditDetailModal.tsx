import { useState } from 'react';
import { X, ExternalLink, Save } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { supabase } from '../../lib/supabase';

interface Audit {
  id: string;
  nome_negocio: string;
  nome_candidato: string;
  codigo_aluno?: string;
  consultor: string;
  curso: string;
  resultado_avaliacao: string;
  motivo_inconsistencia: string;
  observacoes?: string;
  data_auditoria: string;
  auditor: string;
  bitrix_deal_link?: string;
  link_conversa?: string;
}

interface AuditDetailModalProps {
  audit: Audit;
  onClose: () => void;
  onSave?: () => void;
}

export default function AuditDetailModal({ audit, onClose, onSave }: AuditDetailModalProps) {
  const [resultado, setResultado] = useState(audit.resultado_avaliacao || 'Pendente');
  const [motivo, setMotivo] = useState(audit.motivo_inconsistencia || 'Qualidade');
  const [observacoes, setObservacoes] = useState(audit.observacoes || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('audits')
        .update({
          resultado_avaliacao: resultado,
          motivo_inconsistencia: motivo,
          observacoes: observacoes,
          updated_at: new Date().toISOString()
        })
        .eq('id', audit.id);

      if (error) throw error;

      if (onSave) onSave();
      onClose();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar alterações');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-cyan-500/30">
        <div className="sticky top-0 bg-gray-900 border-b border-cyan-500/30 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Detalhes da Auditoria</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-green-500 font-semibold uppercase text-sm">
                Aprovado com Qualidade
              </span>
            </div>
            <p className="text-gray-300 text-sm">
              Este registro foi aprovado na auditoria de qualidade
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider">Aluno</label>
              <p className="text-white font-medium text-lg mt-1">{audit.nome_negocio}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Candidato</label>
                <p className="text-white mt-1">{audit.nome_candidato || '-'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Código do Aluno</label>
                <p className="text-cyan-400 font-mono mt-1">{audit.codigo_aluno || '-'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Consultor</label>
                <p className="text-white mt-1">{audit.consultor}</p>
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Curso</label>
                <p className="text-white mt-1">{audit.curso}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Data da Auditoria</label>
                <p className="text-white mt-1">
                  {audit.data_auditoria ? format(parseISO(audit.data_auditoria), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '-'}
                </p>
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Auditor</label>
                <p className="text-white mt-1">{audit.auditor || '-'}</p>
              </div>
            </div>

            <div className="border-t border-gray-700 pt-4 mt-4">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Save className="w-4 h-4" />
                Editar Avaliação
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                    Resultado da Avaliação
                  </label>
                  <select
                    value={resultado}
                    onChange={(e) => setResultado(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-800/50 text-white border border-cyan-500/30 rounded-lg focus:outline-none focus:border-cyan-500 transition-colors"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Regular">Regular</option>
                    <option value="Inconsistência">Inconsistência</option>
                    <option value="Erro Conversa">Erro Conversa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                    Motivo/Etapa
                  </label>
                  <select
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-800/50 text-white border border-cyan-500/30 rounded-lg focus:outline-none focus:border-cyan-500 transition-colors"
                  >
                    <option value="Qualidade">Qualidade</option>
                    <option value="Inconsistência">Inconsistência</option>
                    <option value="Erro de Sistema">Erro de Sistema</option>
                    <option value="Erro de Conversa">Erro de Conversa</option>
                    <option value="Pendente">Pendente</option>
                    <option value="Em Análise">Em Análise</option>
                    <option value="Aprovado">Aprovado</option>
                    <option value="Reprovado">Reprovado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 uppercase tracking-wider mb-2">
                    Observações
                  </label>
                  <textarea
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    rows={4}
                    placeholder="Adicione observações sobre esta auditoria..."
                    className="w-full px-4 py-2.5 bg-gray-800/50 text-white border border-cyan-500/30 rounded-lg focus:outline-none focus:border-cyan-500 transition-colors resize-none placeholder:text-gray-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-700">
              {audit.bitrix_deal_link && (
                <a
                  href={audit.bitrix_deal_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-lg transition-colors border border-cyan-500/30"
                >
                  <ExternalLink className="w-4 h-4" />
                  Abrir no Bitrix
                </a>
              )}
              {audit.link_conversa && (
                <a
                  href={audit.link_conversa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 rounded-lg transition-colors border border-cyan-500/30"
                >
                  <ExternalLink className="w-4 h-4" />
                  Ver Conversa
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-gray-900 border-t border-cyan-500/30 px-6 py-4 flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-600 text-white rounded-lg transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
          <button
            onClick={onClose}
            disabled={saving}
            className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
