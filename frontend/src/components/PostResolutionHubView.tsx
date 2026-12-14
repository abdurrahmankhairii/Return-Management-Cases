"use client";

import { useState } from "react";
import {
  Activity,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FastForward,
  FileText,
  Loader2,
  ShieldAlert,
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
  { key: "ALL", label: "All Tasks" },
  { key: "WAREHOUSE_DISPOSITION", label: "Warehouse Disposition" },
  { key: "INSURANCE_CLAIM", label: "Insurance Claims" },
  { key: "LOGISTICS_CLAIM", label: "Logistics Claims" },
  { key: "SELLER_DISPUTE", label: "Marketplace Seller Disputes" },
  { key: "FINANCE_ACTION", label: "Finance Actions" },
];

const TASK_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "WAITING_PARTNER",
  "ESCALATED",
  "COMPLETED",
  "AUTO_RULED",
];

function taskBadgeColor(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]";
    case "AUTO_RULED":
      return "border-[#BAE6FD] bg-[#EBF7FD] text-[#007AB8]";
    case "ESCALATED":
      return "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]";
    case "WAITING_PARTNER":
      return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
    default:
      return "border-[#CBD5E1] bg-[#F8FAFC] text-[#334155]";
  }
}

function logBadgeColor(eventType: string): string {
  switch (eventType) {
    case "SUPERVISOR_ESCALATION":
      return "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]";
    case "SELLER_AUTO_DEBIT":
      return "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
    case "CUSTOMER_NOTIFIED":
      return "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]";
    case "TIME_SIMULATED":
      return "bg-[#EBF7FD] text-[#007AB8] border-[#BAE6FD]";
    default:
      return "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]";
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
        `Simulated +24 hours: ${res.escalations} escalations, ${res.auto_rulings} seller auto debit rulings, and ${res.reminders} reminders fired.`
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
      onNotify(`Updated "${task.title}" to ${nextStatus}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update task.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Recovery and Claim Operations
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage reverse warehouse routing, courier and insurance claims, marketplace seller disputes, and finance settlements in one queue.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSimulateTick}
          disabled={simulating}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#007AB8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006499] disabled:opacity-60"
        >
          {simulating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Advancing Clock...
            </>
          ) : (
            <>
              <FastForward className="h-4 w-4" />
              Advance Clock +24h
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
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
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#BAE6FD] hover:text-[#007AB8]"
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {visibleTasks.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#BAE6FD] bg-white p-10 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">
                No active recovery tasks yet
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Open a ticket in Case Review, run AI Review, and click Approve and Dispatch to generate warehouse, claim, seller dispute, and finance tasks.
              </p>
            </div>
          )}

          {visibleTasks.map((task) => {
            const pct = Math.min(100, Math.round((task.hours_elapsed / Math.max(1, task.sla_hours)) * 100));
            const overdue = task.hours_elapsed >= task.sla_hours && task.status !== "COMPLETED";
            const packetOpen = expandedPacketId === task.id;

            return (
              <div
                key={task.id}
                className={`rounded-xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
                  task.status === "ESCALATED"
                    ? "border-[#FCA5A5]"
                    : "border-[#E2E8F0]"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {task.case_code && (
                        <span className="rounded border border-[#BAE6FD] bg-[#EBF7FD] px-2 py-0.5 text-xs font-bold text-[#007AB8]">
                          {task.case_code}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-[#64748B]">
                        {task.owner_team}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[#0F172A]">{task.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">{task.details}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${taskBadgeColor(
                        task.status
                      )}`}
                    >
                      {task.status === "ESCALATED" && <ShieldAlert className="h-3.5 w-3.5" />}
                      {task.status === "COMPLETED" && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {task.status.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-[#475569]">
                      <Clock className="h-3.5 w-3.5 text-[#0095DA]" />
                      Internal Stakeholder SLA Progress
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        overdue ? "text-[#B91C1C]" : "text-[#0F172A]"
                      }`}
                    >
                      {task.hours_elapsed}h / {task.sla_hours}h
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className={`h-full rounded-full transition-all ${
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

                <div className="mt-4 flex flex-col gap-3 border-t border-[#E2E8F0] pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    {task.disposition_outcome && (
                      <span className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#334155]">
                        Outcome: {task.disposition_outcome}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedPacketId(packetOpen ? null : task.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#007AB8] hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {packetOpen ? "Hide Evidence Packet" : "View Auto Compiled Packet"}
                      {packetOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor={`status-${task.id}`} className="text-xs font-medium text-[#64748B]">
                      Status:
                    </label>
                    <select
                      id={`status-${task.id}`}
                      disabled={updatingTaskId === task.id}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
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
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px] leading-relaxed text-[#334155]">
                    {JSON.stringify(task.evidence_packet, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}
        </div>

        <div className="xl:col-span-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#0095DA]" />
                <h2 className="text-sm font-bold text-[#0F172A]">
                  Workflow Activity and Customer Updates
                </h2>
              </div>
              <span className="rounded-full bg-[#EBF7FD] px-2.5 py-0.5 text-xs font-semibold text-[#007AB8] tabular-nums">
                {logs.length} events
              </span>
            </div>

            <div className="mt-3 max-h-[680px] space-y-3 overflow-y-auto pr-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold ${logBadgeColor(
                          log.event_type
                        )}`}
                      >
                        {log.event_type === "CUSTOMER_NOTIFIED" && <BellRing className="h-3 w-3" />}
                        {log.event_type.replaceAll("_", " ")}
                      </span>
                      {log.case_code && (
                        <span className="font-bold text-[#007AB8]">{log.case_code}</span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#64748B] tabular-nums">
                      {formatShortTime(log.created_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#0F172A]">{log.summary}</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Channel: {log.channel} | Recipient: {log.recipient}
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
