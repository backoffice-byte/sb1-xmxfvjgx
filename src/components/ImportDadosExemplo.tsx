import { useState } from 'react';
import { Database, AlertCircle, CheckCircle, X, Loader } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

interface ImportStatus {
  step: string;
  status: 'pending' | 'loading' | 'success' | 'error';
  message: string;
}

export function ImportDadosExemplo() {
  const { theme } = useTheme();
  const [showModal, setShowModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSteps, setImportSteps] = useState<ImportStatus[]>([]);

  const updateStep = (step: string, status: ImportStatus['status'], message: string) => {
    setImportSteps(prev => {
      const existing = prev.find(s => s.step === step);
      if (existing) {
        return prev.map(s => s.step === step ? { step, status, message } : s);
      }
      return [...prev, { step, status, message }];
    });
  };

  const handleImport = async () => {
    setImporting(true);
    setImportSteps([]);

    try {
      updateStep('usuarios', 'loading', 'Criando usuários de exemplo...');

      const usuarios = [
        { email: 'supervisor@gestao.hag', password: 'senha123', full_name: 'Maria Supervisora', role: 'supervisor' },
        { email: 'avaliador@gestao.hag', password: 'senha123', full_name: 'João Avaliador', role: 'avaliador' },
        { email: 'qualidade@gestao.hag', password: 'senha123', full_name: 'Ana Qualidade', role: 'qualidade' },
        { email: 'consultor1@gestao.hag', password: 'senha123', full_name: 'Pedro Silva', role: 'consultor' },
        { email: 'consultor2@gestao.hag', password: 'senha123', full_name: 'Ana Costa', role: 'consultor' },
        { email: 'consultor3@gestao.hag', password: 'senha123', full_name: 'Carlos Santos', role: 'consultor' },
      ];

      const usuariosCriados: any = {};

      for (const usuario of usuarios) {
        const { data: existingUser } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', usuario.email)
          .maybeSingle();

        if (existingUser) {
          usuariosCriados[usuario.role + (usuario.email.includes('1') ? '1' : usuario.email.includes('2') ? '2' : usuario.email.includes('3') ? '3' : '')] = existingUser.id;
          continue;
        }

        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: usuario.email,
          password: usuario.password,
          options: {
            data: {
              full_name: usuario.full_name,
              role: usuario.role
            }
          }
        });

        if (authError) {
          if (authError.message.includes('already registered')) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id')
              .eq('email', usuario.email)
              .single();

            if (profile) {
              usuariosCriados[usuario.role + (usuario.email.includes('1') ? '1' : usuario.email.includes('2') ? '2' : usuario.email.includes('3') ? '3' : '')] = profile.id;
            }
            continue;
          }
          throw authError;
        }

        if (authData.user) {
          await supabase
            .from('profiles')
            .update({
              full_name: usuario.full_name,
              role: usuario.role,
              status: 'ativo'
            })
            .eq('id', authData.user.id);

          usuariosCriados[usuario.role + (usuario.email.includes('1') ? '1' : usuario.email.includes('2') ? '2' : usuario.email.includes('3') ? '3' : '')] = authData.user.id;
        }
      }

      updateStep('usuarios', 'success', '6 usuários criados');

      updateStep('consultores', 'loading', 'Criando consultores...');

      const consultores = [
        {
          profile_id: usuariosCriados['consultor1'],
          supervisor_id: usuariosCriados['supervisor'],
          team_name: 'Vendas A',
          hire_date: '2024-01-15',
          current_quality_score: 8.5,
          total_enrollments: 45,
          conversion_rate: 22.5,
          average_service_time: 180,
          status: 'ativo',
          job_title: 'Consultor de Vendas',
          product: 'Unicesumar Graduação',
          department: 'Vendas'
        },
        {
          profile_id: usuariosCriados['consultor2'],
          supervisor_id: usuariosCriados['supervisor'],
          team_name: 'Vendas A',
          hire_date: '2024-02-01',
          current_quality_score: 9.2,
          total_enrollments: 67,
          conversion_rate: 28.3,
          average_service_time: 165,
          status: 'ativo',
          job_title: 'Consultor de Vendas Sênior',
          product: 'Unicesumar Continuada',
          department: 'Vendas'
        },
        {
          profile_id: usuariosCriados['consultor3'],
          supervisor_id: usuariosCriados['supervisor'],
          team_name: 'Vendas B',
          hire_date: '2024-03-10',
          current_quality_score: 7.8,
          total_enrollments: 34,
          conversion_rate: 18.7,
          average_service_time: 195,
          status: 'ativo',
          job_title: 'Consultor de Vendas Júnior',
          product: 'Uniasselvi Graduação',
          department: 'Vendas'
        }
      ];

      const consultoresCriados: any[] = [];
      for (const consultor of consultores) {
        const { data } = await supabase
          .from('consultants')
          .upsert(consultor, { onConflict: 'profile_id' })
          .select()
          .single();

        if (data) consultoresCriados.push(data);
      }

      updateStep('consultores', 'success', '3 consultores criados');

      updateStep('auditorias', 'loading', 'Criando auditorias...');

      const auditorias = [
        {
          consultant_id: consultoresCriados[0].id,
          auditor_id: usuariosCriados['avaliador'],
          audit_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          score: 8.5,
          status: 'concluido',
          call_reference: 'CALL-2024-001',
          duration_minutes: 25,
          notes: 'Boa abordagem, precisa melhorar na conclusão'
        },
        {
          consultant_id: consultoresCriados[0].id,
          auditor_id: usuariosCriados['avaliador'],
          audit_date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          score: 9.0,
          status: 'concluido',
          call_reference: 'CALL-2024-002',
          duration_minutes: 22,
          notes: 'Excelente atendimento, todas as etapas cumpridas'
        },
        {
          consultant_id: consultoresCriados[1].id,
          auditor_id: usuariosCriados['avaliador'],
          audit_date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
          score: 9.5,
          status: 'concluido',
          call_reference: 'CALL-2024-003',
          duration_minutes: 20,
          notes: 'Atendimento exemplar, referência para a equipe'
        },
        {
          consultant_id: consultoresCriados[2].id,
          auditor_id: usuariosCriados['avaliador'],
          audit_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          score: 7.5,
          status: 'concluido',
          call_reference: 'CALL-2024-004',
          duration_minutes: 30,
          notes: 'Precisa trabalhar objeções e argumentação'
        }
      ];

      const auditoriasCriadas: any[] = [];
      for (const auditoria of auditorias) {
        const { data } = await supabase
          .from('audits')
          .insert(auditoria)
          .select()
          .single();

        if (data) auditoriasCriadas.push(data);
      }

      updateStep('auditorias', 'success', '4 auditorias criadas');

      updateStep('mentorias', 'loading', 'Criando mentorias...');

      const mentorias = [
        {
          consultant_id: consultoresCriados[0].id,
          mentor_id: usuariosCriados['supervisor'],
          scheduled_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          duration_minutes: 60,
          status: 'concluida',
          focus_areas: ['Técnicas de Fechamento'],
          notes: 'Mentoria focada em melhorar técnicas de conclusão de venda',
          action_items: ['Praticar fechamento em simulações', 'Revisar script de fechamento']
        },
        {
          consultant_id: consultoresCriados[2].id,
          mentor_id: usuariosCriados['supervisor'],
          scheduled_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          duration_minutes: 45,
          status: 'concluida',
          focus_areas: ['Tratamento de Objeções'],
          notes: 'Ação corretiva para melhorar argumentação em objeções de preço',
          action_items: ['Estudar técnicas de contorno', 'Preparar respostas para objeções comuns']
        },
        {
          consultant_id: consultoresCriados[1].id,
          mentor_id: usuariosCriados['supervisor'],
          scheduled_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
          duration_minutes: 30,
          status: 'pendente',
          focus_areas: ['Acompanhamento de Evolução'],
          notes: 'Sessão de acompanhamento do desenvolvimento'
        }
      ];

      for (const mentoria of mentorias) {
        await supabase.from('mentoring_sessions').insert(mentoria);
      }

      updateStep('mentorias', 'success', '3 mentorias criadas');

      updateStep('treinamentos', 'loading', 'Criando treinamentos...');

      const { data: currentUser } = await supabase.auth.getUser();

      const treinamentos = [
        {
          title: 'Técnicas de Vendas Consultivas',
          description: 'Treinamento completo sobre vendas consultivas e relacionamento com cliente',
          category: 'tecnica_vendas',
          instructor_name: 'Ricardo Mendes',
          duration_hours: 4,
          scheduled_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
          is_mandatory: true,
          status: 'agendado',
          created_by: currentUser?.user?.id,
          product: 'Todos'
        },
        {
          title: 'Novos Produtos 2024',
          description: 'Apresentação e capacitação nos novos produtos do portfólio',
          category: 'produto',
          instructor_name: 'Ana Paula',
          duration_hours: 3,
          scheduled_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          is_mandatory: true,
          status: 'agendado',
          created_by: currentUser?.user?.id,
          product: 'Unicesumar Graduação'
        },
        {
          title: 'Atendimento ao Cliente',
          description: 'Boas práticas de atendimento e experiência do cliente',
          category: 'atendimento',
          instructor_name: 'Carlos Silva',
          duration_hours: 2,
          scheduled_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          is_mandatory: false,
          status: 'concluido',
          created_by: currentUser?.user?.id,
          product: 'Todos'
        }
      ];

      for (const treinamento of treinamentos) {
        await supabase.from('trainings').insert(treinamento);
      }

      updateStep('treinamentos', 'success', '3 treinamentos criados');

      updateStep('metas', 'loading', 'Criando metas individuais...');

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const endOfMonth = new Date(startOfMonth);
      endOfMonth.setMonth(endOfMonth.getMonth() + 1);
      endOfMonth.setDate(0);
      endOfMonth.setHours(23, 59, 59, 999);

      const metas = [
        {
          consultant_id: consultoresCriados[0].id,
          metric_name: 'Matrículas',
          target_value: 15,
          current_value: 11,
          start_date: startOfMonth.toISOString(),
          end_date: endOfMonth.toISOString(),
          description: 'Meta mensal de matrículas',
          created_by: usuariosCriados['supervisor']
        },
        {
          consultant_id: consultoresCriados[1].id,
          metric_name: 'Matrículas',
          target_value: 20,
          current_value: 17,
          start_date: startOfMonth.toISOString(),
          end_date: endOfMonth.toISOString(),
          description: 'Meta mensal de matrículas',
          created_by: usuariosCriados['supervisor']
        },
        {
          consultant_id: consultoresCriados[2].id,
          metric_name: 'Matrículas',
          target_value: 12,
          current_value: 7,
          start_date: startOfMonth.toISOString(),
          end_date: endOfMonth.toISOString(),
          description: 'Meta mensal de matrículas',
          created_by: usuariosCriados['supervisor']
        }
      ];

      for (const meta of metas) {
        await supabase.from('individual_goals').insert(meta);
      }

      updateStep('metas', 'success', '3 metas criadas');

      updateStep('producao', 'loading', 'Criando registros de produção...');

      const producoes = [
        {
          consultant_id: consultoresCriados[0].id,
          production_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          enrollments: 3,
          calls_made: 45,
          conversion_rate: 6.67
        },
        {
          consultant_id: consultoresCriados[0].id,
          production_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          enrollments: 4,
          calls_made: 50,
          conversion_rate: 8.0
        },
        {
          consultant_id: consultoresCriados[1].id,
          production_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          enrollments: 5,
          calls_made: 52,
          conversion_rate: 9.62
        },
        {
          consultant_id: consultoresCriados[1].id,
          production_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          enrollments: 4,
          calls_made: 48,
          conversion_rate: 8.33
        },
        {
          consultant_id: consultoresCriados[2].id,
          production_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          enrollments: 2,
          calls_made: 38,
          conversion_rate: 5.26
        }
      ];

      for (const producao of producoes) {
        await supabase.from('production_tracking').insert(producao);
      }

      updateStep('producao', 'success', '5 registros de produção criados');

      updateStep('completo', 'success', 'Importação concluída com sucesso!');

    } catch (error: any) {
      console.error('Error importing data:', error);
      updateStep('erro', 'error', error.message || 'Erro ao importar dados');
    } finally {
      setImporting(false);
    }
  };

  const getStepIcon = (status: ImportStatus['status']) => {
    switch (status) {
      case 'loading':
        return <Loader className="w-5 h-5 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-gray-400" />;
    }
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`w-full px-4 py-2 rounded-lg transition-colors font-medium ${
          theme === 'dark'
            ? 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30'
            : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
        }`}
      >
        Importar Dados de Exemplo
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            theme === 'dark'
              ? 'bg-gray-800 border border-cyan-500/20'
              : 'bg-white border border-gray-200'
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <div className="flex items-center gap-3">
                <Database className={`w-6 h-6 ${
                  theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'
                }`} />
                <h2 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>Importar Dados de Exemplo</h2>
              </div>
              <button
                onClick={() => !importing && setShowModal(false)}
                disabled={importing}
                className={theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className={`p-4 rounded-lg ${
                theme === 'dark' ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-blue-50 border border-blue-200'
              }`}>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-blue-300' : 'text-blue-900'
                }`}>
                  Esta ação irá popular o banco de dados com dados de exemplo incluindo:
                </p>
                <ul className={`mt-2 space-y-1 text-sm ${
                  theme === 'dark' ? 'text-blue-300' : 'text-blue-900'
                }`}>
                  <li>• 6 usuários (supervisor, avaliador, qualidade e 3 consultores)</li>
                  <li>• 3 consultores com métricas</li>
                  <li>• 4 auditorias de qualidade</li>
                  <li>• 3 sessões de mentoria</li>
                  <li>• 3 treinamentos</li>
                  <li>• 3 metas individuais</li>
                  <li>• 5 registros de produção</li>
                </ul>
                <p className={`mt-3 text-xs font-medium ${
                  theme === 'dark' ? 'text-blue-400' : 'text-blue-800'
                }`}>
                  Credenciais de todos os usuários: senha123
                </p>
              </div>

              {importSteps.length > 0 && (
                <div className="space-y-3">
                  {importSteps.map((step, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 p-3 rounded-lg ${
                        theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'
                      }`}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {getStepIcon(step.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${
                          theme === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}>
                          {step.step.charAt(0).toUpperCase() + step.step.slice(1)}
                        </p>
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {step.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!importing && importSteps.length === 0 && (
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowModal(false)}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleImport}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                      theme === 'dark'
                        ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    Iniciar Importação
                  </button>
                </div>
              )}

              {!importing && importSteps.length > 0 && (
                <button
                  onClick={() => {
                    setShowModal(false);
                    setImportSteps([]);
                  }}
                  className={`w-full px-4 py-2 rounded-lg font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  Fechar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
