import { useState, useEffect } from 'react';
import { X, AlertTriangle, CheckCircle, XCircle, ExternalLink, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface InconsistencyModalProps {
  audit: {
    id: string;
    nome_negocio: string;
    consultor: string;
    curso?: string;
    data_auditoria: string | null;
    bitrix_deal_link: string | null;
    bitrix_deal_id?: string;
    link_conversa?: string;
    motivo_inconsistencia: string | null;
    resultado_avaliacao: string;
  } | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function InconsistencyModal({ audit, onClose, onSaved }: InconsistencyModalProps) {
  const [decisionType, setDecisionType] = useState<'justify' | 'not_approve' | ''>('');
  const [justificationText, setJustificationText] = useState('');
  const [saving, setSaving] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('id', user.id)
        .single();

      if (profile) {
        setCurrentUser({
          id: profile.id,
          name: profile.full_name || user.email || 'Usuário'
        });
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
    }
  };

  if (!audit) return null;

  const isFormValid = () => {
    if (!decisionType) return false;
    if (decisionType === 'justify' && !justificationText.trim()) return false;
    return true;
  };

  const handleSave = async () => {
    if (!isFormValid() || !currentUser) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (audit.resultado_avaliacao !== 'INCONSISTÊNCIA') {
      alert('❌ Este registro não está com status INCONSISTÊNCIA.\n\nApenas registros marcados como inconsistência podem ser tratados.');
      return;
    }

    if (decisionType === 'justify' && !audit.bitrix_deal_id) {
      alert('⚠️ Este registro não possui um ID de negócio do Bitrix.\n\nNão será possível mover o negócio automaticamente.');
    }

    setSaving(true);
    try {
      const treatmentData = {
        audit_id: audit.id,
        bitrix_deal_id: audit.bitrix_deal_id || null,
        bitrix_deal_link: audit.bitrix_deal_link || null,
        omnichat_link: audit.link_conversa || null,
        student_name: audit.nome_negocio,
        consultant_name: audit.consultor,
        course: audit.curso || null,
        audit_date: audit.data_auditoria,
        inconsistency_reason: audit.motivo_inconsistencia || 'Não especificado',
        decision_type: decisionType,
        justification_text: decisionType === 'justify' ? justificationText.trim() : null,
        treated_by_id: currentUser.id,
        treated_by_name: currentUser.name
      };

      console.log('Enviando dados:', treatmentData);

      const { data: treatment, error: treatmentError } = await supabase
        .from('inconsistency_treatments')
        .insert(treatmentData)
        .select()
        .single();

      if (treatmentError) {
        console.error('Erro detalhado ao salvar tratativa:', {
          error: treatmentError,
          message: treatmentError.message,
          details: treatmentError.details,
          hint: treatmentError.hint,
          code: treatmentError.code
        });
        alert(`Erro ao salvar tratativa: ${treatmentError.message}\n\nDetalhes: ${treatmentError.details || 'Nenhum detalhe adicional'}\n\nCódigo: ${treatmentError.code || 'N/A'}`);
        throw treatmentError;
      }

      console.log('Tratativa salva com sucesso:', treatment);

      let bitrixSuccess = false;

      if (decisionType === 'justify' && audit.bitrix_deal_id) {
        try {
          console.log('🔄 Iniciando movimentação do negócio no Bitrix...');
          console.log(`📋 Deal ID: ${audit.bitrix_deal_id}`);
          console.log(`📝 Treatment ID: ${treatment.id}`);

          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/move-bitrix-deal`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                dealId: audit.bitrix_deal_id,
                treatmentId: treatment.id,
                justification: justification
              })
            }
          );

          console.log(`📊 Status da resposta: ${response.status}`);

          const result = await response.json();
          console.log(`📥 Resposta da edge function:`, result);

          if (!response.ok) {
            console.error('❌ Erro ao mover negócio no Bitrix:', result);
            await supabase
              .from('inconsistency_treatments')
              .update({
                bitrix_moved_successfully: false,
                bitrix_error_message: result.error || 'Erro ao mover negócio no Bitrix'
              })
              .eq('id', treatment.id);
          } else {
            console.log('✅ Negócio movido com sucesso no Bitrix!');
            console.log('📊 Detalhes:', result);
            if (result.commentAdded) {
              console.log('💬 Comentário adicionado no Bitrix!');
            } else if (result.commentError) {
              console.warn('⚠️ Negócio movido, mas houve erro ao adicionar comentário:', result.commentError);
            }
            bitrixSuccess = true;
            await supabase
              .from('inconsistency_treatments')
              .update({
                bitrix_moved_successfully: true
              })
              .eq('id', treatment.id);
          }
        } catch (bitrixError) {
          console.error('Erro ao chamar edge function:', bitrixError);
          await supabase
            .from('inconsistency_treatments')
            .update({
              bitrix_moved_successfully: false,
              bitrix_error_message: bitrixError instanceof Error ? bitrixError.message : 'Erro ao comunicar com o Bitrix'
            })
            .eq('id', treatment.id);
        }
      }

      const newStatus = decisionType === 'justify' ? 'JUSTIFICADA' : 'NÃO APROVADA';
      console.log(`Atualizando status da auditoria ${audit.id} para: ${newStatus}`);

      const { error: auditUpdateError } = await supabase
        .from('audits')
        .update({
          resultado_avaliacao: newStatus
        })
        .eq('id', audit.id);

      if (auditUpdateError) {
        console.error('Erro ao atualizar status da auditoria:', auditUpdateError);
        alert(`Tratativa salva, mas houve erro ao atualizar o status da auditoria: ${auditUpdateError.message}`);
      } else {
        console.log(`Status da auditoria atualizado com sucesso para: ${newStatus}`);
      }

      if (decisionType === 'justify' && audit.bitrix_deal_id) {
        if (bitrixSuccess) {
          alert('Tratativa salva com sucesso!\n\n✅ Auditoria marcada como JUSTIFICADA\n✅ Negócio movido para "Aprovado Alexandre" no Bitrix\n💬 Justificativa adicionada como comentário');
        } else {
          alert('Tratativa salva com sucesso!\n\n✅ Auditoria marcada como JUSTIFICADA\n⚠️ Houve erro ao mover o negócio no Bitrix (verifique o console)');
        }
      } else {
        alert('Tratativa salva com sucesso!\n\n✅ Auditoria marcada como NÃO APROVADA');
      }

      onSaved();
      onClose();
    } catch (error) {
      console.error('Erro geral ao salvar tratativa:', error);
      if (error instanceof Error) {
        alert(`Erro inesperado: ${error.message}`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-cyan-500/30 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-slate-900 border-b border-cyan-500/30 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400" />
            <h2 className="text-xl font-bold text-white">Tratativa de Inconsistência</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-cyan-500/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-cyan-300" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-slate-800/50 border border-cyan-500/20 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-cyan-300 mb-3 uppercase tracking-wide">
              Informações do Negócio
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-cyan-300/70 font-medium">Nome do Aluno</label>
                <p className="text-white mt-1">{audit.nome_negocio}</p>
              </div>

              <div>
                <label className="text-xs text-cyan-300/70 font-medium">Consultor Responsável</label>
                <p className="text-white mt-1">{audit.consultor}</p>
              </div>

              {audit.curso && (
                <div>
                  <label className="text-xs text-cyan-300/70 font-medium">Curso</label>
                  <p className="text-white mt-1">{audit.curso}</p>
                </div>
              )}

              {audit.data_auditoria && (
                <div>
                  <label className="text-xs text-cyan-300/70 font-medium">Data e Hora da Auditoria</label>
                  <p className="text-white mt-1">
                    {new Date(audit.data_auditoria).toLocaleString('pt-BR')}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-cyan-500/20">
              <label className="text-xs text-cyan-300/70 font-medium">Resultado da Auditoria</label>
              <div className="mt-2">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-500/20 text-red-300 border border-red-500/30 rounded-lg text-sm font-medium">
                  <AlertTriangle className="w-4 h-4" />
                  {audit.resultado_avaliacao}
                </span>
              </div>
            </div>

            {audit.motivo_inconsistencia && (
              <div className="mt-4 pt-4 border-t border-cyan-500/20">
                <label className="text-xs text-cyan-300/70 font-medium">Motivo da Inconsistência</label>
                <p className="text-white mt-2 bg-slate-900/50 p-3 rounded border border-cyan-500/20">
                  {audit.motivo_inconsistencia}
                </p>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-cyan-500/20 flex gap-3">
              {audit.bitrix_deal_link && (
                <a
                  href={audit.bitrix_deal_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-lg transition-colors text-sm"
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
                  className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-lg transition-colors text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  Ver Conversa
                </a>
              )}
            </div>
          </div>

          <div className="bg-slate-800/50 border border-cyan-500/20 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-cyan-300 mb-3 uppercase tracking-wide">
              Decisão <span className="text-red-400">*</span>
            </h3>

            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3 bg-slate-900/50 border-2 border-cyan-500/20 rounded-lg cursor-pointer hover:border-green-500/50 transition-colors">
                <input
                  type="radio"
                  name="decision"
                  value="justify"
                  checked={decisionType === 'justify'}
                  onChange={(e) => setDecisionType(e.target.value as 'justify')}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <span className="font-medium text-white">Justificar</span>
                  </div>
                  <p className="text-xs text-cyan-300/70 mt-1">
                    O negócio será movido automaticamente para a etapa "Aprovado Alexandre" no Bitrix
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 bg-slate-900/50 border-2 border-cyan-500/20 rounded-lg cursor-pointer hover:border-red-500/50 transition-colors">
                <input
                  type="radio"
                  name="decision"
                  value="not_approve"
                  checked={decisionType === 'not_approve'}
                  onChange={(e) => setDecisionType(e.target.value as 'not_approve')}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-red-400" />
                    <span className="font-medium text-white">Não Aprovar</span>
                  </div>
                  <p className="text-xs text-cyan-300/70 mt-1">
                    O negócio permanecerá na etapa atual e não será aprovado
                  </p>
                </div>
              </label>
            </div>

            {decisionType === 'justify' && (
              <div className="mt-4 pt-4 border-t border-cyan-500/20">
                <label className="block text-sm font-medium text-cyan-300 mb-2">
                  Justificativa <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={justificationText}
                  onChange={(e) => setJustificationText(e.target.value)}
                  placeholder="Digite a justificativa para aprovação deste negócio..."
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-cyan-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 resize-none"
                  required
                />
                <p className="text-xs text-cyan-300/70 mt-2">
                  A justificativa é obrigatória e será registrada para auditoria
                </p>
              </div>
            )}
          </div>

          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-sm text-blue-200">
                <p className="font-medium mb-1">Atenção</p>
                <p className="text-blue-200/80">
                  Todas as ações serão registradas com seu nome, data e hora.
                  {decisionType === 'justify' && ' Se escolher justificar, o negócio será automaticamente movido no Bitrix para aprovação.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-slate-900 border-t border-cyan-500/30 p-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-cyan-500/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!isFormValid() || saving}
            className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando...
              </>
            ) : (
              'Salvar Tratativa'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
