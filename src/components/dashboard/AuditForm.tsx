import { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Audit {
  id?: string;
  nome_negocio: string;
  consultor: string;
  resultado_avaliacao: string;
  motivo_inconsistencia: string;
  observacoes: string;
}

interface AuditFormProps {
  record: Audit | null;
  onSave: () => void;
  onCancel: () => void;
  isEditing: boolean;
}

const inconsistencyTypes = [
  'Aluno Duplicado',
  'Aluno não iniciou tratativa',
  'Aluno sem interesse',
  'Cadastro para receber informações',
  'Dados incorretos',
  'Erro de sistema',
  'Falta de documentação',
  'Negócio teste',
  'Não finalizou matrícula',
  'Pago Digito',
  'Qualidade'
];

export default function AuditForm({ record, onSave, onCancel, isEditing }: AuditFormProps) {
  const { profile } = useAuth();
  const [formData, setFormData] = useState<Audit>({
    nome_negocio: '',
    consultor: '',
    resultado_avaliacao: 'PENDENTE',
    motivo_inconsistencia: '',
    observacoes: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (record) {
      setFormData(record);
    }
  }, [record]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile || !record?.id) {
      alert('Erro: dados necessários não encontrados');
      return;
    }

    setIsSaving(true);

    try {
      const updateData: any = {
        resultado_avaliacao: formData.resultado_avaliacao,
        observacoes: formData.observacoes || '',
        data_auditoria: new Date().toISOString(),
        auditor: profile.full_name || profile.email,
      };

      // Limpar motivo se o status for PENDENTE
      if (formData.resultado_avaliacao === 'PENDENTE') {
        updateData.motivo_inconsistencia = '';
      } else {
        updateData.motivo_inconsistencia = formData.motivo_inconsistencia || '';
      }

      const { error } = await supabase
        .from('audits')
        .update(updateData)
        .eq('id', record.id);

      if (error) throw error;

      alert('Auditoria atualizada com sucesso!');
      onSave();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar auditoria');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-slate-900/50 backdrop-blur-xl border-cyan-500/30">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-cyan-400 text-base">
            {isEditing ? 'Editar Auditoria' : 'Nova Auditoria'}
          </CardTitle>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-cyan-300/70 text-sm font-medium mb-1">
                Nome do Negócio
              </label>
              <input
                type="text"
                value={formData.nome_negocio}
                onChange={(e) => setFormData({ ...formData, nome_negocio: e.target.value })}
                className="w-full px-3 py-2 bg-slate-800 text-white border border-cyan-500/30 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
                required
              />
            </div>

            <div>
              <label className="block text-cyan-300/70 text-sm font-medium mb-1">
                Consultor
              </label>
              <input
                type="text"
                value={formData.consultor}
                onChange={(e) => setFormData({ ...formData, consultor: e.target.value })}
                className="w-full px-3 py-2 bg-slate-800 text-white border border-cyan-500/30 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
                required
              />
            </div>

            <div>
              <label className="block text-cyan-300/70 text-sm font-medium mb-1">
                Resultado da Avaliação
              </label>
              <select
                value={formData.resultado_avaliacao}
                onChange={(e) => setFormData({ ...formData, resultado_avaliacao: e.target.value })}
                className="w-full px-3 py-2 bg-slate-800 text-white border border-cyan-500/30 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
              >
                <option value="PENDENTE">Pendente</option>
                <option value="REGULAR">Regular</option>
                <option value="INCONSISTÊNCIA">Inconsistência</option>
                <option value="ERRO CONVERSA">Erro Conversa</option>
              </select>
            </div>

            {(formData.resultado_avaliacao === 'INCONSISTÊNCIA' || formData.resultado_avaliacao === 'REGULAR' || formData.resultado_avaliacao === 'ERRO CONVERSA') && (
              <div>
                <label className="block text-cyan-300/70 text-sm font-medium mb-1">
                  {formData.resultado_avaliacao === 'REGULAR' ? 'Motivo' : formData.resultado_avaliacao === 'ERRO CONVERSA' ? 'Motivo do Erro' : 'Motivo da Inconsistência'}
                </label>
                <select
                  value={formData.motivo_inconsistencia}
                  onChange={(e) => setFormData({ ...formData, motivo_inconsistencia: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 text-white border border-cyan-500/30 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
                >
                  <option value="">Selecione o motivo</option>
                  {formData.resultado_avaliacao === 'REGULAR' ? (
                    <>
                      <option value="Qualidade">Qualidade</option>
                      <option value="OK">OK</option>
                    </>
                  ) : (
                    inconsistencyTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))
                  )}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-cyan-300/70 text-sm font-medium mb-1">
              Observações
            </label>
            <textarea
              value={formData.observacoes}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 bg-slate-800 text-white border border-cyan-500/30 rounded-lg text-sm focus:outline-none focus:border-cyan-400"
              placeholder="Adicione observações sobre a auditoria..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
