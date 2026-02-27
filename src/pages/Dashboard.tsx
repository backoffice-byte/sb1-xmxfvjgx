import { useEffect, useState } from 'react';
import { Users, TrendingUp, Target, Award, AlertCircle, CheckCircle, TrendingDown, Filter, Calendar, MessageSquare, GraduationCap, UserCog, Clock, ClipboardList, AlertTriangle, ShieldAlert, FileCheck, XCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useProduct } from '../contexts/ProductContext';
import { supabase } from '../lib/supabase';
import { PRODUCTS } from '../constants/products';
import { Link } from 'react-router-dom';

interface QuadrantStats {
  q1: { count: number; percentage: number; consultants: ConsultantPerformance[] };
  q2: { count: number; percentage: number; consultants: ConsultantPerformance[] };
  q3: { count: number; percentage: number; consultants: ConsultantPerformance[] };
  q4: { count: number; percentage: number; consultants: ConsultantPerformance[] };
}

interface ConsultantPerformance {
  id: string;
  name: string;
  product: string;
  dailyAverage: number;
  totalEnrollments: number;
  individual_goal: number;
  goalAchievement: number;
  quadrant: string;
}

interface DepartmentStats {
  product: string;
  totalConsultants: number;
  totalEnrollments: number;
  dailyAverage: number;
  quadrants: QuadrantStats;
}

interface GeneralStats {
  totalFeedbacks: number;
  pendingFeedbacks: number;
  completedFeedbacks: number;
  totalTrainings: number;
  inProgressTrainings: number;
  completedTrainings: number;
  totalMentorships: number;
  activeMentorships: number;
  finishedMentorships: number;
}

interface AuditStats {
  totalPending: number;
  totalCompleted: number;
  inQualityAnalysis: number;
  withInconsistency: number;
  lastUpdate: string | null;
}

interface OccurrenceStats {
  totalActive: number;
  critical: number;
  resolved: number;
}

interface CollaboratorStats {
  totalActive: number;
  newThisMonth: number;
}

export function Dashboard() {
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { selectedProduct } = useProduct();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [quadrantStats, setQuadrantStats] = useState<QuadrantStats>({
    q1: { count: 0, percentage: 0, consultants: [] },
    q2: { count: 0, percentage: 0, consultants: [] },
    q3: { count: 0, percentage: 0, consultants: [] },
    q4: { count: 0, percentage: 0, consultants: [] },
  });
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
  const [topPerformers, setTopPerformers] = useState<ConsultantPerformance[]>([]);
  const [generalStats, setGeneralStats] = useState<GeneralStats>({
    totalFeedbacks: 0,
    pendingFeedbacks: 0,
    completedFeedbacks: 0,
    totalTrainings: 0,
    inProgressTrainings: 0,
    completedTrainings: 0,
    totalMentorships: 0,
    activeMentorships: 0,
    finishedMentorships: 0,
  });
  const [auditStats, setAuditStats] = useState<AuditStats>({
    totalPending: 0,
    totalCompleted: 0,
    inQualityAnalysis: 0,
    withInconsistency: 0,
    lastUpdate: null,
  });
  const [occurrenceStats, setOccurrenceStats] = useState<OccurrenceStats>({
    totalActive: 0,
    critical: 0,
    resolved: 0,
  });
  const [collaboratorStats, setCollaboratorStats] = useState<CollaboratorStats>({
    totalActive: 0,
    newThisMonth: 0,
  });

  const departments = PRODUCTS;

  useEffect(() => {
    loadPerformanceData();
    loadGeneralStats();
    loadAuditStats();
    loadOccurrenceStats();
    loadCollaboratorStats();
  }, [profile, selectedProduct, dateRange, selectedDepartment]);

  const loadAuditStats = async () => {
    try {
      const [
        { count: pendingCount },
        { count: completedCount },
        { count: qualityAnalysisCount },
        { count: inconsistencyCount },
        { data: recentAudit }
      ] = await Promise.all([
        supabase.from('audits').select('*', { count: 'exact', head: true }).eq('resultado_avaliacao', 'PENDENTE'),
        supabase.from('audits').select('*', { count: 'exact', head: true }).in('resultado_avaliacao', ['APROVADO', 'REPROVADO']),
        supabase.from('audits').select('*', { count: 'exact', head: true }).eq('resultado_avaliacao', 'EM_ANALISE'),
        supabase.from('audits').select('*', { count: 'exact', head: true }).eq('resultado_avaliacao', 'ERRO_CONVERSA'),
        supabase.from('audits').select('data_importacao').order('data_importacao', { ascending: false }).limit(1).maybeSingle()
      ]);

      setAuditStats({
        totalPending: pendingCount || 0,
        totalCompleted: completedCount || 0,
        inQualityAnalysis: qualityAnalysisCount || 0,
        withInconsistency: inconsistencyCount || 0,
        lastUpdate: recentAudit?.data_importacao ? new Date(recentAudit.data_importacao).toLocaleString('pt-BR') : null,
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas de auditorias:', error);
    }
  };

  const loadOccurrenceStats = async () => {
    try {
      const [
        { count: activeCount },
        { count: inProgressCount },
        { count: resolvedCount }
      ] = await Promise.all([
        supabase.from('occurrences').select('*', { count: 'exact', head: true }).eq('status', 'pendente'),
        supabase.from('occurrences').select('*', { count: 'exact', head: true }).eq('status', 'em_andamento'),
        supabase.from('occurrences').select('*', { count: 'exact', head: true }).eq('status', 'concluida')
      ]);

      setOccurrenceStats({
        totalActive: activeCount || 0,
        critical: inProgressCount || 0,
        resolved: resolvedCount || 0,
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas de ocorrências:', error);
    }
  };

  const loadCollaboratorStats = async () => {
    try {
      const { count: activeCount } = await supabase
        .from('consultants')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'ativo');

      const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const { count: newCount } = await supabase
        .from('consultants')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'ativo')
        .gte('created_at', firstDayOfMonth);

      setCollaboratorStats({
        totalActive: activeCount || 0,
        newThisMonth: newCount || 0,
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas de colaboradores:', error);
    }
  };

  const loadGeneralStats = async () => {
    try {
      let consultantIds: string[] = [];

      if (selectedProduct || selectedDepartment) {
        const product = selectedDepartment || selectedProduct;
        const { data: filteredConsultants } = await supabase
          .from('consultants')
          .select('id')
          .eq('status', 'ativo')
          .eq('product', product);
        consultantIds = filteredConsultants?.map(c => c.id) || [];
      }

      let feedbacksQuery = supabase
        .from('quality_audits')
        .select('*', { count: 'exact' })
        .gte('audit_date', dateRange.start)
        .lte('audit_date', dateRange.end);

      if (consultantIds.length > 0) {
        feedbacksQuery = feedbacksQuery.in('consultant_id', consultantIds);
      }

      const { count: totalFeedbacks } = await feedbacksQuery;

      let pendingQuery = supabase
        .from('quality_audits')
        .select('*', { count: 'exact' })
        .eq('status', 'pendente')
        .gte('audit_date', dateRange.start)
        .lte('audit_date', dateRange.end);

      if (consultantIds.length > 0) {
        pendingQuery = pendingQuery.in('consultant_id', consultantIds);
      }

      const { count: pendingFeedbacks } = await pendingQuery;

      let completedQuery = supabase
        .from('quality_audits')
        .select('*', { count: 'exact' })
        .eq('status', 'concluido')
        .gte('audit_date', dateRange.start)
        .lte('audit_date', dateRange.end);

      if (consultantIds.length > 0) {
        completedQuery = completedQuery.in('consultant_id', consultantIds);
      }

      const { count: completedFeedbacks } = await completedQuery;

      let trainingsQuery = supabase
        .from('trainings')
        .select('*', { count: 'exact' })
        .gte('training_date', dateRange.start)
        .lte('training_date', dateRange.end);

      if (selectedDepartment || selectedProduct) {
        const product = selectedDepartment || selectedProduct;
        trainingsQuery = trainingsQuery.eq('product', product);
      }

      const { count: totalTrainings } = await trainingsQuery;

      const currentDate = new Date().toISOString().split('T')[0];
      let inProgressTrainingsQuery = supabase
        .from('trainings')
        .select('*', { count: 'exact' })
        .gte('training_date', currentDate);

      if (selectedDepartment || selectedProduct) {
        const product = selectedDepartment || selectedProduct;
        inProgressTrainingsQuery = inProgressTrainingsQuery.eq('product', product);
      }

      const { count: inProgressTrainings } = await inProgressTrainingsQuery;

      let completedTrainingsQuery = supabase
        .from('trainings')
        .select('*', { count: 'exact' })
        .lt('training_date', currentDate);

      if (selectedDepartment || selectedProduct) {
        const product = selectedDepartment || selectedProduct;
        completedTrainingsQuery = completedTrainingsQuery.eq('product', product);
      }

      const { count: completedTrainings } = await completedTrainingsQuery;

      let mentorshipsQuery = supabase
        .from('mentoring_sessions')
        .select('*', { count: 'exact' })
        .gte('session_date', dateRange.start)
        .lte('session_date', dateRange.end);

      if (consultantIds.length > 0) {
        mentorshipsQuery = mentorshipsQuery.in('consultant_id', consultantIds);
      }

      const { count: totalMentorships } = await mentorshipsQuery;

      let activeMentorshipsQuery = supabase
        .from('mentoring_sessions')
        .select('*', { count: 'exact' })
        .in('status', ['pendente', 'em_progresso'])
        .gte('session_date', dateRange.start)
        .lte('session_date', dateRange.end);

      if (consultantIds.length > 0) {
        activeMentorshipsQuery = activeMentorshipsQuery.in('consultant_id', consultantIds);
      }

      const { count: activeMentorships } = await activeMentorshipsQuery;

      let finishedMentorshipsQuery = supabase
        .from('mentoring_sessions')
        .select('*', { count: 'exact' })
        .eq('status', 'concluida')
        .gte('session_date', dateRange.start)
        .lte('session_date', dateRange.end);

      if (consultantIds.length > 0) {
        finishedMentorshipsQuery = finishedMentorshipsQuery.in('consultant_id', consultantIds);
      }

      const { count: finishedMentorships } = await finishedMentorshipsQuery;

      setGeneralStats({
        totalFeedbacks: totalFeedbacks || 0,
        pendingFeedbacks: pendingFeedbacks || 0,
        completedFeedbacks: completedFeedbacks || 0,
        totalTrainings: totalTrainings || 0,
        inProgressTrainings: inProgressTrainings || 0,
        completedTrainings: completedTrainings || 0,
        totalMentorships: totalMentorships || 0,
        activeMentorships: activeMentorships || 0,
        finishedMentorships: finishedMentorships || 0,
      });
    } catch (error) {
      console.error('Error loading general stats:', error);
    }
  };

  const loadPerformanceData = async () => {
    try {
      setLoading(true);

      const startDate = new Date(dateRange.start);
      const endDate = new Date(dateRange.end);
      const daysInPeriod = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));

      let consultantsQuery = supabase
        .from('consultants')
        .select(`
          id,
          product,
          individual_goal,
          profiles!consultants_profile_id_fkey(
            full_name
          )
        `)
        .eq('status', 'ativo');

      if (selectedProduct) {
        consultantsQuery = consultantsQuery.eq('product', selectedProduct);
      }

      if (selectedDepartment) {
        consultantsQuery = consultantsQuery.eq('product', selectedDepartment);
      }

      const { data: consultants, error: consultantsError } = await consultantsQuery;

      if (consultantsError) throw consultantsError;

      const consultantsPerformance: ConsultantPerformance[] = await Promise.all(
        (consultants || []).map(async (consultant: any) => {
          const { data: enrollments } = await supabase
            .from('daily_enrollments')
            .select('enrollments_count')
            .eq('consultant_id', consultant.id)
            .gte('date', dateRange.start)
            .lte('date', dateRange.end);

          const totalEnrollments = enrollments?.reduce((sum, e) => sum + e.enrollments_count, 0) || 0;
          const dailyAverage = totalEnrollments / daysInPeriod;
          const goalAchievement = consultant.individual_goal ? (dailyAverage / consultant.individual_goal) * 100 : 0;

          let quadrant = 'Q4';
          if (dailyAverage >= 4.0) quadrant = 'Q1';
          else if (dailyAverage >= 3.0) quadrant = 'Q2';
          else if (dailyAverage >= 2.0) quadrant = 'Q3';

          return {
            id: consultant.id,
            name: consultant.profiles?.full_name || 'Sem nome',
            product: consultant.product,
            dailyAverage,
            totalEnrollments,
            individual_goal: consultant.individual_goal || 3.0,
            goalAchievement,
            quadrant
          };
        })
      );

      const q1 = consultantsPerformance.filter(c => c.quadrant === 'Q1');
      const q2 = consultantsPerformance.filter(c => c.quadrant === 'Q2');
      const q3 = consultantsPerformance.filter(c => c.quadrant === 'Q3');
      const q4 = consultantsPerformance.filter(c => c.quadrant === 'Q4');

      const total = consultantsPerformance.length;

      setQuadrantStats({
        q1: { count: q1.length, percentage: total ? (q1.length / total) * 100 : 0, consultants: q1 },
        q2: { count: q2.length, percentage: total ? (q2.length / total) * 100 : 0, consultants: q2 },
        q3: { count: q3.length, percentage: total ? (q3.length / total) * 100 : 0, consultants: q3 },
        q4: { count: q4.length, percentage: total ? (q4.length / total) * 100 : 0, consultants: q4 },
      });

      const topPerfs = [...consultantsPerformance]
        .sort((a, b) => b.dailyAverage - a.dailyAverage)
        .slice(0, 10);
      setTopPerformers(topPerfs);

      const deptStats: DepartmentStats[] = await Promise.all(
        departments.map(async (dept) => {
          const deptConsultants = consultantsPerformance.filter(c => c.product === dept);
          const totalEnrollments = deptConsultants.reduce((sum, c) => sum + c.totalEnrollments, 0);
          const dailyAverage = deptConsultants.length ? totalEnrollments / (deptConsultants.length * daysInPeriod) : 0;

          const deptQ1 = deptConsultants.filter(c => c.quadrant === 'Q1');
          const deptQ2 = deptConsultants.filter(c => c.quadrant === 'Q2');
          const deptQ3 = deptConsultants.filter(c => c.quadrant === 'Q3');
          const deptQ4 = deptConsultants.filter(c => c.quadrant === 'Q4');

          const deptTotal = deptConsultants.length;

          return {
            product: dept,
            totalConsultants: deptTotal,
            totalEnrollments,
            dailyAverage,
            quadrants: {
              q1: { count: deptQ1.length, percentage: deptTotal ? (deptQ1.length / deptTotal) * 100 : 0, consultants: deptQ1 },
              q2: { count: deptQ2.length, percentage: deptTotal ? (deptQ2.length / deptTotal) * 100 : 0, consultants: deptQ2 },
              q3: { count: deptQ3.length, percentage: deptTotal ? (deptQ3.length / deptTotal) * 100 : 0, consultants: deptQ3 },
              q4: { count: deptQ4.length, percentage: deptTotal ? (deptQ4.length / deptTotal) * 100 : 0, consultants: deptQ4 },
            }
          };
        })
      );

      setDepartmentStats(deptStats.filter(d => d.totalConsultants > 0));

    } catch (error) {
      console.error('Error loading performance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInsights = () => {
    const totalConsultants = quadrantStats.q1.count + quadrantStats.q2.count + quadrantStats.q3.count + quadrantStats.q4.count;
    const strongPerformers = quadrantStats.q1.count + quadrantStats.q2.count;
    const needsImprovement = quadrantStats.q3.count + quadrantStats.q4.count;
    const strongPerformersPercentage = totalConsultants > 0 ? (strongPerformers / totalConsultants) * 100 : 0;

    const prioritizedActions = [];

    if (occurrenceStats.critical > 0) {
      prioritizedActions.push({
        priority: 'critical',
        action: `URGENTE: ${occurrenceStats.critical} ocorrências críticas requerem resolução imediata`,
        link: '/ocorrencias'
      });
    }

    if (auditStats.withInconsistency > 30) {
      prioritizedActions.push({
        priority: 'high',
        action: `Alta prioridade: ${auditStats.withInconsistency} vendas com inconsistência precisam de tratamento`,
        link: '/auditoria'
      });
    } else if (auditStats.withInconsistency > 0) {
      prioritizedActions.push({
        priority: 'medium',
        action: `${auditStats.withInconsistency} vendas com inconsistência detectadas - iniciar tratativa`,
        link: '/auditoria'
      });
    }

    if (auditStats.totalPending > 100) {
      prioritizedActions.push({
        priority: 'high',
        action: `${auditStats.totalPending} auditorias pendentes - distribuir entre equipe de qualidade`,
        link: '/auditoria'
      });
    } else if (auditStats.totalPending > 50) {
      prioritizedActions.push({
        priority: 'medium',
        action: `${auditStats.totalPending} auditorias aguardando análise - priorizar mais antigas`,
        link: '/auditoria'
      });
    }

    if (quadrantStats.q4.count > 0) {
      const q4Percentage = (quadrantStats.q4.count / totalConsultants) * 100;
      if (q4Percentage > 40) {
        prioritizedActions.push({
          priority: 'critical',
          action: `CRÍTICO: ${quadrantStats.q4.count} consultores em Q4 (${q4Percentage.toFixed(0)}%) - criar plano de ação emergencial`,
          link: '/colaboradores'
        });
      } else if (q4Percentage > 20) {
        prioritizedActions.push({
          priority: 'high',
          action: `${quadrantStats.q4.count} consultores em Q4 - agendar mentorias individuais urgentes`,
          link: '/mentorias'
        });
      } else {
        prioritizedActions.push({
          priority: 'medium',
          action: `${quadrantStats.q4.count} consultores em Q4 - programar mentorias e acompanhamento`,
          link: '/mentorias'
        });
      }
    }

    if (quadrantStats.q3.count > 0) {
      const q3Percentage = (quadrantStats.q3.count / totalConsultants) * 100;
      if (q3Percentage > 50) {
        prioritizedActions.push({
          priority: 'high',
          action: `${quadrantStats.q3.count} consultores em Q3 (${q3Percentage.toFixed(0)}%) - implementar treinamento em massa`,
          link: '/treinamentos'
        });
      } else {
        prioritizedActions.push({
          priority: 'medium',
          action: `${quadrantStats.q3.count} consultores próximos de Q2 - focar em técnicas de conversão`,
          link: '/treinamentos'
        });
      }
    }

    if (generalStats.pendingFeedbacks > generalStats.completedFeedbacks) {
      prioritizedActions.push({
        priority: 'high',
        action: `Feedbacks pendentes (${generalStats.pendingFeedbacks}) excedem concluídos (${generalStats.completedFeedbacks}) - acelerar devolutivas`,
        link: '/feedbacks'
      });
    } else if (generalStats.pendingFeedbacks > 20) {
      prioritizedActions.push({
        priority: 'medium',
        action: `${generalStats.pendingFeedbacks} feedbacks pendentes - distribuir entre supervisores`,
        link: '/feedbacks'
      });
    }

    if (quadrantStats.q1.count > 0) {
      prioritizedActions.push({
        priority: 'low',
        action: `Documentar melhores práticas dos ${quadrantStats.q1.count} consultores Q1 para replicação`,
        link: '/colaboradores'
      });
    }

    if (auditStats.inQualityAnalysis > 50) {
      prioritizedActions.push({
        priority: 'medium',
        action: `${auditStats.inQualityAnalysis} vendas em análise - garantir fluxo contínuo de aprovações`,
        link: '/auditoria'
      });
    }

    if (collaboratorStats.newThisMonth > 5) {
      prioritizedActions.push({
        priority: 'medium',
        action: `${collaboratorStats.newThisMonth} novos colaboradores este mês - garantir onboarding completo`,
        link: '/colaboradores'
      });
    }

    if (strongPerformersPercentage < 30 && totalConsultants > 0) {
      prioritizedActions.push({
        priority: 'high',
        action: `Apenas ${strongPerformersPercentage.toFixed(0)}% em alta performance - revisar estratégia de desenvolvimento`,
        link: '/metas'
      });
    }

    prioritizedActions.sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    return {
      performanceConsolidated: {
        title: 'Performance Consolidada',
        description: `${totalConsultants} consultores ativos no período. ${strongPerformers} (${strongPerformersPercentage.toFixed(0)}%) em alta performance (Q1/Q2).`,
        status: strongPerformers > needsImprovement ? 'positive' : 'warning',
        totalConsultants,
        strongPerformers,
        strongPerformersPercentage: strongPerformersPercentage.toFixed(1)
      },
      opportunities: {
        title: 'Oportunidades de Melhoria',
        items: [
          strongPerformersPercentage < 25 && 'Menos de 25% dos consultores em alta performance - grande potencial de crescimento',
          quadrantStats.q4.count > 0 && `${quadrantStats.q4.count} consultores em Q4 com potencial de evolução para Q3`,
          quadrantStats.q3.count > 0 && `${quadrantStats.q3.count} consultores em Q3 próximos de alcançar Q2 (diferença de apenas 1 matrícula/dia)`,
          auditStats.totalPending > 50 && `${auditStats.totalPending} auditorias pendentes - oportunidade de identificar padrões e melhorias`,
          occurrenceStats.critical > 0 && `${occurrenceStats.critical} ocorrências críticas - aprendizados para prevenção futura`,
          auditStats.totalCompleted > auditStats.withInconsistency && `Taxa de qualidade de ${((auditStats.totalCompleted - auditStats.withInconsistency) / auditStats.totalCompleted * 100).toFixed(0)}% - potencial para 100%`,
          generalStats.totalTrainings > 0 && generalStats.completedTrainings < generalStats.totalTrainings && 'Treinamentos em andamento - acompanhar aplicação do conhecimento'
        ].filter(Boolean)
      },
      strengths: {
        title: 'Pontos Fortes',
        items: [
          quadrantStats.q1.count > 0 && `${quadrantStats.q1.count} consultores em excelência (Q1) - referências para toda equipe`,
          quadrantStats.q2.count > 0 && `${quadrantStats.q2.count} consultores em boa performance (Q2) - base sólida`,
          topPerformers.length > 0 && `Top performer: ${topPerformers[0].name} com ${topPerformers[0].dailyAverage.toFixed(2)} matrículas/dia`,
          auditStats.totalCompleted > 100 && `${auditStats.totalCompleted} auditorias concluídas - processo de qualidade maduro`,
          generalStats.completedTrainings > 10 && `${generalStats.completedTrainings} treinamentos concluídos - time em constante desenvolvimento`,
          occurrenceStats.resolved > occurrenceStats.totalActive && `${occurrenceStats.resolved} ocorrências resolvidas vs ${occurrenceStats.totalActive} ativas - gestão eficaz`,
          strongPerformersPercentage > 50 && `Mais da metade da equipe (${strongPerformersPercentage.toFixed(0)}%) em alta performance`
        ].filter(Boolean)
      },
      attentionPoints: {
        title: 'Pontos de Atenção',
        items: [
          quadrantStats.q4.percentage > 30 && `${quadrantStats.q4.percentage.toFixed(0)}% dos consultores em Q4 - necessário plano de ação estruturado`,
          needsImprovement > strongPerformers && `${needsImprovement} consultores precisam de desenvolvimento vs ${strongPerformers} em alta performance`,
          quadrantStats.q3.percentage > 40 && `${quadrantStats.q3.percentage.toFixed(0)}% em Q3 - grande volume próximo de melhorar`,
          auditStats.withInconsistency > 20 && `${auditStats.withInconsistency} vendas com inconsistência (${((auditStats.withInconsistency / (auditStats.totalCompleted + auditStats.withInconsistency)) * 100).toFixed(0)}% do total)`,
          generalStats.pendingFeedbacks > generalStats.completedFeedbacks && `Backlog de feedbacks: ${generalStats.pendingFeedbacks} pendentes vs ${generalStats.completedFeedbacks} concluídos`,
          occurrenceStats.critical > 0 && `${occurrenceStats.critical} ocorrências críticas ativas - risco operacional`,
          auditStats.totalPending > 100 && `${auditStats.totalPending} auditorias pendentes - possível gargalo no processo`
        ].filter(Boolean)
      },
      recommendedActions: {
        title: 'Ações Recomendadas (Priorizadas)',
        items: prioritizedActions
      }
    };
  };

  const insights = getInsights();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Carregando painel executivo...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Painel de Performance
          </h1>
          <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Análise de quadrantes e métricas de produção
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Calendar className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className={`px-3 py-1.5 text-sm rounded-lg ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300'
              } border focus:ring-2 focus:ring-blue-500`}
            />
            <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>até</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className={`px-3 py-1.5 text-sm rounded-lg ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300'
              } border focus:ring-2 focus:ring-blue-500`}
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className={`px-3 py-1.5 text-sm rounded-lg ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300'
              } border focus:ring-2 focus:ring-blue-500`}
            >
              <option value="">Todos os departamentos</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link to="/auditoria" className="block">
          <div className={`rounded-xl p-6 transition-all hover:scale-105 cursor-pointer shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-yellow-900/40 to-orange-900/40 border border-yellow-500/30' : 'bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-yellow-500/20' : 'bg-yellow-100'}`}>
                  <ClipboardList className={`w-6 h-6 ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`} />
                </div>
                <div>
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-800'}`}>
                    Auditorias Pendentes
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Aguardando Avaliação
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {auditStats.totalPending.toLocaleString('pt-BR')}
              </div>
              {auditStats.lastUpdate && (
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Última atualização: {auditStats.lastUpdate}
                </p>
              )}
            </div>
          </div>
        </Link>

        <Link to="/auditoria" className="block">
          <div className={`rounded-xl p-6 transition-all hover:scale-105 cursor-pointer shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-green-900/40 to-emerald-900/40 border border-green-500/30' : 'bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'}`}>
                  <FileCheck className={`w-6 h-6 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                </div>
                <div>
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-green-300' : 'text-green-800'}`}>
                    Auditorias Concluídas
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Aprovadas/Reprovadas
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {auditStats.totalCompleted.toLocaleString('pt-BR')}
              </div>
              <p className={`text-xs ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                Processadas com sucesso
              </p>
            </div>
          </div>
        </Link>

        <Link to="/auditoria" className="block">
          <div className={`rounded-xl p-6 transition-all hover:scale-105 cursor-pointer shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-blue-900/40 to-indigo-900/40 border border-blue-500/30' : 'bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                  <Clock className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                </div>
                <div>
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-blue-300' : 'text-blue-800'}`}>
                    Em Análise
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Análise de Qualidade
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {auditStats.inQualityAnalysis.toLocaleString('pt-BR')}
              </div>
              <p className={`text-xs ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                Vendas em processo
              </p>
            </div>
          </div>
        </Link>

        <Link to="/auditoria" className="block">
          <div className={`rounded-xl p-6 transition-all hover:scale-105 cursor-pointer shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-red-900/40 to-rose-900/40 border border-red-500/30' : 'bg-gradient-to-br from-red-50 to-rose-50 border border-red-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-red-500/20' : 'bg-red-100'}`}>
                  <XCircle className={`w-6 h-6 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`} />
                </div>
                <div>
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-red-300' : 'text-red-800'}`}>
                    Com Inconsistência
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    Erros Detectados
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {auditStats.withInconsistency.toLocaleString('pt-BR')}
              </div>
              <p className={`text-xs ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>
                Requer tratamento
              </p>
            </div>
          </div>
        </Link>

        <Link to="/ocorrencias" className="block">
          <div className={`rounded-xl p-6 transition-all hover:scale-105 cursor-pointer shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-purple-900/40 to-pink-900/40 border border-purple-500/30' : 'bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                  <ShieldAlert className={`w-6 h-6 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                </div>
                <div>
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-purple-300' : 'text-purple-800'}`}>
                    Ocorrências Ativas
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {occurrenceStats.critical > 0 ? `${occurrenceStats.critical} críticas` : 'Em monitoramento'}
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {occurrenceStats.totalActive.toLocaleString('pt-BR')}
              </div>
              <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {occurrenceStats.resolved} resolvidas
              </p>
            </div>
          </div>
        </Link>

        <Link to="/colaboradores" className="block">
          <div className={`rounded-xl p-6 transition-all hover:scale-105 cursor-pointer shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-teal-900/40 to-cyan-900/40 border border-teal-500/30' : 'bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-teal-500/20' : 'bg-teal-100'}`}>
                  <UserCheck className={`w-6 h-6 ${theme === 'dark' ? 'text-teal-400' : 'text-teal-600'}`} />
                </div>
                <div>
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-teal-300' : 'text-teal-800'}`}>
                    Colaboradores Ativos
                  </h3>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {collaboratorStats.newThisMonth > 0 ? `+${collaboratorStats.newThisMonth} este mês` : 'Equipe completa'}
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className={`text-4xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {collaboratorStats.totalActive.toLocaleString('pt-BR')}
              </div>
              <p className={`text-xs ${theme === 'dark' ? 'text-teal-400' : 'text-teal-600'}`}>
                Consultores registrados
              </p>
            </div>
          </div>
        </Link>
      </div>

      <div className={`rounded-xl p-6 ${
        theme === 'dark' ? 'bg-gray-800 border border-cyan-500/20' : 'bg-white border border-gray-200'
      }`}>
        <h2 className={`text-lg font-bold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Status Geral do Sistema
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/feedbacks" className="block">
            <div className={`p-4 rounded-lg transition-all hover:scale-105 ${
              theme === 'dark' ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <MessageSquare className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                <h3 className={`font-semibold ${theme === 'dark' ? 'text-blue-300' : 'text-blue-800'}`}>
                  Feedbacks
                </h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Total
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {generalStats.totalFeedbacks}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Pendentes
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`}>
                    {generalStats.pendingFeedbacks}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Concluídos
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                    {generalStats.completedFeedbacks}
                  </span>
                </div>
              </div>
            </div>
          </Link>

          <Link to="/treinamentos" className="block">
            <div className={`p-4 rounded-lg transition-all hover:scale-105 ${
              theme === 'dark' ? 'bg-green-900/20 border border-green-500/30' : 'bg-green-50 border border-green-200'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <GraduationCap className={`w-6 h-6 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                <h3 className={`font-semibold ${theme === 'dark' ? 'text-green-300' : 'text-green-800'}`}>
                  Treinamentos
                </h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Total
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {generalStats.totalTrainings}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Em andamento
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                    {generalStats.inProgressTrainings}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Concluídos
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                    {generalStats.completedTrainings}
                  </span>
                </div>
              </div>
            </div>
          </Link>

          <Link to="/mentorias" className="block">
            <div className={`p-4 rounded-lg transition-all hover:scale-105 ${
              theme === 'dark' ? 'bg-purple-900/20 border border-purple-500/30' : 'bg-purple-50 border border-purple-200'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <UserCog className={`w-6 h-6 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                <h3 className={`font-semibold ${theme === 'dark' ? 'text-purple-300' : 'text-purple-800'}`}>
                  Mentorias
                </h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Total
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {generalStats.totalMentorships}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Ativas
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                    {generalStats.activeMentorships}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Finalizadas
                  </span>
                  <span className={`font-bold ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {generalStats.finishedMentorships}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-green-900/20 border border-green-500/30' : 'bg-green-50 border border-green-200'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-green-300' : 'text-green-800'}`}>
              Q1 - Excelência
            </h3>
            <Award className={`w-5 h-5 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
          </div>
          <p className={`text-4xl font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
            {quadrantStats.q1.count}
          </p>
          <p className={`text-sm ${theme === 'dark' ? 'text-green-300' : 'text-green-700'}`}>
            {quadrantStats.q1.percentage.toFixed(1)}% - Média ≥ 4.0/dia
          </p>
        </div>

        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-300' : 'text-blue-800'}`}>
              Q2 - Bom
            </h3>
            <CheckCircle className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
          </div>
          <p className={`text-4xl font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
            {quadrantStats.q2.count}
          </p>
          <p className={`text-sm ${theme === 'dark' ? 'text-blue-300' : 'text-blue-700'}`}>
            {quadrantStats.q2.percentage.toFixed(1)}% - 3.0 a 3.99/dia
          </p>
        </div>

        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-yellow-900/20 border border-yellow-500/30' : 'bg-yellow-50 border border-yellow-200'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-800'}`}>
              Q3 - Atenção
            </h3>
            <AlertCircle className={`w-5 h-5 ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`} />
          </div>
          <p className={`text-4xl font-bold ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`}>
            {quadrantStats.q3.count}
          </p>
          <p className={`text-sm ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-700'}`}>
            {quadrantStats.q3.percentage.toFixed(1)}% - 2.0 a 2.99/dia
          </p>
        </div>

        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-red-900/20 border border-red-500/30' : 'bg-red-50 border border-red-200'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-red-300' : 'text-red-800'}`}>
              Q4 - Crítico
            </h3>
            <TrendingDown className={`w-5 h-5 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`} />
          </div>
          <p className={`text-4xl font-bold ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>
            {quadrantStats.q4.count}
          </p>
          <p className={`text-sm ${theme === 'dark' ? 'text-red-300' : 'text-red-700'}`}>
            {quadrantStats.q4.percentage.toFixed(1)}% - {'<'} 2.0/dia
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-gray-800 border border-cyan-500/20' : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <Award className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
            <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Top Performers
            </h2>
          </div>
          <div className="space-y-3">
            {topPerformers.slice(0, 5).map((performer, index) => (
              <div
                key={performer.id}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                    index === 0 ? 'bg-yellow-500 text-white' :
                    index === 1 ? 'bg-gray-400 text-white' :
                    index === 2 ? 'bg-orange-600 text-white' :
                    theme === 'dark' ? 'bg-gray-600 text-gray-300' : 'bg-gray-300 text-gray-600'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className={`font-semibold text-sm ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {performer.name}
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {performer.product}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${
                    performer.quadrant === 'Q1' ? 'text-green-600' :
                    performer.quadrant === 'Q2' ? 'text-blue-600' :
                    performer.quadrant === 'Q3' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {performer.dailyAverage.toFixed(2)}
                  </p>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    matrículas/dia
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-gray-800 border border-cyan-500/20' : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
            <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              {insights.performanceConsolidated.title}
            </h2>
          </div>
          <div className={`p-4 rounded-lg mb-4 ${
            theme === 'dark' ? 'bg-cyan-900/20 border border-cyan-500/30' : 'bg-cyan-50 border border-cyan-200'
          }`}>
            <p className={`text-sm mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
              {insights.performanceConsolidated.description}
            </p>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Consultores Q1+Q2
                </p>
                <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                  {insights.performanceConsolidated.strongPerformers}
                </p>
              </div>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  % Alta Performance
                </p>
                <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`}>
                  {insights.performanceConsolidated.strongPerformersPercentage}%
                </p>
              </div>
            </div>
          </div>

          {insights.strengths.items.length > 0 && (
            <div className="mb-4">
              <h3 className={`text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-green-400' : 'text-green-700'}`}>
                {insights.strengths.title}
              </h3>
              <ul className="space-y-1">
                {insights.strengths.items.map((item, idx) => (
                  <li key={idx} className={`text-sm flex items-start gap-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {insights.attentionPoints.items.length > 0 && (
            <div>
              <h3 className={`text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-700'}`}>
                {insights.attentionPoints.title}
              </h3>
              <ul className="space-y-1">
                {insights.attentionPoints.items.slice(0, 3).map((item, idx) => (
                  <li key={idx} className={`text-sm flex items-start gap-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    <AlertCircle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className={`rounded-xl p-6 shadow-lg ${
        theme === 'dark' ? 'bg-gray-800 border border-cyan-500/20' : 'bg-white border border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Target className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
            <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              {insights.recommendedActions.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Crítico</span>
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-orange-500"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Alto</span>
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Médio</span>
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Baixo</span>
            </span>
          </div>
        </div>
        {insights.recommendedActions.items.length === 0 ? (
          <div className={`p-6 rounded-lg text-center ${
            theme === 'dark' ? 'bg-green-900/20 border border-green-500/30' : 'bg-green-50 border border-green-200'
          }`}>
            <CheckCircle className={`w-12 h-12 mx-auto mb-3 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
            <p className={`text-lg font-semibold ${theme === 'dark' ? 'text-green-300' : 'text-green-700'}`}>
              Excelente trabalho!
            </p>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
              Todas as ações prioritárias estão em dia. Continue monitorando o dashboard.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {insights.recommendedActions.items.map((actionItem, idx) => {
              const priorityConfig = {
                critical: {
                  bg: theme === 'dark' ? 'bg-red-900/30 hover:bg-red-900/40' : 'bg-red-50 hover:bg-red-100',
                  border: 'border-red-500',
                  badge: 'bg-red-500',
                  icon: AlertTriangle
                },
                high: {
                  bg: theme === 'dark' ? 'bg-orange-900/30 hover:bg-orange-900/40' : 'bg-orange-50 hover:bg-orange-100',
                  border: 'border-orange-500',
                  badge: 'bg-orange-500',
                  icon: AlertCircle
                },
                medium: {
                  bg: theme === 'dark' ? 'bg-yellow-900/30 hover:bg-yellow-900/40' : 'bg-yellow-50 hover:bg-yellow-100',
                  border: 'border-yellow-500',
                  badge: 'bg-yellow-500',
                  icon: Clock
                },
                low: {
                  bg: theme === 'dark' ? 'bg-blue-900/30 hover:bg-blue-900/40' : 'bg-blue-50 hover:bg-blue-100',
                  border: 'border-blue-500',
                  badge: 'bg-blue-500',
                  icon: Target
                }
              };

              const config = priorityConfig[actionItem.priority];
              const Icon = config.icon;

              return (
                <Link key={idx} to={actionItem.link} className="block">
                  <div className={`p-4 rounded-lg border-l-4 transition-all cursor-pointer ${config.bg} ${config.border}`}>
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${config.badge}`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <div className={`w-2 h-2 rounded-full ${config.badge}`}></div>
                          <span className={`text-xs font-semibold uppercase ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            {actionItem.priority === 'critical' ? 'Crítico' :
                             actionItem.priority === 'high' ? 'Alta Prioridade' :
                             actionItem.priority === 'medium' ? 'Média Prioridade' : 'Baixa Prioridade'}
                          </span>
                        </div>
                        <p className={`text-sm ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                          {actionItem.action}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {insights.opportunities.items.length > 0 && (
        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-orange-900/20 border border-orange-500/30' : 'bg-orange-50 border border-orange-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className={`w-6 h-6 ${theme === 'dark' ? 'text-orange-400' : 'text-orange-600'}`} />
            <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-orange-300' : 'text-orange-800'}`}>
              {insights.opportunities.title}
            </h2>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insights.opportunities.items.map((opportunity, idx) => (
              <li
                key={idx}
                className={`text-sm flex items-start gap-2 p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-orange-900/30 text-orange-300' : 'bg-orange-100 text-orange-700'
                }`}
              >
                <AlertCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                  theme === 'dark' ? 'text-orange-400' : 'text-orange-600'
                }`} />
                <span>{opportunity}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!selectedDepartment && departmentStats.length > 0 && (
        <div className={`rounded-xl p-6 shadow-lg ${
          theme === 'dark' ? 'bg-gray-800 border border-cyan-500/20' : 'bg-white border border-gray-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <Users className={`w-6 h-6 ${theme === 'dark' ? 'text-cyan-400' : 'text-blue-600'}`} />
            <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Drill-Down por Departamento/Produto
            </h2>
          </div>
          <div className="space-y-4">
            {departmentStats.map((dept) => (
              <div
                key={dept.product}
                className={`p-4 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    {dept.product}
                  </h3>
                  <div className="text-right">
                    <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      {dept.totalConsultants} consultores
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {dept.totalEnrollments} matrículas | Média: {dept.dailyAverage.toFixed(2)}/dia
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div className={`p-2 rounded text-center ${
                    theme === 'dark' ? 'bg-green-900/30' : 'bg-green-100'
                  }`}>
                    <p className={`text-lg font-bold ${theme === 'dark' ? 'text-green-400' : 'text-green-700'}`}>
                      {dept.quadrants.q1.count}
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-green-300' : 'text-green-600'}`}>
                      Q1 ({dept.quadrants.q1.percentage.toFixed(0)}%)
                    </p>
                  </div>
                  <div className={`p-2 rounded text-center ${
                    theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
                  }`}>
                    <p className={`text-lg font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-700'}`}>
                      {dept.quadrants.q2.count}
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-blue-300' : 'text-blue-600'}`}>
                      Q2 ({dept.quadrants.q2.percentage.toFixed(0)}%)
                    </p>
                  </div>
                  <div className={`p-2 rounded text-center ${
                    theme === 'dark' ? 'bg-yellow-900/30' : 'bg-yellow-100'
                  }`}>
                    <p className={`text-lg font-bold ${theme === 'dark' ? 'text-yellow-400' : 'text-yellow-700'}`}>
                      {dept.quadrants.q3.count}
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-yellow-300' : 'text-yellow-600'}`}>
                      Q3 ({dept.quadrants.q3.percentage.toFixed(0)}%)
                    </p>
                  </div>
                  <div className={`p-2 rounded text-center ${
                    theme === 'dark' ? 'bg-red-900/30' : 'bg-red-100'
                  }`}>
                    <p className={`text-lg font-bold ${theme === 'dark' ? 'text-red-400' : 'text-red-700'}`}>
                      {dept.quadrants.q4.count}
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-red-300' : 'text-red-600'}`}>
                      Q4 ({dept.quadrants.q4.percentage.toFixed(0)}%)
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
