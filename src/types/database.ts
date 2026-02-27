export type UserRole = 'consultor' | 'avaliador' | 'supervisor' | 'administrador' | 'qualidade';
export type UserStatus = 'ativo' | 'inativo' | 'afastado' | 'desligado';
export type AuditStatus = 'pendente' | 'em_analise' | 'concluido';
export type FeedbackCategory = 'tecnica' | 'comportamental' | 'processo' | 'comunicacao' | 'produto' | 'outro';
export type ActionStatus = 'pendente' | 'em_progresso' | 'concluida' | 'cancelada';
export type MentoringType = 'individual' | 'grupo' | 'acompanhamento' | 'corretiva' | 'desenvolvimento';
export type TrainingCategory = 'produto' | 'tecnica_vendas' | 'atendimento' | 'sistema' | 'compliance' | 'desenvolvimento_pessoal';
export type GoalType = 'individual' | 'equipe' | 'empresa';
export type GoalPeriod = 'diario' | 'semanal' | 'mensal' | 'trimestral' | 'anual';
export type RecognitionType = 'top_performer' | 'qualidade_excelente' | 'evolucao_rapida' | 'meta_superada' | 'melhor_conversao' | 'destaque_dia' | 'destaque_semana' | 'destaque_mes';
export type RequestType = 'mentoria' | 'treinamento' | 'sugestao' | 'observacao';
export type RequestPriority = 'baixa' | 'media' | 'alta';
export type RequestStatus = 'pendente' | 'em_analise' | 'aprovada' | 'rejeitada' | 'concluida';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          status: UserStatus;
          avatar_url: string | null;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      consultants: {
        Row: {
          id: string;
          profile_id: string;
          supervisor_id: string | null;
          team_name: string | null;
          hire_date: string;
          termination_date: string | null;
          current_quality_score: number | null;
          last_quality_audit_date: string | null;
          total_enrollments: number;
          conversion_rate: number | null;
          average_service_time: number | null;
          status: string;
          product: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['consultants']['Row'], 'id' | 'created_at' | 'updated_at' | 'total_enrollments' | 'conversion_rate' | 'average_service_time' | 'current_quality_score' | 'last_quality_audit_date'>;
        Update: Partial<Database['public']['Tables']['consultants']['Insert']>;
      };
      quality_audits: {
        Row: {
          id: string;
          consultant_id: string;
          auditor_id: string;
          audit_date: string;
          score: number;
          status: string;
          call_reference: string | null;
          feedback: string | null;
          duration_minutes: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['quality_audits']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['quality_audits']['Insert']>;
      };
      quality_feedbacks: {
        Row: {
          id: string;
          audit_id: string;
          category: FeedbackCategory;
          title: string;
          description: string;
          is_positive: boolean;
          priority: number;
          requires_action: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['quality_feedbacks']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['quality_feedbacks']['Insert']>;
      };
      mentoring_sessions: {
        Row: {
          id: string;
          consultant_id: string;
          mentor_id: string;
          session_date: string;
          type: string;
          title: string;
          description: string | null;
          duration_minutes: number | null;
          objectives: string[] | null;
          outcomes: string | null;
          next_steps: string | null;
          notes: string | null;
          quality_score_before: number | null;
          quality_score_after: number | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['mentoring_sessions']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['mentoring_sessions']['Insert']>;
      };
      trainings: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          category: string;
          instructor_name: string | null;
          duration_hours: number | null;
          training_date: string;
          survey_link: string | null;
          materials_link: string | null;
          is_mandatory: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['trainings']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['trainings']['Insert']>;
      };
      goals: {
        Row: {
          id: string;
          consultant_id: string | null;
          team_name: string | null;
          type: GoalType;
          period: GoalPeriod;
          metric_name: string;
          target_value: number;
          start_date: string;
          end_date: string;
          description: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['goals']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['goals']['Insert']>;
      };
      performance_metrics: {
        Row: {
          id: string;
          consultant_id: string;
          metric_date: string;
          calls_made: number;
          calls_answered: number;
          enrollments: number;
          conversion_rate: number | null;
          average_ticket: number | null;
          revenue_generated: number | null;
          quality_score: number | null;
          attendance_score: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['performance_metrics']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['performance_metrics']['Insert']>;
      };
      recognitions: {
        Row: {
          id: string;
          consultant_id: string;
          type: RecognitionType;
          title: string;
          description: string | null;
          metric_value: number | null;
          recognition_date: string;
          created_by: string | null;
          is_public: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['recognitions']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['recognitions']['Insert']>;
      };
      supervisor_requests: {
        Row: {
          id: string;
          supervisor_id: string;
          request_type: RequestType;
          title: string;
          description: string;
          priority: RequestPriority;
          status: RequestStatus;
          target_area: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['supervisor_requests']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['supervisor_requests']['Insert']>;
      };
      performance_periods: {
        Row: {
          id: string;
          name: string;
          start_date: string;
          end_date: string;
          working_days: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['performance_periods']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['performance_periods']['Insert']>;
      };
      period_goals: {
        Row: {
          id: string;
          period_id: string;
          product: string;
          goal_total: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['period_goals']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['period_goals']['Insert']>;
      };
      daily_production: {
        Row: {
          id: string;
          consultant_id: string;
          period_id: string;
          production_date: string;
          enrollments: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['daily_production']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['daily_production']['Insert']>;
      };
    };
  };
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  avatar_url?: string | null;
  phone?: string | null;
}

export interface Consultant extends Profile {
  consultant_id: string;
  supervisor_id?: string | null;
  team_name?: string | null;
  hire_date: string;
  current_quality_score?: number | null;
  total_enrollments: number;
  conversion_rate?: number | null;
}

export interface SystemModule {
  id: string;
  module_key: string;
  module_name: string;
  module_path: string;
  module_icon: string;
  category: 'navegacao' | 'sistema';
  display_order: number;
  is_active: boolean;
  description?: string | null;
  parent_module_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RolePermission {
  id: string;
  role: UserRole;
  module_id: string;
  can_access: boolean;
  created_at: string;
  updated_at: string;
}

export interface ModuleWithPermission extends SystemModule {
  can_access?: boolean;
  children?: ModuleWithPermission[];
}

export interface PerformancePeriod {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  working_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PeriodGoal {
  id: string;
  period_id: string;
  product: string;
  goal_total: number;
  created_at: string;
  updated_at: string;
}

export interface DailyProduction {
  id: string;
  consultant_id: string;
  period_id: string;
  production_date: string;
  enrollments: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConsultantPerformance {
  consultant_id: string;
  consultant_name: string;
  product: string;
  period_id: string;
  period_name: string;
  start_date: string;
  end_date: string;
  working_days: number;
  result_to_date: number;
  days_worked: number;
  daily_average: number;
  period_projection: number;
  quadrant: string;
  goal_total?: number | null;
}

export type Quadrant = '1º Quadrante' | '2º Quadrante' | '3º Quadrante' | '4º Quadrante';

export interface ProductConsolidation {
  product: string;
  period_name: string;
  goal: number;
  result: number;
  projection: number;
  quadrant: Quadrant;
  consultants_count: number;
}
