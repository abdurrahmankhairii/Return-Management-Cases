"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Cpu,
  Layers,
  ListChecks,
  RotateCcw,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import {
  api,
  AutomationLog,
  HealthResponse,
  ImpactMetrics,
  PostResolutionTask,
  ReturnCaseDetail,
  ReturnCaseSummary,
} from "@/lib/api";
import ReturnQueueView from "./ReturnQueueView";
import InvestigationWorkbenchView from "./InvestigationWorkbenchView";
import PostResolutionHubView from "./PostResolutionHubView";
import CapacityImpactView from "./CapacityImpactView";

type TabId = "queue" | "investigation" | "recovery" | "impact";

const WATERMARK_TEXT =
  "\u00a9 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only";

export default function ReturnWorkbench() {
  const [activeTab, setActiveTab] = useState<TabId>("queue");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [cases, setCases] = useState<ReturnCaseSummary[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [selectedCase, setSelectedCase] = useState<ReturnCaseDetail | null>(null);
  const [loadingCase, setLoadingCase] = useState(false);
  const [tasks, setTasks] = useState<PostResolutionTask[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [dailyVolume, setDailyVolume] = useState(390);
  const [impactMetrics, setImpactMetrics] = useState<ImpactMetrics | null>(null);
  const [resetting, setResetting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadSelectedCase = useCallback(async (id: number) => {
    setLoadingCase(true);
    try {
      const detail = await api.getCase(id);
      setSelectedCase(detail);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not load case details.");
    } finally {
      setLoadingCase(false);
    }
  }, [showToast]);

  const refreshAll = useCallback(
    async (overrideVolume?: number) => {
      const targetVolume = overrideVolume ?? dailyVolume;
      const [h, cList, tList, lList, mData] = await Promise.all([
        api.getHealth(),
        api.listCases(),
        api.listTasks(),
        api.listLogs(80),
        api.getImpactMetrics(targetVolume),
      ]);
      setHealth(h);
      setCases(cList);
      setTasks(tList);
      setLogs(lList);
      setImpactMetrics(mData);

      setSelectedCaseId((prev) => {
        if (prev && cList.some((item) => item.id === prev)) return prev;
        return cList[0]?.id ?? null;
      });
    },
    [dailyVolume]
  );

  useEffect(() => {
    refreshAll().catch((err) =>
      showToast(err instanceof Error ? err.message : "Backend API unreachable.")
    );
  }, [refreshAll, showToast]);

  useEffect(() => {
    if (selectedCaseId !== null) {
      loadSelectedCase(selectedCaseId);
    }
  }, [selectedCaseId, loadSelectedCase]);

  async function handleVolumeChange(nextVol: number) {
    setDailyVolume(nextVol);
    try {
      const nextMetrics = await api.getImpactMetrics(nextVol);
      setImpactMetrics(nextMetrics);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not recalculate impact metrics.");
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    try {
      await api.resetDemo();
      await refreshAll();
      const freshCases = await api.listCases();
      if (freshCases[0]) {
        setSelectedCaseId(freshCases[0].id);
        await loadSelectedCase(freshCases[0].id);
      }
      setActiveTab("queue");
      showToast("Queue refreshed to active return cases.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResetting(false);
    }
  }

  function handleOpenCase(id: number) {
    setSelectedCaseId(id);
    setActiveTab("investigation");
  }

  async function handleCaseUpdated() {
    await refreshAll();
    if (selectedCaseId !== null) {
      await loadSelectedCase(selectedCaseId);
    }
  }

  const navItems: Array<{ id: TabId; label: string; icon: typeof ListChecks; badge?: number }> = [
    { id: "queue", label: "Return Queue", icon: ListChecks, badge: cases.length },
    { id: "investigation", label: "Case Review", icon: Sparkles },
    { id: "recovery", label: "Recovery Hub", icon: Workflow, badge: tasks.length },
    { id: "impact", label: "Operations Analytics", icon: BarChart3 },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0095DA] text-white shadow-sm">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
                    Company X Return Operations
                  </span>
                  <span className="hidden rounded-full border border-[#BAE6FD] bg-[#EBF7FD] px-2.5 py-0.5 text-[11px] font-semibold text-[#007AB8] md:inline-flex">
                    Evaluation Prototype | {"\u00a9"} 2026 Abdurrahman Khairi
                  </span>
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Return Investigation, Claims, and Recovery Portal
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                title={health?.model_name || "Return Policy Engine"}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  health?.ai_mode === "live"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#BAE6FD] bg-[#EBF7FD] text-[#0369A1]"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                {health?.ai_mode === "live" ? "AI Co Pilot Live" : "AI Co Pilot Active"}
              </span>

              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] transition hover:border-[#0095DA] hover:bg-[#EBF7FD] hover:text-[#007AB8] disabled:opacity-60"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
                Reset Queue
              </button>
            </div>
          </div>

          <nav aria-label="Workbench navigation" className="-mb-px flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
                    active
                      ? "border-[#0095DA] text-[#007AB8]"
                      : "border-transparent text-[#475569] hover:border-[#BAE6FD] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {typeof item.badge === "number" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        active
                          ? "bg-[#EBF7FD] text-[#007AB8]"
                          : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {toast && (
        <div className="mx-auto mt-4 w-full max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#BAE6FD] bg-[#EBF7FD] px-4 py-3 text-sm font-medium text-[#0369A1] shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#007AB8]" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
              className="rounded p-1 hover:bg-[#D5EFFB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {activeTab === "queue" && (
          <ReturnQueueView
            cases={cases}
            onSelectCase={handleOpenCase}
            onCaseCreated={async (created) => {
              await refreshAll();
              setSelectedCaseId(created.id);
              setSelectedCase(created);
              setActiveTab("investigation");
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === "investigation" && (
          <InvestigationWorkbenchView
            cases={cases}
            selectedCase={selectedCase}
            loadingCase={loadingCase}
            onSelectCaseId={(id) => setSelectedCaseId(id)}
            onCaseUpdated={handleCaseUpdated}
            onJumpToRecovery={() => setActiveTab("recovery")}
            onNotify={showToast}
          />
        )}

        {activeTab === "recovery" && (
          <PostResolutionHubView
            tasks={tasks}
            logs={logs}
            onRefreshAll={handleCaseUpdated}
            onNotify={showToast}
          />
        )}

        {activeTab === "impact" && (
          <CapacityImpactView
            metrics={impactMetrics}
            dailyVolume={dailyVolume}
            onVolumeChange={handleVolumeChange}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3.5 text-center text-xs text-[#64748B] sm:flex-row sm:px-6 sm:text-left">
          <span className="font-medium text-[#475569]">{WATERMARK_TEXT}</span>
          <span>Company X Return Management Portal | Internal Operations</span>
        </div>
      </footer>
    </div>
  );
}
