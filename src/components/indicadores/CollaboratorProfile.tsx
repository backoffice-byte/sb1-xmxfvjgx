import { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  X,
  Printer,
  User,
  Briefcase,
  Calendar,
  Target,
  BarChart3,
  Clock,
  Award,
  TrendingUp,
  FileText,
  Users
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';

interface CollaboratorProfileProps {
  collaboratorId: string;
  isOpen: boolean;
  onClose: () => void;
}

interface CollaboratorData {
  id: string;
  profile_id: string;
  full_name: string;
  email: string;
  department: string;
  job_title: string;
  product: string;
  team_name: string;
  supervisor_name: string;
  hire_date: string;
  termination_date: string | null;
  status: string;
  current_quality_score: number;
  conversion_rate: number;
  average_service_time: number;
  total_enrollments: number;
  individual_goal: number;
  punctuality_score: number;
  profile_test_result: string;
  profile_test_date: string;
  hour_bank_balance: number;
  behavioral_description: string;
}

export function CollaboratorProfile({ collaboratorId, isOpen, onClose }: CollaboratorProfileProps) {
  const { theme } = useTheme();
  const [collaborator, setCollaborator] = useState<CollaboratorData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && collaboratorId) {
      loadCollaboratorData();
    }
  }, [isOpen, collaboratorId]);

  const loadCollaboratorData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('v_collaborators')
        .select('*')
        .eq('id', collaboratorId)
        .single();

      if (error) throw error;
      setCollaborator(data);
    } catch (error) {
      console.error('Erro ao carregar dados do colaborador:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 print:bg-white">
      <div className={`relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl print:max-w-full print:shadow-none print:rounded-none ${
        theme === 'dark' ? 'bg-gray-900' : 'bg-white'
      }`}>
        {/* Header - Não imprime os botões */}
        <div className={`sticky top-0 z-10 flex items-center justify-between p-6 border-b print:hidden ${
          theme === 'dark' ? 'bg-gray-900 border-gray-700' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Ficha do Colaborador
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className={`p-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'hover:bg-gray-800 text-cyan-400'
                  : 'hover:bg-slate-100 text-cyan-600'
              }`}
              title="Imprimir"
            >
              <Printer className="h-5 w-5" />
            </button>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                theme === 'dark'
                  ? 'hover:bg-gray-800 text-gray-400'
                  : 'hover:bg-slate-100 text-slate-600'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Conteúdo */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500" />
          </div>
        ) : collaborator ? (
          <div className="p-8 print:p-8">
            {/* Cabeçalho para Impressão */}
            <div className="hidden print:block mb-8">
              <h1 className="text-3xl font-bold text-slate-900 mb-2">Ficha do Colaborador</h1>
              <p className="text-slate-600">Gerado em {format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
            </div>

            {/* Dados Pessoais */}
            <div className={`mb-6 p-6 rounded-xl border ${
              theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-slate-50 border-slate-200'
            } print:bg-white print:border-slate-300`}>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-100 dark:bg-cyan-500/20 print:bg-cyan-100">
                  <User className="h-6 w-6 text-cyan-600 dark:text-cyan-400 print:text-cyan-600" />
                </div>
                <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                  Dados Pessoais
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Nome Completo
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.full_name || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    E-mail
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.email || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Status
                  </p>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    collaborator.status === 'ativo'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400'
                      : 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-400'
                  } print:bg-emerald-100 print:text-emerald-800`}>
                    {collaborator.status === 'ativo' ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
            </div>

            {/* Dados Profissionais */}
            <div className={`mb-6 p-6 rounded-xl border ${
              theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-slate-50 border-slate-200'
            } print:bg-white print:border-slate-300`}>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-500/20 print:bg-blue-100">
                  <Briefcase className="h-6 w-6 text-blue-600 dark:text-blue-400 print:text-blue-600" />
                </div>
                <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                  Dados Profissionais
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Cargo
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.job_title || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Departamento
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.department || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Produto
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.product || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Time
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.team_name || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Supervisor
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.supervisor_name || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                    Data de Admissão
                  </p>
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.hire_date ? format(new Date(collaborator.hire_date), 'dd/MM/yyyy') : 'Não informado'}
                  </p>
                </div>
              </div>
            </div>

            {/* Métricas de Performance */}
            <div className={`mb-6 p-6 rounded-xl border ${
              theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-slate-50 border-slate-200'
            } print:bg-white print:border-slate-300`}>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-500/20 print:bg-purple-100">
                  <BarChart3 className="h-6 w-6 text-purple-600 dark:text-purple-400 print:text-purple-600" />
                </div>
                <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                  Métricas de Performance
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} print:bg-slate-50`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                      Score de Qualidade
                    </p>
                  </div>
                  <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.current_quality_score ? `${collaborator.current_quality_score}%` : 'N/A'}
                  </p>
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} print:bg-slate-50`}>
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                    <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                      Taxa de Conversão
                    </p>
                  </div>
                  <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.conversion_rate ? `${collaborator.conversion_rate}%` : 'N/A'}
                  </p>
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} print:bg-slate-50`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="h-5 w-5 text-cyan-500" />
                    <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                      Meta Individual
                    </p>
                  </div>
                  <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.individual_goal || 'N/A'}
                  </p>
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} print:bg-slate-50`}>
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-5 w-5 text-blue-500" />
                    <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                      Total de Matrículas
                    </p>
                  </div>
                  <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.total_enrollments || 0}
                  </p>
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} print:bg-slate-50`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-5 w-5 text-orange-500" />
                    <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                      Tempo Médio
                    </p>
                  </div>
                  <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    {collaborator.average_service_time ? `${collaborator.average_service_time}min` : 'N/A'}
                  </p>
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-white'} print:bg-slate-50`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-5 w-5 text-indigo-500" />
                    <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                      Banco de Horas
                    </p>
                  </div>
                  <p className={`text-2xl font-bold ${
                    (collaborator.hour_bank_balance || 0) >= 0
                      ? 'text-emerald-500'
                      : 'text-red-500'
                  }`}>
                    {collaborator.hour_bank_balance ? `${collaborator.hour_bank_balance > 0 ? '+' : ''}${collaborator.hour_bank_balance}h` : '0h'}
                  </p>
                </div>
              </div>
            </div>

            {/* Dados Comportamentais */}
            {(collaborator.profile_test_result || collaborator.punctuality_score || collaborator.behavioral_description) && (
              <div className={`mb-6 p-6 rounded-xl border ${
                theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-slate-50 border-slate-200'
              } print:bg-white print:border-slate-300`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-500/20 print:bg-rose-100">
                    <Users className="h-6 w-6 text-rose-600 dark:text-rose-400 print:text-rose-600" />
                  </div>
                  <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                    Perfil Comportamental
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {collaborator.profile_test_result && (
                    <div>
                      <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                        Perfil
                      </p>
                      <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                        {collaborator.profile_test_result}
                      </p>
                      {collaborator.profile_test_date && (
                        <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-slate-400'} print:text-slate-400`}>
                          Avaliado em {format(new Date(collaborator.profile_test_date), 'dd/MM/yyyy')}
                        </p>
                      )}
                    </div>
                  )}
                  {collaborator.punctuality_score !== null && (
                    <div>
                      <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                        Pontualidade
                      </p>
                      <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'} print:text-slate-900`}>
                        {collaborator.punctuality_score}%
                      </p>
                    </div>
                  )}
                  {collaborator.behavioral_description && (
                    <div className="md:col-span-2">
                      <p className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-slate-500'} print:text-slate-500`}>
                        Descrição Comportamental
                      </p>
                      <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-slate-700'} print:text-slate-700`}>
                        {collaborator.behavioral_description}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Rodapé para impressão */}
            <div className="hidden print:block mt-8 pt-4 border-t border-slate-300 text-center text-xs text-slate-500">
              <p>Documento confidencial - Sistema de Gestão HAG</p>
              <p>Gerado em {format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center">
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-slate-500'}>
              Colaborador não encontrado
            </p>
          </div>
        )}
      </div>

      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            .fixed.inset-0.z-50,
            .fixed.inset-0.z-50 * {
              visibility: visible;
            }
            .fixed.inset-0.z-50 {
              position: absolute;
              left: 0;
              top: 0;
              background: white;
            }
            @page {
              margin: 1.5cm;
            }
          }
        `}
      </style>
    </div>
  );
}
