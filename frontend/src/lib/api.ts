export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

export interface HealthResponse {
  status: string;
  database: string;
  ai_mode: "live" | "fallback";
  model_name: string;
  watermark: string;
}

export interface QuestionVerdict {
  verdict: string;
  rationale: string;
}

export interface CaseEvent {
  id: number;
  case_id: number;
  actor_role: string;
  channel: string;
  message: string;
  created_at: string;
}

export interface AIAssessment {
  id: number;
  case_id: number;
  execution_mode: string;
  model_name: string;
  executive_summary: string;
  recommended_tier: string;
  confidence_score: number;
  detected_conflicts: string[];
  q1_evidence_valid: QuestionVerdict;
  q2_absorb_company_x: QuestionVerdict;
  q3_claim_target: QuestionVerdict;
  q4_insurance_covered: QuestionVerdict;
  q5_recover_resell: QuestionVerdict;
  draft_customer_reply: string;
  draft_seller_message: string;
  specialist_overrides: Record<string, { ai_verdict: string; specialist_verdict: string }>;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface PostResolutionTask {
  id: number;
  case_id: number;
  case_code: string | null;
  product_name: string | null;
  task_type: string;
  owner_team: string;
  title: string;
  details: string;
  evidence_packet: Record<string, unknown>;
  status: string;
  sla_hours: number;
  hours_elapsed: number;
  disposition_outcome: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationLog {
  id: number;
  case_id: number | null;
  case_code: string | null;
  task_id: number | null;
  event_type: string;
  channel: string;
  recipient: string;
  summary: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface ReturnCaseSummary {
  id: number;
  case_code: string;
  title: string;
  order_id: string;
  customer_name: string;
  product_name: string;
  sku: string;
  category: string;
  order_value_idr: number;
  seller_type: string;
  seller_name: string;
  insurance_active: boolean;
  evidence_image_url: string;
  triage_tier: string | null;
  status: string;
  sla_deadline: string;
  sla_remaining_hours: number;
  virtual_clock_offset_hours: number;
  event_count: number;
  task_count: number;
  has_assessment: boolean;
  created_at: string;
}

export interface ReturnCaseDetail extends ReturnCaseSummary {
  complaint_text: string;
  wms_packing_log: Record<string, unknown>;
  logistics_log: Record<string, unknown>;
  events: CaseEvent[];
  latest_assessment: AIAssessment | null;
  tasks: PostResolutionTask[];
  logs: AutomationLog[];
}

export interface ImpactMetrics {
  simulated_daily_volume: number;
  baseline_daily_volume: number;
  team_headcount_assumption: number;
  team_daily_capacity_hours: number;
  live_workbench_counts: {
    total_cases: number;
    analyzed_cases: number;
    approved_cases: number;
    active_post_resolution_tasks: number;
    automated_events_logged: number;
  };
  capacity_comparison: Array<{
    scenario: string;
    as_is_hours: number;
    to_be_hours: number;
    capacity_ceiling: number;
  }>;
  handling_time_breakdown: Array<{
    stage: string;
    as_is_min: number;
    to_be_min: number;
  }>;
  kpi_scorecard: Array<{
    metric: string;
    baseline: string;
    target: string;
    source: string;
  }>;
  verified_facts: string[];
  explicit_assumptions: string[];
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function resolveAssetUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path}`;
}

export function formatIdr(amount: number): string {
  return `IDR ${new Intl.NumberFormat("en-US").format(amount)}`;
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const api = {
  getHealth: () => requestJson<HealthResponse>("/api/health"),
  listCases: (params?: {
    tier?: string;
    status?: string;
    seller_type?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.tier && params.tier !== "ALL") qs.set("tier", params.tier);
    if (params?.status && params.status !== "ALL") qs.set("status", params.status);
    if (params?.seller_type && params.seller_type !== "ALL") qs.set("seller_type", params.seller_type);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return requestJson<ReturnCaseSummary[]>(`/api/cases${suffix}`);
  },
  getCase: (id: number) => requestJson<ReturnCaseDetail>(`/api/cases/${id}`),
  createCase: (formData: FormData) =>
    requestJson<ReturnCaseDetail>("/api/cases", {
      method: "POST",
      body: formData,
    }),
  analyzeCase: (id: number) =>
    requestJson<AIAssessment>(`/api/cases/${id}/analyze`, { method: "POST" }),
  approveCase: (
    id: number,
    payload: {
      approved_by: string;
      q1_verdict?: string;
      q2_verdict?: string;
      q3_verdict?: string;
      q4_verdict?: string;
      q5_verdict?: string;
      customer_reply?: string;
      seller_message?: string;
    }
  ) =>
    requestJson<PostResolutionTask[]>(`/api/cases/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  listTasks: (params?: { task_type?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.task_type && params.task_type !== "ALL") qs.set("task_type", params.task_type);
    if (params?.status && params.status !== "ALL") qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return requestJson<PostResolutionTask[]>(`/api/tasks${suffix}`);
  },
  updateTask: (
    taskId: number,
    payload: { status: string; disposition_outcome?: string; note?: string }
  ) =>
    requestJson<PostResolutionTask>(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  listLogs: (limit = 60) => requestJson<AutomationLog[]>(`/api/automation/logs?limit=${limit}`),
  simulateTime: (hours = 24) =>
    requestJson<{
      hours_added: number;
      tasks_evaluated: number;
      escalations: number;
      auto_rulings: number;
      reminders: number;
      triggered_events: string[];
    }>("/api/automation/simulate-time", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hours }),
    }),
  getImpactMetrics: (dailyVolume = 390) =>
    requestJson<ImpactMetrics>(`/api/metrics/impact?daily_volume=${dailyVolume}`),
  resetDemo: () =>
    requestJson<{ status: string; cases_seeded: number }>("/api/demo/reset", {
      method: "POST",
    }),
};
