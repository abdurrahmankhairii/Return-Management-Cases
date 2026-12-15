"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Edit3,
  Loader2,
  Maximize2,
  PackageCheck,
  Truck,
  X,
} from "lucide-react";
import {
  api,
  formatIdr,
  formatShortTime,
  resolveAssetUrl,
  ReturnCaseDetail,
  ReturnCaseSummary,
} from "@/lib/api";
import { formatStatusLabel, statusDotClass } from "./ReturnQueueView";

interface Props {
  cases: ReturnCaseSummary[];
  selectedCase: ReturnCaseDetail | null;
  loadingCase: boolean;
  onSelectCaseId: (id: number) => void;
  onCaseUpdated: () => Promise<void>;
  onJumpToRecovery: () => void;
  onNotify: (message: string) => void;
}

const QUESTION_LABELS = [
  { key: "q1", field: "q1_evidence_valid", label: "Q1. Is customer supporting evidence valid?" },
  { key: "q2", field: "q2_absorb_company_x", label: "Q2. Should Company X absorb the loss?" },
  { key: "q3", field: "q3_claim_target", label: "Q3. Claim cost to Seller or Logistics?" },
  { key: "q4", field: "q4_insurance_covered", label: "Q4. Is the case covered by insurance?" },
  { key: "q5", field: "q5_recover_resell", label: "Q5. Recover and resell returned item?" },
] as const;

export default function InvestigationWorkbenchView({
  cases,
  selectedCase,
  loadingCase,
  onSelectCaseId,
  onCaseUpdated,
  onJumpToRecovery,
  onNotify,
}: Props) {
  const [analyzing, setAnalyzing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [editingOverrides, setEditingOverrides] = useState(false);

  const [verdicts, setVerdicts] = useState<Record<string, string>>({});
  const [customerReply, setCustomerReply] = useState("");
  const [sellerMessage, setSellerMessage] = useState("");

  useEffect(() => {
    const a = selectedCase?.latest_assessment;
    if (a) {
      setVerdicts({
        q1: a.q1_evidence_valid.verdict,
        q2: a.q2_absorb_company_x.verdict,
        q3: a.q3_claim_target.verdict,
        q4: a.q4_insurance_covered.verdict,
        q5: a.q5_recover_resell.verdict,
      });
      setCustomerReply(a.draft_customer_reply);
      setSellerMessage(a.draft_seller_message);
    } else {
      setVerdicts({});
      setCustomerReply("");
      setSellerMessage("");
    }
    setEditingOverrides(false);
  }, [selectedCase?.id, selectedCase?.latest_assessment?.id]);

  async function handleRunTriage() {
    if (!selectedCase) return;
    setAnalyzing(true);
    try {
      const result = await api.analyzeCase(selectedCase.id);
      await onCaseUpdated();
      onNotify(
        `Analysis completed for ${selectedCase.case_code}: ${result.recommended_tier} (${result.confidence_score}% confidence).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Case analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleApproveAndDispatch() {
    if (!selectedCase) return;
    setApproving(true);
    try {
      const tasks = await api.approveCase(selectedCase.id, {
        approved_by: "Senior Return Specialist",
        q1_verdict: verdicts.q1,
        q2_verdict: verdicts.q2,
        q3_verdict: verdicts.q3,
        q4_verdict: verdicts.q4,
        q5_verdict: verdicts.q5,
        customer_reply: customerReply,
        seller_message: sellerMessage,
      });
      await onCaseUpdated();
      onNotify(
        `Approved ${selectedCase.case_code} and dispatched ${tasks.length} recovery tasks.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Approval dispatch failed.");
    } finally {
      setApproving(false);
    }
  }

  if (loadingCase && !selectedCase) {
    return (
      <div className="flex items-center rounded-md border border-[#E2E8F0] bg-white px-4 py-6 text-xs text-[#475569]">
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[#0095DA]" />
        Loading case record...
      </div>
    );
  }

  if (!selectedCase) {
    return (
      <div className="rounded-md border border-[#E2E8F0] bg-white p-4 text-xs text-[#64748B]">
        Select a ticket from the Return Queue to inspect evidence and record decisions.
      </div>
    );
  }

  const assessment = selectedCase.latest_assessment;
  const wms = selectedCase.wms_packing_log || {};
  const logistics = selectedCase.logistics_log || {};
  const expectedWeight = Number(wms.expected_weight_grams || wms.packed_weight_grams || 0);
  const hubWeight = Number(logistics.hub_weight_grams || 0);
  const hasWeightGap = expectedWeight > 0 && hubWeight > 0 && expectedWeight - hubWeight >= 250;
  const isUrgent = selectedCase.sla_remaining_hours < 24 && selectedCase.status !== "CLOSED";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Ticket:
          </span>
          {cases.map((c) => {
            const active = c.id === selectedCase.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCaseId(c.id)}
                className={`rounded-sm border px-2.5 py-1 font-mono text-xs font-medium transition ${
                  active
                    ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
                }`}
              >
                {c.case_code}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${
                selectedCase.status === "CLOSED"
                  ? "bg-[#10B981]"
                  : isUrgent
                  ? "bg-[#D97706]"
                  : "bg-[#94A3B8]"
              }`}
            />
            <span className={isUrgent ? "font-semibold text-[#B45309]" : "text-[#475569]"}>
              {selectedCase.status === "CLOSED"
                ? "SLA Met"
                : `${selectedCase.sla_remaining_hours}h SLA left`}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 text-[#334155]">
            <span className={`h-2 w-2 rounded-full ${statusDotClass(selectedCase.status)}`} />
            <span className="font-medium">{formatStatusLabel(selectedCase.status)}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5 min-w-0">
          <div className="rounded-md border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-xs text-[#64748B]">
                  <span className="font-semibold text-[#0F172A]">{selectedCase.case_code}</span> ·{" "}
                  {selectedCase.order_id}
                </p>
                <h2 className="mt-0.5 text-base font-semibold text-[#0F172A] leading-snug">
                  {selectedCase.title}
                </h2>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                {formatIdr(selectedCase.order_value_idr)}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#E2E8F0] pt-3 text-xs">
              <div>
                <dt className="text-[11px] text-[#64748B]">Customer</dt>
                <dd className="font-medium text-[#0F172A]">{selectedCase.customer_name}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">Product SKU</dt>
                <dd className="font-mono font-medium text-[#0F172A]">{selectedCase.sku}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">Channel</dt>
                <dd className="font-medium text-[#0F172A]">
                  {selectedCase.seller_type === "marketplace" ? "Marketplace" : "Retail Direct"} (
                  {selectedCase.seller_name})
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">Transit Insurance</dt>
                <dd className="font-medium text-[#0F172A]">
                  {selectedCase.insurance_active ? "Active Policy" : "Not Insured"}
                </dd>
              </div>
            </dl>

            <div className="mt-3 border-t border-[#E2E8F0] pt-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                Customer Statement
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                {selectedCase.complaint_text}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Uploaded Evidence
              </h3>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#007AB8] hover:underline"
              >
                <Maximize2 className="h-3 w-3" />
                Full Size
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="mt-2.5 block w-full overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] transition hover:border-[#0095DA]"
            >
              <img
                src={resolveAssetUrl(selectedCase.evidence_image_url)}
                alt={`Evidence for ${selectedCase.case_code}`}
                className="h-48 w-full object-contain bg-[#F4F7FA]"
              />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-[#E2E8F0] bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                <PackageCheck className="h-3.5 w-3.5 text-[#0095DA]" />
                WMS Packing Log
              </div>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Scanned SKU</dt>
                  <dd className="font-mono font-medium text-[#0F172A]">
                    {String(wms.scanned_sku || "N/A")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Packer ID</dt>
                  <dd className="font-mono font-medium text-[#0F172A]">
                    {String(wms.packer_id || "N/A")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Expected Weight</dt>
                  <dd className="font-medium text-[#0F172A] tabular-nums">{expectedWeight} g</dd>
                </div>
                {wms.expiry_months_remaining !== undefined && (
                  <div className="flex justify-between gap-2">
                    <dt className="font-medium text-[#B91C1C]">Shelf Life Left</dt>
                    <dd className="font-semibold text-[#B91C1C] tabular-nums">
                      {String(wms.expiry_months_remaining)} months
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div
              className={`rounded-md border p-3.5 ${
                hasWeightGap
                  ? "border-[#F59E0B] bg-[#FFFBEB]"
                  : "border-[#E2E8F0] bg-white"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                <Truck className="h-3.5 w-3.5 text-[#0095DA]" />
                Logistics Courier Log
              </div>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Courier</dt>
                  <dd className="font-medium text-[#0F172A]">
                    {String(logistics.courier_name || "N/A")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">AWB</dt>
                  <dd className="font-mono font-medium text-[#0F172A]">
                    {String(logistics.airway_bill || "N/A")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B]">Hub Weighed</dt>
                  <dd
                    className={`font-semibold tabular-nums ${
                      hasWeightGap ? "text-[#B45309]" : "text-[#0F172A]"
                    }`}
                  >
                    {hubWeight} g {hasWeightGap ? "(Short)" : ""}
                  </dd>
                </div>
                <p className="pt-1 text-[11px] text-[#475569] leading-snug">
                  {String(logistics.transit_notes || "")}
                </p>
              </dl>
            </div>
          </div>

          <div className="rounded-md border border-[#E2E8F0] bg-white">
            <button
              type="button"
              onClick={() => setHistoryOpen(!historyOpen)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left"
            >
              <div>
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Activity Timeline ({selectedCase.events.length} Records)
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Synced from RMS, Email, Seller Portal, and Warehouse.
                </p>
              </div>
              {historyOpen ? (
                <ChevronUp className="h-4 w-4 text-[#64748B]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#64748B]" />
              )}
            </button>

            {historyOpen && (
              <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] px-4 py-1.5">
                {selectedCase.events.map((ev) => (
                  <div key={ev.id} className="py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#475569]">
                        {ev.channel} · <strong className="text-[#0F172A]">{ev.actor_role}</strong>
                      </span>
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        {formatShortTime(ev.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#334155] leading-snug">{ev.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 xl:col-span-7 min-w-0">
          <div className="rounded-md border border-[#E2E8F0] bg-white p-4">
            <div className="flex flex-col gap-2.5 border-b border-[#E2E8F0] pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-[#0095DA]" />
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    Case Analysis & Decision
                  </h2>
                  <span className="text-[11px] text-[#64748B]">· Policy v2.4</span>
                </div>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Consolidates ticket logs, verifies cross system records, and prepares all five return verdicts.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunTriage}
                disabled={analyzing}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#007AB8] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#006499] disabled:opacity-60"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <span>{assessment ? "Reanalyze" : "Analyze Case"}</span>
                )}
              </button>
            </div>

            {!assessment && (
              <div className="pt-4 text-left">
                <p className="text-xs font-medium text-[#0F172A]">
                  No analysis recorded for <span className="font-mono">{selectedCase.case_code}</span>.
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Select Analyze Case to condense {selectedCase.events.length} activity logs, check WMS and courier discrepancies, and populate the five decision fields.
                </p>
              </div>
            )}

            {assessment && (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-[#007AB8]">
                      {assessment.recommended_tier}
                    </span>
                    <span className="text-[#CBD5E1]">|</span>
                    <span className="text-[#475569] tabular-nums">
                      Confidence: <strong className="text-[#0F172A]">{assessment.confidence_score}%</strong>
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {assessment.execution_mode === "live" ? assessment.model_name : "Policy v2.4"}
                  </span>
                </div>

                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Case Brief
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#0F172A]">
                    {assessment.executive_summary}
                  </p>
                </div>

                {assessment.detected_conflicts.length > 0 && (
                  <div className="rounded-sm border-l-2 border-[#D97706] bg-[#FFFBEB] px-3 py-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Cross System Discrepancies
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#78350F] list-disc pl-4">
                      {assessment.detected_conflicts.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Return Decision Checklist
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingOverrides(!editingOverrides)}
                      className="inline-flex items-center gap-1 rounded-sm border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#334155] hover:border-[#0095DA] hover:text-[#007AB8]"
                    >
                      <Edit3 className="h-3 w-3" />
                      {editingOverrides ? "Done Editing" : "Edit Overrides"}
                    </button>
                  </div>

                  <div className="mt-2 divide-y divide-[#E2E8F0] rounded-md border border-[#E2E8F0]">
                    {QUESTION_LABELS.map((item) => {
                      const qData = assessment[item.field];
                      const currentVerdict = verdicts[item.key] ?? qData.verdict;
                      const isOverridden = currentVerdict !== qData.verdict;

                      return (
                        <div
                          key={item.key}
                          className={`px-3 py-2.5 ${
                            isOverridden ? "bg-[#EBF7FD]/40" : "bg-white"
                          }`}
                        >
                          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-xs font-medium text-[#475569]">
                              {item.label}
                            </span>
                            {editingOverrides ? (
                              <input
                                type="text"
                                value={currentVerdict}
                                onChange={(e) =>
                                  setVerdicts((prev) => ({ ...prev, [item.key]: e.target.value }))
                                }
                                className="h-7 rounded-sm border border-[#0095DA] bg-white px-2 text-xs font-semibold text-[#0F172A] focus:outline-none sm:w-64"
                              />
                            ) : (
                              <span className="text-xs font-semibold text-[#007AB8]">
                                {currentVerdict}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[#64748B]">
                            {qData.rationale}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Customer Update Draft
                    </label>
                    <textarea
                      rows={3}
                      value={customerReply}
                      onChange={(e) => setCustomerReply(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white p-2.5 text-xs leading-relaxed text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Seller or Partner Notice
                    </label>
                    <textarea
                      rows={3}
                      value={sellerMessage}
                      onChange={(e) => setSellerMessage(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white p-2.5 text-xs leading-relaxed text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 border-t border-[#E2E8F0] pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-[#64748B]">
                    {assessment.approved_at ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#047857]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approved by {assessment.approved_by} ({selectedCase.tasks.length} tasks dispatched)
                      </span>
                    ) : (
                      <span>
                        Confirm all five verdicts before dispatching warehouse, claim, and customer updates.
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedCase.tasks.length > 0 && (
                      <button
                        type="button"
                        onClick={onJumpToRecovery}
                        className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:border-[#0095DA] hover:text-[#007AB8]"
                      >
                        Open Recovery Hub
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleApproveAndDispatch}
                      disabled={approving}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#007AB8] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#006499] disabled:opacity-60"
                    >
                      {approving ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Dispatching...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve & Dispatch
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-4xl overflow-hidden rounded-md border border-[#E2E8F0] bg-white p-2.5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close evidence preview"
              onClick={() => setLightboxOpen(false)}
              className="absolute right-3 top-3 rounded-sm border border-[#E2E8F0] bg-white p-1 text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={resolveAssetUrl(selectedCase.evidence_image_url)}
              alt={`Full size evidence for ${selectedCase.case_code}`}
              className="max-h-[82vh] w-auto rounded-sm object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
