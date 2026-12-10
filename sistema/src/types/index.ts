// ============================================
// TIPOS PRINCIPAIS
// ============================================

export type ContributionRule = 'free' | 'equal_split' | 'custom_quota' | 'emprestimo_cotas';

export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
  color: string;
  icon: string;
  image_url?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  group_id?: string | null;
  contribution_rule: ContributionRule;
  /** Valor de uma cota — só relevante quando contribution_rule = 'emprestimo_cotas'. */
  valor_por_cota?: number | null;
  /** Taxa de juros padrão dos empréstimos dessa caixinha (ex: 10 = 10% ao mês) — só relevante quando contribution_rule = 'emprestimo_cotas'. */
  taxa_juros_padrao?: number | null;
  /** nov12_v5: taxa do administrador, R$ por participante, cobrada uma vez no acerto final. */
  taxa_admin?: number | null;
  is_favorite: boolean;
  user_id: string;
  created_at: string;
}

export interface Contribution {
  id: string;
  goal_id: string;
  amount: number;
  contributor_name: string | null;
  source: 'salary' | 'bonus' | 'other';
  user_id: string;
  created_at: string;
}

export interface DashboardStats {
  total_saved: number;
  total_target: number;
  total_goals: number;
  total_contributions: number;
  total_contributed: number;
}

export interface Participant {
  id: string;
  name: string;
  email?: string | null;
  avatar_color: string;
  image_url?: string | null;
  linked_user_id?: string | null;
  /** true = este registro representa o próprio dono da conta (criado automaticamente),
   *  não um amigo cadastrado por ele. Não conta no limite de amigos do plano. */
  is_self: boolean;
  user_id: string;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  color: string;
  icon: string;
  user_id: string;
  created_at: string;
}

export type EventRecurrence = 'none' | 'monthly' | 'yearly';

export interface CalendarEvent {
  id: string;
  title: string;
  notes: string | null;
  event_date: string;
  /** Horário do evento no formato "HH:MM" (24h), ou null = evento sem hora definida (dia inteiro). */
  event_time: string | null;
  icon: string;
  color: string;
  goal_id: string | null;
  recurrence: EventRecurrence;
  user_id: string;
  created_at: string;
}

/** Vínculo entre uma caixinha e um amigo, incluindo a cota individual (quando aplicável). */
export interface GoalParticipantLink {
  goal_id: string;
  participant_id: string;
  quota: number | null;
  /** Contagem de cotas (1, 2, 3...) — só usado quando a goal é contribution_rule='emprestimo_cotas'. Não confundir com "quota" acima, que é dinheiro. */
  numero_cotas: number | null;
}

// ============================================
// TIPOS PARA FORMULÁRIOS
// ============================================

export interface CreateParticipantInput {
  name: string;
  email?: string | null;
  avatar_color: string;
  image_url?: string | null;
}

export interface UpdateGoalInput {
  name?: string;
  target?: number;
  color?: string;
  icon?: string;
  image_url?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  group_id?: string | null;
  contribution_rule?: ContributionRule;
  valor_por_cota?: number | null;
  taxa_juros_padrao?: number | null;
  taxa_admin?: number | null;
  is_favorite?: boolean;
}

export interface UpdateContributionInput {
  amount?: number;
  contributor_name?: string | null;
  source?: 'salary' | 'bonus' | 'other';
}

export interface UpdateParticipantInput {
  name?: string;
  email?: string | null;
  avatar_color?: string;
  image_url?: string | null;
}

export interface CreateGoalInput {
  name: string;
  target: number;
  color: string;
  icon: string;
  image_url?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  group_id?: string | null;
  contribution_rule?: ContributionRule;
  valor_por_cota?: number | null;
  taxa_juros_padrao?: number | null;
  taxa_admin?: number | null;
}

export interface CreateContributionInput {
  goal_id: string;
  amount: number;
  contributor_name?: string;
  source: 'salary' | 'bonus' | 'other';
}

export interface CreateGroupInput {
  name: string;
  color: string;
  icon: string;
}

export interface UpdateGroupInput {
  name?: string;
  color?: string;
  icon?: string;
}

export interface CreateEventInput {
  title: string;
  notes?: string | null;
  event_date: string;
  event_time?: string | null;
  icon: string;
  color: string;
  goal_id?: string | null;
  recurrence: EventRecurrence;
}

export interface UpdateEventInput {
  title?: string;
  notes?: string | null;
  event_date?: string;
  event_time?: string | null;
  icon?: string;
  color?: string;
  goal_id?: string | null;
  recurrence?: EventRecurrence;
}

export interface SupportMessage {
  id: string;
  user_id: string;
  subject: string;
  message: string;
  status: 'open' | 'closed';
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface CreateSupportMessageInput {
  subject: string;
  message: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  role: 'admin' | 'user';
  plan: 'free' | 'monthly' | 'annual';
  plan_status: 'active' | 'blocked';
  notify_contributions: boolean;
  notify_goal_reminders: boolean;
  notify_tips: boolean;
  created_at: string;
}

export interface UpdateProfileInput {
  display_name?: string;
  avatar_url?: string | null;
  notify_contributions?: boolean;
  notify_goal_reminders?: boolean;
  notify_tips?: boolean;
}

export interface Plan {
  id: string;
  key: string;
  name: string;
  price_monthly: number | null;
  price_annual: number | null;
  is_active: boolean;
  display_order: number;
}

export interface PlanFeature {
  id: string;
  plan_id: string;
  feature_key: string;
  feature_value: number | boolean | string | null;
}

// ============================================
// TIPOS PARA COMPONENTES
// ============================================

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  subtitle?: string;
  type: ToastType;
  duration?: number;
}
