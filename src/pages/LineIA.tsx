import { useState, useEffect } from 'react';
import { Upload, CheckCircle, AlertTriangle, XCircle, Eye, Download, RefreshCw } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import {
  normalizeLead,
  detectInternalDuplicates,
  LeadWithDuplicateInfo,
  generatePhoneVariations
} from '../lib/leadNormalization';

type ImportStep =
  | 'upload'
  | 'preprocessing'
  | 'validating'
  | 'confirmation'
  | 'sending'
  | 'completed';

interface ImportSession {
  id: string;
  step: ImportStep;
  filename: string;
  totalRows: number;
  duplicatesRemoved: number;
  validated: number;
  readyToSend: number;
  blocked: number;
  leads: LeadWithDuplicateInfo[];
  timestamp: number;
  removedByMensalidade?: number;
  removedByInscrito?: number;
}

const BITRIX_BASE_URL = 'https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s/';

export function LineIA() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<ImportStep>('upload');
  const [session, setSession] = useState<ImportSession | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [sendingProgress, setSendingProgress] = useState(0);
  const [finalReport, setFinalReport] = useState<any>(null);
  const [validationProgress, setValidationProgress] = useState({ current: 0, total: 0 });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem('lineIA_import_session');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Só restaura a sessão se estiver em 'confirmation' ou 'completed'
        if (parsed.step === 'confirmation' || parsed.step === 'completed') {
          setSession(parsed);
          setCurrentStep(parsed.step);
        } else {
          // Limpa sessões incompletas (upload, preprocessing, validating, sending)
          console.log('Limpando sessão incompleta...');
          sessionStorage.removeItem('lineIA_import_session');
        }
      } catch (error) {
        console.error('Error loading session:', error);
        sessionStorage.removeItem('lineIA_import_session');
      }
    }
  }, []);

  useEffect(() => {
    if (session) {
      sessionStorage.setItem('lineIA_import_session', JSON.stringify(session));
    }
  }, [session]);

  const parseFile = (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

      if (fileExtension === '.csv') {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const text = e.target?.result as string;
            const lines = text.split('\n');
            const headers = lines[0].split(',').map(h => h.trim());

            const data: any[] = [];
            for (let i = 1; i < lines.length; i++) {
              if (!lines[i].trim()) continue;

              const values = lines[i].split(',');
              const row: any = {};
              headers.forEach((header, idx) => {
                row[header] = values[idx]?.trim() || '';
              });
              data.push(row);
            }
            resolve(data);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = (error) => reject(error);
        reader.readAsText(file);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData: any[] = XLSX.utils.sheet_to_json(firstSheet);
            resolve(jsonData);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = (error) => reject(error);
        reader.readAsArrayBuffer(file);
      }
    });
  };

  const isMensalidadePaga = (mensalidade: string | undefined): boolean => {
    if (!mensalidade) return false;
    const lower = mensalidade.toString().toLowerCase();
    return lower.includes('pago') || lower.includes('quitado') || lower.includes('isento');
  };

  const isInscritoPor6111 = (inscritoPor: string | undefined): boolean => {
    if (!inscritoPor) return false;
    return inscritoPor.toString().trim() === '6111 DIGITAL';
  };

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setIsProcessing(true);
    setCurrentStep('preprocessing');

    try {
      const rawData = await parseFile(file);
      const totalOriginal = rawData.length;

      console.log('Total de linhas no arquivo:', totalOriginal);
      console.log('Primeira linha exemplo:', rawData[0]);

      const normalized = rawData.map(row => normalizeLead(row));

      console.log('Exemplo de lead normalizado:', normalized[0]);
      console.log('Telefone normalizado:', normalized[0]?.normalizedPhone);
      console.log('Erros de validação:', normalized[0]?.validationErrors);

      const withDuplicates = detectInternalDuplicates(normalized);

      const uniqueLeads = withDuplicates.filter(lead => !lead.isDuplicate);
      const duplicates = withDuplicates.filter(lead => lead.isDuplicate);

      const removidosMensalidade = uniqueLeads.filter(l =>
        l.validationErrors.some(e => e.includes('Mensalidade'))
      ).length;

      const removidosInscrito = uniqueLeads.filter(l =>
        l.validationErrors.some(e => e.includes('Inscrito por'))
      ).length;

      const newSession: ImportSession = {
        id: crypto.randomUUID(),
        step: 'validating',
        filename: file.name,
        totalRows: totalOriginal,
        duplicatesRemoved: duplicates.length,
        validated: 0,
        readyToSend: 0,
        blocked: 0,
        leads: uniqueLeads,
        timestamp: Date.now(),
        removedByMensalidade: removidosMensalidade,
        removedByInscrito: removidosInscrito
      };

      setSession(newSession);
      setCurrentStep('validating');

      await validateAgainstBitrix(newSession);

    } catch (error) {
      console.error('Error processing file:', error);
      alert('Erro ao processar arquivo. Verifique o formato e tente novamente.');
      setIsProcessing(false);
      setCurrentStep('upload');
    }
  };

  const validateAgainstBitrix = async (sessionData: ImportSession) => {
    try {
      setErrorMessage(null);
      const leadsToValidate = sessionData.leads;
      let validated = 0;
      let readyToSend = 0;
      let blocked = 0;

      setValidationProgress({ current: 0, total: leadsToValidate.length });
      console.log(`Iniciando validação de ${leadsToValidate.length} leads...`);

      for (const lead of leadsToValidate) {
        if (!lead.normalizedPhone) {
          lead.isDuplicate = true;
          lead.duplicateReason = 'Telefone inválido';
          blocked++;
          console.log('❌ Lead bloqueado: Telefone inválido');
          continue;
        }

        // PASSO 1: VERIFICAR NO BANCO DE DADOS INTERNO (PRIORIDADE)
        console.log(`🔍 Verificando telefone ${lead.normalizedPhone} no banco interno...`);

        const { data: duplicateCheck, error: duplicateError } = await supabase
          .rpc('check_phone_duplicate', {
            p_telefone_normalizado: lead.normalizedPhone,
            p_import_session_id: null
          });

        if (duplicateError) {
          console.error('Erro ao verificar duplicidade:', duplicateError);
        } else if (duplicateCheck && duplicateCheck.is_duplicate) {
          // BLOQUEADO: Telefone já existe no sistema interno
          lead.isDuplicate = true;
          lead.duplicateReason = duplicateCheck.duplicate_reason || 'Telefone já enviado anteriormente';
          blocked++;
          console.log(`🚫 BLOQUEADO: ${lead.duplicateReason}`);
          validated++;
          continue;
        } else {
          console.log('✅ Telefone não encontrado no banco interno, verificando Bitrix...');
        }

        // PASSO 2: VERIFICAR NO BITRIX24 (apenas se não foi bloqueado internamente)
        const phoneVariations = generatePhoneVariations(lead.normalizedPhone);
        console.log(`Variações a buscar no Bitrix: ${phoneVariations.join(', ')}`);

        let existsInBitrix = false;
        for (const phoneVar of phoneVariations) {
          const url = `${BITRIX_BASE_URL}crm.contact.list.json?filter[PHONE]=${phoneVar}`;

          const response = await fetch(url, { method: 'GET' });
          const data = await response.json();

          console.log(`Resposta Bitrix para ${phoneVar}:`, {
            result: data.result?.length || 0,
            total: data.total,
            error: data.error
          });

          if (data.error) {
            console.error('Erro na API Bitrix24:', data.error);
          }

          if (data.result && data.result.length > 0) {
            existsInBitrix = true;
            lead.isDuplicate = true;
            lead.duplicateReason = `Telefone já existente no Bitrix24 (${phoneVar})`;
            blocked++;
            console.log(`❌ DUPLICADO no Bitrix: Telefone ${phoneVar}`);
            break;
          }
        }

        // PASSO 3: VALIDAR REGRAS DE NEGÓCIO
        if (!existsInBitrix) {
          if (lead.validationErrors.length === 0) {
            readyToSend++;
            console.log('✅ Lead aprovado para envio');
          } else {
            lead.isDuplicate = true;
            lead.duplicateReason = lead.validationErrors.join(', ');
            blocked++;
            console.log(`⚠️ Lead bloqueado por regras: ${lead.validationErrors.join(', ')}`);
          }
        }

        validated++;
        setValidationProgress({ current: validated, total: leadsToValidate.length });

        if (validated % 10 === 0) {
          console.log(`Progresso: ${validated}/${leadsToValidate.length} leads validados`);
        }
      }

      console.log('Resumo da validação:', {
        total: leadsToValidate.length,
        validados: validated,
        prontos: readyToSend,
        bloqueados: blocked
      });

      const updatedSession = {
        ...sessionData,
        step: 'confirmation' as ImportStep,
        validated,
        readyToSend,
        blocked
      };

      setSession(updatedSession);
      setCurrentStep('confirmation');
      setIsProcessing(false);

    } catch (error) {
      console.error('Error validating against Bitrix:', error);
      const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido ao validar leads';
      setErrorMessage(`Erro ao validar contra o Bitrix24: ${errorMsg}`);
      setIsProcessing(false);
      setCurrentStep('upload');
    }
  };

  const handleShowConfirmModal = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmSend = async () => {
    if (!session) return;

    setShowConfirmModal(false);
    setIsProcessing(true);
    setCurrentStep('sending');
    setSendingProgress(0);

    try {
      const { data: importSession } = await supabase
        .from('lead_import_sessions')
        .insert({
          filename: session.filename,
          total_rows: session.totalRows,
          total_loaded: session.totalRows,
          duplicates_removed: session.duplicatesRemoved,
          blocked: session.blocked,
          validated: session.validated,
          status: 'processing',
          created_by: user?.id
        })
        .select()
        .single();

      const leadsToSend = session.leads.filter(lead => !lead.isDuplicate);

      let sent = 0;
      let errors = 0;

      for (let i = 0; i < leadsToSend.length; i++) {
        const lead = leadsToSend[i];

        try {
          const contactResponse = await fetch(`${BITRIX_BASE_URL}crm.contact.add.json`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fields: {
                NAME: lead.normalizedName,
                PHONE: [{ VALUE: lead.normalizedPhone, VALUE_TYPE: 'MOBILE' }]
              }
            })
          });

          const contactData = await contactResponse.json();
          const contactId = contactData.result;

          if (contactId) {
            await fetch(`${BITRIX_BASE_URL}crm.deal.add.json`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fields: {
                  TITLE: lead.normalizedName,
                  CATEGORY_ID: 16,
                  ASSIGNED_BY_ID: 36,
                  CONTACT_ID: contactId,
                  UF_CRM_EMPRESA: 'Unicesumar'
                }
              })
            });

            await supabase.from('lead_import_staging').insert({
              import_session_id: importSession?.id,
              original_data: lead.originalData,
              normalized_phone: lead.normalizedPhone,
              normalized_email: lead.normalizedEmail,
              normalized_name: lead.normalizedName,
              normalized_cpf: lead.normalizedCpf,
              status: 'sent',
              bitrix_contact_id: contactId.toString(),
              created_by: user?.id
            });

            sent++;
          } else {
            errors++;
          }
        } catch (error) {
          console.error('Error sending lead:', error);
          errors++;
        }

        setSendingProgress(Math.round(((i + 1) / leadsToSend.length) * 100));
      }

      await supabase
        .from('lead_import_sessions')
        .update({
          sent,
          errors,
          status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', importSession?.id);

      setFinalReport({
        totalProcessed: session.totalRows,
        sent,
        errors,
        duplicatesRemoved: session.duplicatesRemoved,
        blocked: session.blocked
      });

      setCurrentStep('completed');
      setIsProcessing(false);

    } catch (error) {
      console.error('Error sending leads:', error);
      alert('Erro ao enviar leads. Verifique e tente novamente.');
      setIsProcessing(false);
    }
  };

  const handleResetProcess = () => {
    setSession(null);
    setSelectedFile(null);
    setCurrentStep('upload');
    setFinalReport(null);
    setSendingProgress(0);
    setValidationProgress({ current: 0, total: 0 });
    setErrorMessage(null);
    setIsProcessing(false);
    sessionStorage.removeItem('lineIA_import_session');
  };

  const getStatusColor = (lead: LeadWithDuplicateInfo) => {
    if (lead.isDuplicate) {
      return theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600';
    }
    return theme === 'dark' ? 'text-green-400' : 'text-green-600';
  };

  const getStatusIcon = (lead: LeadWithDuplicateInfo) => {
    if (lead.isDuplicate) {
      return <AlertTriangle className="w-4 h-4" />;
    }
    return <CheckCircle className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      <div className={`rounded-lg border p-6 ${
        theme === 'dark'
          ? 'bg-gray-900 border-cyan-500/20'
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Upload className={`w-6 h-6 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <div>
              <h1 className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Line.IA - Importação Inteligente de Leads
              </h1>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Processo controlado com validação e confirmação manual antes do envio ao Bitrix24
              </p>
            </div>
          </div>

          {currentStep !== 'upload' && !isProcessing && (
            <button
              onClick={handleResetProcess}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Nova Importação
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 mt-6">
          {(['upload', 'preprocessing', 'validating', 'confirmation', 'sending', 'completed'] as ImportStep[]).map((step, index) => {
            const stepLabels = {
              upload: 'Upload',
              preprocessing: 'Processamento',
              validating: 'Validação',
              confirmation: 'Conferência',
              sending: 'Enviando',
              completed: 'Concluído'
            };

            const currentIndex = ['upload', 'preprocessing', 'validating', 'confirmation', 'sending', 'completed'].indexOf(currentStep);
            const isActive = currentIndex >= index;
            const isCurrent = currentStep === step;

            return (
              <div key={step} className="flex items-center gap-2">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold text-sm ${
                  isCurrent
                    ? theme === 'dark'
                      ? 'bg-cyan-500 text-white'
                      : 'bg-blue-600 text-white'
                    : isActive
                    ? theme === 'dark'
                      ? 'bg-green-500 text-white'
                      : 'bg-green-600 text-white'
                    : theme === 'dark'
                    ? 'bg-gray-800 text-gray-500'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  {index + 1}
                </div>
                <span className={`text-sm font-medium ${
                  isActive
                    ? theme === 'dark' ? 'text-white' : 'text-gray-900'
                    : theme === 'dark' ? 'text-gray-600' : 'text-gray-400'
                }`}>
                  {stepLabels[step]}
                </span>
                {index < 5 && (
                  <div className={`w-8 h-0.5 ${
                    isActive
                      ? theme === 'dark' ? 'bg-cyan-500' : 'bg-blue-600'
                      : theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {currentStep === 'upload' && (
        <div className={`rounded-lg border p-8 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="text-center">
            <Upload className={`w-16 h-16 mx-auto mb-4 ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <h2 className={`text-xl font-semibold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Enviar Arquivo de Leads
            </h2>
            <p className={`text-sm mb-6 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Formatos aceitos: CSV, XLSX, XLS
            </p>

            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              <Upload className="w-5 h-5" />
              Selecionar Arquivo
            </label>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className={`rounded-lg border p-4 ${
          theme === 'dark'
            ? 'bg-red-500/10 border-red-500/30'
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-start gap-3">
            <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
              theme === 'dark' ? 'text-red-400' : 'text-red-600'
            }`} />
            <div className="flex-1">
              <h3 className={`font-semibold mb-1 ${
                theme === 'dark' ? 'text-red-400' : 'text-red-700'
              }`}>
                Erro na Validação
              </h3>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-red-300' : 'text-red-600'
              }`}>
                {errorMessage}
              </p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className={`p-1 rounded hover:bg-red-500/20 ${
                theme === 'dark' ? 'text-red-400' : 'text-red-600'
              }`}
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {(currentStep === 'preprocessing' || currentStep === 'validating') && isProcessing && (
        <div className={`rounded-lg border p-8 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="text-center">
            <div className={`animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4 ${
              theme === 'dark' ? 'border-cyan-400' : 'border-blue-600'
            }`}></div>
            <h2 className={`text-xl font-semibold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {currentStep === 'preprocessing' ? 'Processando arquivo...' : 'Validando leads...'}
            </h2>
            <p className={`text-sm mb-4 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Aguarde enquanto verificamos duplicados e validamos os leads
            </p>

            {currentStep === 'validating' && validationProgress.total > 0 && (
              <div className="w-full max-w-md mx-auto">
                <div className={`h-2 rounded-full ${
                  theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'
                }`}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                    style={{ width: `${(validationProgress.current / validationProgress.total) * 100}%` }}
                  />
                </div>
                <p className={`text-sm mt-2 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  {validationProgress.current} de {validationProgress.total} leads validados
                  ({Math.round((validationProgress.current / validationProgress.total) * 100)}%)
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {currentStep === 'confirmation' && session && !isProcessing && (
        <div className="space-y-6">
          {(session.removedByMensalidade! > 0 || session.removedByInscrito! > 0) && (
            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-blue-500/10 border-blue-500/30'
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-start gap-3">
                <Eye className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                  theme === 'dark' ? 'text-blue-400' : 'text-blue-600'
                }`} />
                <div className="flex-1">
                  <h3 className={`font-semibold mb-2 ${
                    theme === 'dark' ? 'text-blue-400' : 'text-blue-700'
                  }`}>
                    Filtros Automáticos Aplicados
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {session.removedByMensalidade! > 0 && (
                      <div className={`${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        <span className="font-medium">Mensalidade paga/quitada:</span>{' '}
                        <span className={`font-bold ${
                          theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                        }`}>
                          {session.removedByMensalidade} removidos
                        </span>
                      </div>
                    )}
                    {session.removedByInscrito! > 0 && (
                      <div className={`${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        <span className="font-medium">Inscrito Por ≠ 6111 DIGITAL:</span>{' '}
                        <span className={`font-bold ${
                          theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                        }`}>
                          {session.removedByInscrito} removidos
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Total Carregado
              </p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {session.totalRows}
              </p>
            </div>

            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Duplicados Removidos
              </p>
              <p className="text-2xl font-bold text-yellow-500">
                {session.duplicatesRemoved}
              </p>
            </div>

            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Prontos para Envio
              </p>
              <p className="text-2xl font-bold text-green-500">
                {session.readyToSend}
              </p>
            </div>

            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Bloqueados
              </p>
              <p className="text-2xl font-bold text-red-500">
                {session.blocked}
              </p>
            </div>
          </div>

          <div className={`rounded-lg border ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-gray-200'
          }`}>
            <div className="p-6 border-b border-gray-700">
              <h2 className={`text-lg font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Conferência Detalhada
              </h2>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Revise os leads antes de confirmar o envio ao Bitrix24
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={`${
                  theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
                }`}>
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Status
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Nome
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Telefone
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Motivo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {session.leads.slice(0, 50).map((lead, index) => (
                    <tr key={index} className={`${
                      theme === 'dark' ? 'hover:bg-gray-800' : 'hover:bg-gray-50'
                    }`}>
                      <td className="px-6 py-4">
                        <div className={`flex items-center gap-2 ${getStatusColor(lead)}`}>
                          {getStatusIcon(lead)}
                          <span className="text-sm font-medium">
                            {lead.isDuplicate ? 'Bloqueado' : 'Válido'}
                          </span>
                        </div>
                      </td>
                      <td className={`px-6 py-4 ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {lead.normalizedName || '-'}
                      </td>
                      <td className={`px-6 py-4 ${
                        theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {lead.normalizedPhone || '-'}
                      </td>
                      <td className={`px-6 py-4 text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {lead.duplicateReason || 'Pronto para envio'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {session.leads.length > 50 && (
              <div className={`p-4 text-center text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Mostrando 50 de {session.leads.length} leads
              </div>
            )}
          </div>

          {session.readyToSend === 0 && (
            <div className={`rounded-lg border p-6 ${
              theme === 'dark'
                ? 'bg-red-500/10 border-red-500/30'
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start gap-4">
                <XCircle className={`w-6 h-6 flex-shrink-0 ${
                  theme === 'dark' ? 'text-red-400' : 'text-red-600'
                }`} />
                <div className="flex-1">
                  <h3 className={`text-lg font-semibold mb-2 ${
                    theme === 'dark' ? 'text-red-400' : 'text-red-700'
                  }`}>
                    Nenhum Lead Válido para Envio
                  </h3>
                  <p className={`text-sm mb-3 ${
                    theme === 'dark' ? 'text-red-300' : 'text-red-600'
                  }`}>
                    Todos os {session.totalRows} leads do arquivo foram bloqueados durante a validação.
                  </p>
                  <div className={`text-sm ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    <p className="font-medium mb-2">Motivos principais de bloqueio:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Mensalidade paga/quitada/isenta (filtro automático)</li>
                      <li>Inscrito Por diferente de "6111 DIGITAL" (filtro automático)</li>
                      <li>Telefone inválido ou ausente</li>
                      <li>Lead já existe no Bitrix24</li>
                      <li>Duplicados encontrados no arquivo</li>
                      <li>Nome ausente ou inválido</li>
                    </ul>
                    <p className="mt-4 font-medium">
                      Verifique o arquivo e garanta que os leads atendam aos critérios necessários.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-4">
            <button
              onClick={handleShowConfirmModal}
              disabled={session.readyToSend === 0}
              className={`flex-1 px-6 py-3 rounded-lg font-medium transition-colors ${
                session.readyToSend === 0
                  ? theme === 'dark'
                    ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : theme === 'dark'
                  ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              Confirmar e Enviar ao Bitrix24 ({session.readyToSend} leads)
            </button>
            <button
              onClick={handleResetProcess}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {currentStep === 'sending' && (
        <div className={`rounded-lg border p-8 ${
          theme === 'dark'
            ? 'bg-gray-900 border-cyan-500/20'
            : 'bg-white border-gray-200'
        }`}>
          <div className="text-center">
            <RefreshCw className={`w-12 h-12 mx-auto mb-4 animate-spin ${
              theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
            }`} />
            <h2 className={`text-xl font-semibold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Enviando Leads ao Bitrix24
            </h2>
            <p className={`text-sm mb-6 ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Por favor, aguarde. Não feche esta página.
            </p>

            <div className="w-full max-w-md mx-auto">
              <div className={`h-2 rounded-full ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'
              }`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
                  style={{ width: `${sendingProgress}%` }}
                />
              </div>
              <p className={`text-sm mt-2 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {sendingProgress}% concluído
              </p>
            </div>
          </div>
        </div>
      )}

      {currentStep === 'completed' && finalReport && (
        <div className="space-y-6">
          <div className={`rounded-lg border p-8 text-center ${
            theme === 'dark'
              ? 'bg-gray-900 border-cyan-500/20'
              : 'bg-white border-gray-200'
          }`}>
            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
            <h2 className={`text-2xl font-bold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              Importação Concluída!
            </h2>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Os leads foram enviados ao Bitrix24 com sucesso
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Total Processado
              </p>
              <p className={`text-2xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {finalReport.totalProcessed}
              </p>
            </div>

            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Enviados
              </p>
              <p className="text-2xl font-bold text-green-500">
                {finalReport.sent}
              </p>
            </div>

            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Duplicados Removidos
              </p>
              <p className="text-2xl font-bold text-yellow-500">
                {finalReport.duplicatesRemoved}
              </p>
            </div>

            <div className={`rounded-lg border p-4 ${
              theme === 'dark'
                ? 'bg-gray-900 border-cyan-500/20'
                : 'bg-white border-gray-200'
            }`}>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Erros
              </p>
              <p className="text-2xl font-bold text-red-500">
                {finalReport.errors}
              </p>
            </div>
          </div>

          <button
            onClick={handleResetProcess}
            className={`w-full px-6 py-3 rounded-lg font-medium transition-colors ${
              theme === 'dark'
                ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            Nova Importação
          </button>
        </div>
      )}

      {showConfirmModal && session && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className={`w-full max-w-md rounded-lg ${
            theme === 'dark' ? 'bg-gray-900' : 'bg-white'
          }`}>
            <div className={`p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <h3 className={`text-lg font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                Confirmar Envio
              </h3>
            </div>
            <div className="p-6">
              <p className={`mb-4 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Você está prestes a enviar <strong>{session.readyToSend} leads</strong> ao Bitrix24.
              </p>
              <p className={`mb-4 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                Esta ação não pode ser desfeita. Os leads serão criados no funil Unicesumar Graduação.
              </p>
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-yellow-500/10 border border-yellow-500/20' : 'bg-yellow-50 border border-yellow-200'
              }`}>
                <p className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-yellow-400' : 'text-yellow-700'
                }`}>
                  ⚠️ Atenção: Apenas leads validados serão enviados. Duplicados e bloqueados foram removidos automaticamente.
                </p>
              </div>
            </div>
            <div className={`p-6 border-t flex gap-3 ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <button
                onClick={() => setShowConfirmModal(false)}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmSend}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                Confirmar Envio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
