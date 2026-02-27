import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Clock, ExternalLink, Save, X, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';
import { useIntervalWhenVisible } from '../hooks/usePageVisibility';

interface Audit {
  id: string;
  nome_negocio: string;
  nome_candidato: string | null;
  codigo_aluno: string | null;
  consultor: string;
  curso: string | null;
  bitrix_deal_id: string | null;
  bitrix_deal_link: string | null;
  link_conversa: string | null;
  data_mudanca_etapa: string | null;
  data_importacao: string;
  resultado_avaliacao: string;
  motivo_inconsistencia: string | null;
  observacoes: string | null;
  auditor: string | null;
  data_auditoria: string | null;
}

interface InconsistencyType {
  id: string;
  name: string;
  active: boolean;
}

export function Auditoria() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterConsultor, setFilterConsultor] = useState('TODOS');
  const [editingRecord, setEditingRecord] = useState<Audit | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [inconsistencyTypes, setInconsistencyTypes] = useState<InconsistencyType[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const loadAudits = async () => {
    try {
      console.log('🔍 Buscando auditorias...');
      console.log('👤 Usuário atual:', profile);

      const { data, error } = await supabase
        .from('audits')
        .select('*')
        .eq('resultado_avaliacao', 'PENDENTE')
        .order('data_importacao', { ascending: false });

      if (error) {
        console.error('❌ Erro ao buscar auditorias:', error);
        throw error;
      }

      console.log('✅ Auditorias encontradas:', data?.length || 0);
      console.log('📋 Dados:', data);

      setAudits(data || []);
    } catch (error) {
      console.error('Error loading audits:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadInconsistencyTypes = async () => {
    try {
      const types: InconsistencyType[] = [
        { id: '1', name: 'Aluno Duplicado', active: true },
        { id: '2', name: 'Aluno não iniciou tratativa', active: true },
        { id: '3', name: 'Aluno sem interesse', active: true },
        { id: '4', name: 'Cadastro para receber informações', active: true },
        { id: '5', name: 'Dados incorretos', active: true },
        { id: '6', name: 'Erro de sistema', active: true },
        { id: '7', name: 'Falta de documentação', active: true },
        { id: '8', name: 'Negócio teste', active: true },
        { id: '9', name: 'Não finalizou matrícula', active: true },
        { id: '10', name: 'Pago Digito', active: true },
        { id: '11', name: 'Qualidade', active: true },
      ];
      setInconsistencyTypes(types);
    } catch (error) {
      console.error('Error loading inconsistency types:', error);
    }
  };

  useEffect(() => {
    loadAudits();
    loadInconsistencyTypes();
  }, []);

  useIntervalWhenVisible(loadAudits, 5000);

  const consultores = [...new Set(audits.map(a => a.consultor))].filter(Boolean);

  const filteredAudits = audits.filter(audit => {
    const matchSearch =
      audit.nome_negocio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.codigo_aluno?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.curso?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.nome_candidato?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchConsultor = filterConsultor === 'TODOS' || audit.consultor === filterConsultor;

    return matchSearch && matchConsultor;
  });

  const handleEdit = (record: Audit) => {
    setEditingRecord({
      ...record,
      resultado_avaliacao: record.resultado_avaliacao || 'PENDENTE',
      motivo_inconsistencia: record.motivo_inconsistencia || '',
      observacoes: record.observacoes || '',
    });
    setShowEditDialog(true);
  };

  const handleSave = async () => {
    if (!editingRecord || !profile) return;
    if (isSaving) return;

    // Validação: motivo é obrigatório para REGULAR e INCONSISTÊNCIA
    if (
      (editingRecord.resultado_avaliacao === 'REGULAR' ||
       editingRecord.resultado_avaliacao === 'INCONSISTÊNCIA') &&
      !editingRecord.motivo_inconsistencia
    ) {
      alert('❌ Por favor, selecione o motivo');
      return;
    }

    setIsSaving(true);
    console.log('💾 Salvando auditoria...');

    try {
      const updateData: any = {
        resultado_avaliacao: editingRecord.resultado_avaliacao,
        motivo_inconsistencia: editingRecord.motivo_inconsistencia || '',
        observacoes: editingRecord.observacoes || '',
        data_auditoria: new Date().toISOString(),
        auditor: profile.full_name || profile.email,
      };

      console.log('📝 Dados a serem salvos:', updateData);

      const { error } = await supabase
        .from('audits')
        .update(updateData)
        .eq('id', editingRecord.id);

      if (error) {
        console.error('❌ Erro ao salvar:', error);
        throw error;
      }

      console.log('✅ Auditoria salva com sucesso!');

      if (updateData.resultado_avaliacao === 'INCONSISTÊNCIA' && editingRecord.bitrix_deal_id) {
        try {
          const BITRIX_WEBHOOK = 'https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s/';
          const CATEGORY_ID = 16;

          const stagesResponse = await fetch(`${BITRIX_WEBHOOK}crm.status.list`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filter: {
                ENTITY_ID: `DEAL_STAGE_${CATEGORY_ID}`
              }
            })
          });

          const stagesData = await stagesResponse.json();
          console.log('Etapas do pipeline:', stagesData);

          let stageInconsistencia = null;
          if (stagesData.result) {
            stageInconsistencia = stagesData.result.find((stage: any) =>
              stage.NAME && stage.NAME.toLowerCase().includes('inconsist')
            );
          }

          const STAGE_ID = stageInconsistencia?.STATUS_ID || 'C16:PREPAYMENT_INVOICE';
          console.log('Stage ID para Inconsistência:', STAGE_ID);

          const updateResponse = await fetch(`${BITRIX_WEBHOOK}crm.deal.update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: editingRecord.bitrix_deal_id,
              fields: {
                STAGE_ID: STAGE_ID
              }
            })
          });

          const updateBitrixData = await updateResponse.json();
          console.log('Resposta atualização Bitrix:', updateBitrixData);

          const comentario = `🔴 [AUDITORIA - INCONSISTÊNCIA DETECTADA]\n\n📋 Motivo: ${editingRecord.motivo_inconsistencia}\n\n💬 Observações:\n${editingRecord.observacoes || 'Nenhuma observação adicional'}`;

          const commentResponse = await fetch(`${BITRIX_WEBHOOK}crm.timeline.comment.add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fields: {
                ENTITY_ID: editingRecord.bitrix_deal_id,
                ENTITY_TYPE: 'deal',
                COMMENT: comentario
              }
            })
          });

          const commentData = await commentResponse.json();
          console.log('Resposta comentário Bitrix:', commentData);

          if (updateBitrixData.result) {
            alert('✅ Auditoria salva e Bitrix24 atualizado com sucesso!');
          } else {
            alert('⚠️ Auditoria salva, mas verifique se o Bitrix24 foi atualizado');
          }
        } catch (bitrixError) {
          console.error('Erro ao atualizar Bitrix24:', bitrixError);
          alert('⚠️ Auditoria salva, mas houve erro ao atualizar Bitrix24');
        }
      } else {
        alert('✅ Auditoria salva com sucesso!');
      }

      setShowEditDialog(false);
      setEditingRecord(null);
      setIsSaving(false);

      // Refetch para atualizar a lista
      await loadAudits();
    } catch (error) {
      console.error('❌ Erro ao salvar:', error);
      alert('❌ Erro ao salvar auditoria. Verifique suas permissões.');
      setIsSaving(false);
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-950' : 'bg-gray-50'}`}>
      <div className="w-full px-6 py-6">
        <div className="mb-6">
          <Link to="/">
            <button className={`mb-4 px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
              theme === 'dark'
                ? 'text-cyan-300 hover:text-cyan-200 bg-cyan-500/10 border border-cyan-500/30'
                : 'text-blue-600 hover:text-blue-700 bg-blue-50 border border-blue-200'
            }`}>
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </button>
          </Link>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className={`text-3xl font-bold uppercase tracking-tight ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                AUDITORIA
              </h1>
              <p className={`mt-2 text-sm font-medium ${
                theme === 'dark' ? 'text-cyan-100' : 'text-gray-600'
              }`}>
                Revise e audite os registros pendentes
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className={`px-5 py-2 rounded-lg font-bold text-lg ${
                theme === 'dark' ? 'bg-yellow-400 text-gray-900' : 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300'
              }`}>
                {filteredAudits.length} Pendentes
              </div>
            </div>
          </div>
        </div>

        <div className={`p-4 mb-6 rounded-xl ${
          theme === 'dark' ? 'bg-gray-900/50 backdrop-blur-xl border border-cyan-500/30' : 'bg-white border border-gray-200 shadow-sm'
        }`}>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                  theme === 'dark' ? 'text-cyan-400' : 'text-gray-400'
                }`} />
                <input
                  type="text"
                  placeholder="Buscar por nome, código, curso ou candidato..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-800 text-white placeholder:text-gray-400 border border-cyan-500/30'
                      : 'bg-gray-50 text-gray-900 placeholder:text-gray-500 border border-gray-300'
                  }`}
                />
              </div>
            </div>

            <select
              value={filterConsultor}
              onChange={(e) => setFilterConsultor(e.target.value)}
              className={`w-full md:w-48 px-4 py-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 text-white border border-cyan-500/30'
                  : 'bg-gray-50 text-gray-900 border border-gray-300'
              }`}
            >
              <option value="TODOS">Todos os Consultores</option>
              {consultores.map((consultor) => (
                <option key={consultor} value={consultor}>
                  {consultor}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={`rounded-xl shadow-lg overflow-hidden ${
          theme === 'dark' ? 'bg-gray-800 border border-cyan-500/20' : 'bg-white border border-gray-200'
        }`}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                <tr>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Status</th>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Aluno</th>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Candidato</th>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Código</th>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Consultor</th>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Curso</th>
                  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Data Auditoria</th>
                  <th className={`px-4 py-3 text-center text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Bitrix</th>
                  <th className={`px-4 py-3 text-right text-xs font-semibold uppercase ${
                    theme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                  }`}>Ações</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center">
                      <div className="flex items-center justify-center">
                        <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${
                          theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
                        }`}></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredAudits.length === 0 ? (
                  <tr>
                    <td colSpan={9} className={`px-4 py-8 text-center text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      Nenhum registro pendente
                    </td>
                  </tr>
                ) : (
                  filteredAudits.map((audit) => (
                    <tr key={audit.id} className={theme === 'dark' ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${
                          theme === 'dark'
                            ? 'bg-yellow-400/20 text-yellow-300 border border-yellow-400/30'
                            : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                        }`}>
                          <Clock className="w-3 h-3" />
                          PENDENTE
                        </span>
                      </td>
                      <td className={`px-4 py-3 font-medium text-sm ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{audit.nome_negocio}</td>
                      <td className={`px-4 py-3 text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>{audit.nome_candidato || '-'}</td>
                      <td className={`px-4 py-3 font-mono text-xs ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                      }`}>{audit.codigo_aluno || '-'}</td>
                      <td className={`px-4 py-3 text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>{audit.consultor}</td>
                      <td className={`px-4 py-3 text-xs ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>{audit.curso || '-'}</td>
                      <td className={`px-4 py-3 text-sm ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {audit.data_mudanca_etapa
                          ? (() => {
                              try {
                                return format(parseISO(audit.data_mudanca_etapa), 'dd/MM/yyyy HH:mm', { locale: ptBR });
                              } catch {
                                return audit.data_mudanca_etapa;
                              }
                            })()
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {audit.bitrix_deal_link && (
                          <a
                            href={audit.bitrix_deal_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center justify-center p-1 rounded transition-colors ${
                              theme === 'dark'
                                ? 'text-blue-400 hover:bg-blue-500/10'
                                : 'text-blue-600 hover:bg-blue-50'
                            }`}
                            title="Ver no Bitrix24"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleEdit(audit)}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                            theme === 'dark'
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          Auditar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className={`text-sm font-medium text-right mt-4 ${
          theme === 'dark' ? 'text-cyan-100' : 'text-gray-600'
        }`}>
          Exibindo {filteredAudits.length} de {audits.length} registros pendentes
        </div>
      </div>

      {showEditDialog && editingRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className={`px-6 py-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Auditar Registro
              </h2>
            </div>

            <div className="p-6 space-y-6">
              <div className={`p-4 rounded-lg space-y-3 ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Aluno:</span>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {editingRecord.nome_negocio}
                    </p>
                  </div>
                  <div>
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Candidato:</span>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {editingRecord.nome_candidato || '-'}
                    </p>
                  </div>
                  <div>
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Consultor:</span>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {editingRecord.consultor}
                    </p>
                  </div>
                  <div>
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Curso:</span>
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {editingRecord.curso || '-'}
                    </p>
                  </div>
                  {editingRecord.bitrix_deal_link && (
                    <div className="col-span-2">
                      <a
                        href={editingRecord.bitrix_deal_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-2 text-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Ver negócio no Bitrix24
                      </a>
                    </div>
                  )}
                  {editingRecord.link_conversa && (
                    <div className="col-span-2">
                      <a
                        href={editingRecord.link_conversa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-2 text-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Ver conversa
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-700'}`}>
                  Resultado da Avaliação *
                </label>
                <select
                  value={editingRecord.resultado_avaliacao}
                  onChange={(e) =>
                    setEditingRecord({ ...editingRecord, resultado_avaliacao: e.target.value })
                  }
                  className={`w-full px-4 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white border-gray-600'
                      : 'bg-white text-gray-900 border-gray-300'
                  } border`}
                  required
                >
                  <option value="PENDENTE">Pendente</option>
                  <option value="EM CONFERÊNCIA">Em Conferência</option>
                  <option value="ERRO CONVERSA">Erro Conversa</option>
                  <option value="REGULAR">Regular</option>
                  <option value="INCONSISTÊNCIA">Inconsistência</option>
                </select>
              </div>

              {(editingRecord.resultado_avaliacao === 'INCONSISTÊNCIA' || editingRecord.resultado_avaliacao === 'REGULAR') && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-700'}`}>
                    {editingRecord.resultado_avaliacao === 'REGULAR' ? 'Motivo *' : 'Motivo da Inconsistência *'}
                  </label>
                  <select
                    value={editingRecord.motivo_inconsistencia}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, motivo_inconsistencia: e.target.value })
                    }
                    className={`w-full px-4 py-2 rounded-lg ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-white border-gray-600'
                        : 'bg-white text-gray-900 border-gray-300'
                    } border`}
                  >
                    <option value="">Selecione o motivo</option>
                    {editingRecord.resultado_avaliacao === 'REGULAR' ? (
                      <>
                        <option value="Qualidade">Qualidade</option>
                        <option value="OK">OK</option>
                      </>
                    ) : (
                      inconsistencyTypes.map((type) => (
                        <option key={type.id} value={type.name}>
                          {type.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-700'}`}>
                  Observações
                </label>
                <textarea
                  value={editingRecord.observacoes || ''}
                  onChange={(e) =>
                    setEditingRecord({ ...editingRecord, observacoes: e.target.value })
                  }
                  placeholder="Adicione observações sobre a auditoria..."
                  rows={4}
                  className={`w-full px-4 py-2 rounded-lg ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white border-gray-600 placeholder:text-gray-400'
                      : 'bg-white text-gray-900 border-gray-300 placeholder:text-gray-500'
                  } border`}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowEditDialog(false);
                    setEditingRecord(null);
                  }}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <X className="w-4 h-4 inline mr-2" />
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className={`px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors ${
                    isSaving ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <Save className="w-4 h-4 inline mr-2" />
                  {isSaving ? 'Salvando...' : 'Salvar Auditoria'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
