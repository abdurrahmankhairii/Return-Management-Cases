"use client";

import { useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  FastForward,
  FileText,
  Loader2,
} from "lucide-react";
import {
  api,
  AutomationLog,
  formatShortTime,
  PostResolutionTask,
} from "@/lib/api";

interface Props {
  tasks: PostResolutionTask[];
  logs: AutomationLog[];
  onRefreshAll: () => Promise<void>;
  onNotify: (message: string) => void;
}

const TASK_TABS = [
  { key: "ALL", label: "All" },
  { key: "WAREHOUSE_DISPOSITION", label: "Warehouse" },
  { key: "INSURANCE_CLAIM", label: "Insurance" },
  { key: "LOGISTICS_CLAIM", label: "Logistics" },
  { key: "SELLER_DISPUTE", label: "Seller Disputes" },
  { key: "FINANCE_ACTION", label: "Finance" },
];

const TASK_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "WAITING_PARTNER",
  "ESCALATED",
  "COMPLETED",
  "AUTO_RULED",
];

function taskDotColor(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "bg-[#10B981]";
    case "AUTO_RULED":
      return "bg-[#0095DA]";
    case "ESCALATED":
      return "bg-[#DC2626]";
    case "WAITING_PARTNER":
      return "bg-[#D97706]";
    default:
      return "bg-[#94A3B8]";
  }
}

function logDotColor(eventType: string): string {
  switch (eventType) {
    case "SUPERVISOR_ESCALATION":
      return "bg-[#DC2626]";
    case "SELLER_AUTO_DEBIT":
      return "bg-[#D97706]";
    case "CUSTOMER_NOTIFIED":
      return "bg-[#10B981]";
    case "TIME_SIMULATED":
      return "bg-[#0095DA]";
    default:
      return "bg-[#94A3B8]";
  }
}

export default function PostResolutionHubView({
  tasks,
  logs,
  onRefreshAll,
  onNotify,
}: Props) {
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [expandedPacketId, setExpandedPacketId] = useState<number | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);

  const visibleTasks =
    activeFilter === "ALL"
      ? tasks
      : tasks.filter((t) => t.task_type === activeFilter);

  async function handleSimulateTick() {
    setSimulating(true);
    try {
      const res = await api.simulateTime(24);
      await onRefreshAll();
      onNotify(
        `Clock advanced +24h: ${res.escalations} escalations, ${res.auto_rulings} seller auto debit rulings, ${res.reminders} reminders.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "SLA simulation failed.");
    } finally {
      setSimulating(false);
    }
  }

  async function handleStatusChange(task: PostResolutionTask, nextStatus: string) {
    setUpdatingTaskId(task.id);
    try {
      await api.updateTask(task.id, {
        status: nextStatus,
        disposition_outcome:
          nextStatus === "COMPLETED" ? "Verified Complete" : task.disposition_outcome || undefined,
      });
      await onRefreshAll();
      onNotify(`Updated "${task.title}" to ${nextStatus.replace("_", " ")}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update task.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Recovery and Claim Operations
          </h1>
          <p className="text-xs text-[#64748B]">
            Track reverse warehouse routing, courier and insurance claims, seller disputes, and finance settlements.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSimulateTick}
          disabled={simulating}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#007AB8] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#006499] disabled:opacity-60"
        >
          {simulating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Advancing Clock...
            </>
          ) : (
            <>
              <FastForward className="h-3.5 w-3.5" />
              Advance Clock +24h
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TASK_TABS.map((tab) => {
          const count =
            tab.key === "ALL"
              ? tasks.length
              : tasks.filter((t) => t.task_type === tab.key).length;
          const active = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
              }`}
            >
              {tab.label} <span className="ml-0.5 tabular-nums text-[11px]">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7 min-w-0">
          {visibleTasks.length === 0 && (
            <div className="rounded-md border border-[#E2E8F0] bg-white px-4 py-4 text-left">
              <p className="text-xs font-medium text-[#0F172A]">
                No recovery tasks dispatched yet.
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Approve an analyzed ticket in Case Review to generate warehouse, claim, seller dispute, and finance tasks.
              </p>
            </div>
          )}

          {visibleTasks.map((task) => {
            const pct = Math.min(
              100,
              Math.round((task.hours_elapsed / Math.max(1, task.sla_hours)) * 100)
            );
            const overdue = task.hours_elapsed >= task.sla_hours && task.status !== "COMPLETED";
            const packetOpen = expandedPacketId === task.id;

            return (
              <div
                key={task.id}
                className={`rounded-md border bg-white p-3.5 ${
                  task.status === "ESCALATED"
                    ? "border-[#FCA5A5]"
                    : "border-[#E2E8F0]"
                }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      {task.case_code && (
                        <span className="font-mono font-semibold text-[#0F172A]">
                          {task.case_code}
                        </span>
                      )}
                      <span>·</span>
                      <span>{task.owner_team}</span>
                    </div>
                    <h3 className="mt-0.5 text-sm font-semibold text-[#0F172A]">{task.title}</h3>
                    <p className="mt-0.5 text-xs leading-snug text-[#475569]">{task.details}</p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#334155]">
                    <span className={`h-2 w-2 rounded-full ${taskDotColor(task.status)}`} />
                    <span className={task.status === "ESCALATED" ? "text-[#B91C1C] font-semibold" : ""}>
                      {task.status.replace("_", " ")}
                    </span>
                  </span>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#64748B]">Internal SLA</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        overdue ? "text-[#B91C1C]" : "text-[#334155]"
                      }`}
                    >
                      {task.hours_elapsed}h / {task.sla_hours}h
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#F1F5F9]">
                    <div
                      className={`h-full transition-all ${
                        task.status === "COMPLETED"
                          ? "bg-[#10B981]"
                          : overdue || task.status === "ESCALATED"
                          ? "bg-[#DC2626]"
                          : "bg-[#0095DA]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {task.disposition_outcome && (
                      <span className="text-[#475569]">
                        Outcome: <strong className="text-[#0F172A]">{task.disposition_outcome}</strong>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedPacketId(packetOpen ? null : task.id)}
                      className="inline-flex items-center gap-1 font-medium text-[#007AB8] hover:underline"
                    >
                      <FileText className="h-3 w-3" />
                      {packetOpen ? "Hide Packet" : "Evidence Packet"}
                      {packetOpen ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor={`status-${task.id}`} className="text-[11px] text-[#64748B]">
                      Status
                    </label>
                    <select
                      id={`status-${task.id}`}
                      disabled={updatingTaskId === task.id}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value)}
                      className="op-select h-7 rounded-md border border-[#CBD5E1] bg-white pl-2 text-xs font-medium text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                    >
                      {TASK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {packetOpen && (
                  <pre className="mt-2.5 overflow-x-auto rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono text-[11px] leading-relaxed text-[#334155]">
                    {JSON.stringify(task.evidence_packet, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}
        </div>

        <div className="xl:col-span-5 min-w-0">
          <div className="rounded-md border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[#0095DA]" />
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Workflow Activity & Customer Updates
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {logs.length} events
              </span>
            </div>

            <div className="max-h-[620px] divide-y divide-[#E2E8F0] overflow-y-auto px-4">
              {logs.map((log) => (
                <div key={log.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${logDotColor(log.event_type)}`} />
                      <span className="font-medium text-[#0F172A] truncate">
                        {log.event_type.replaceAll("_", " ")}
                      </span>
                      {log.case_code && (
                        <span className="font-mono text-[11px] text-[#007AB8]">
                          {log.case_code}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                      {formatShortTime(log.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 leading-snug text-[#334155]">{log.summary}</p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    {log.channel} · {log.recipient}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
