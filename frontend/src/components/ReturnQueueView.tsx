"use client";

import { useState, FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import {
  api,
  formatIdr,
  ReturnCaseDetail,
  ReturnCaseSummary,
} from "@/lib/api";

interface Props {
  cases: ReturnCaseSummary[];
  onSelectCase: (caseId: number) => void;
  onCaseCreated: (created: ReturnCaseDetail) => void;
  onNotify: (message: string) => void;
}

const TIER_OPTIONS = [
  { value: "ALL", label: "All Tiers" },
  { value: "Tier 1 Auto Approve", label: "Tier 1 Auto Approve" },
  { value: "Tier 2 AI Assisted Fast Track", label: "Tier 2 Fast Track" },
  { value: "Tier 3 Complex Investigation", label: "Tier 3 Complex" },
];

export function statusBadgeClass(status: string): string {
  switch (status) {
    case "OPEN":
      return "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
    case "ANALYZED":
      return "bg-[#EBF7FD] text-[#0369A1] border-[#BAE6FD]";
    case "IN_RECOVERY":
      return "bg-[#EBF7FD] text-[#007AB8] border-[#7DD3FC]";
    case "CLOSED":
      return "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]";
    default:
      return "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]";
  }
}

export function formatStatusLabel(status: string): string {
  const map: Record<string, string> = {
    OPEN: "Awaiting Triage",
    ANALYZED: "AI Assessed",
    APPROVED: "Decision Approved",
    IN_RECOVERY: "In Recovery",
    CLOSED: "Closed",
  };
  return map[status] || status;
}

export default function ReturnQueueView({
  cases,
  onSelectCase,
  onCaseCreated,
  onNotify,
}: Props) {
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [productName, setProductName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [orderValue, setOrderValue] = useState("850000");
  const [sellerType, setSellerType] = useState("marketplace");
  const [sellerName, setSellerName] = useState("Partner Tech Store");
  const [insuranceActive, setInsuranceActive] = useState(true);
  const [packedWeight, setPackedWeight] = useState("600");
  const [courierWeight, setCourierWeight] = useState("600");
  const [expiryMonths, setExpiryMonths] = useState("");
  const [complaintText, setComplaintText] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);

  const filteredCases = cases.filter((c) => {
    if (tierFilter !== "ALL" && c.triage_tier !== tierFilter) return false;
    if (channelFilter !== "ALL" && c.seller_type !== channelFilter) return false;
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const match =
        c.case_code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.customer_name.toLowerCase().includes(q) ||
        c.product_name.toLowerCase().includes(q) ||
        c.order_id.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const openCount = cases.filter((c) => c.status === "OPEN").length;
  const urgentCount = cases.filter((c) => c.sla_remaining_hours < 24 && c.status !== "CLOSED").length;
  const analyzedCount = cases.filter((c) => c.has_assessment).length;
  const dispatchedCount = cases.filter((c) => c.task_count > 0).length;

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("customer_name", customerName);
      fd.append("product_name", productName);
      fd.append("sku", sku);
      fd.append("category", category);
      fd.append("order_value_idr", orderValue);
      fd.append("seller_type", sellerType);
      fd.append("seller_name", sellerName);
      fd.append("insurance_active", String(insuranceActive));
      fd.append("packed_weight_grams", packedWeight);
      fd.append("courier_weight_grams", courierWeight);
      if (expiryMonths.trim()) {
        fd.append("expiry_months_remaining", expiryMonths.trim());
      }
      fd.append("complaint_text", complaintText);
      if (evidenceFile) {
        fd.append("evidence_file", evidenceFile);
      }

      const created = await api.createCase(fd);
      setModalOpen(false);
      setTitle("");
      setCustomerName("");
      setProductName("");
      setSku("");
      setComplaintText("");
      setEvidenceFile(null);
      onCaseCreated(created);
      onNotify(`Created ${created.case_code} and opened Case Review.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not create return case.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Return Operations Queue
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Prioritized by remaining 72 hour SLA window. Select any ticket to review evidence, finalize decisions, and dispatch recovery tasks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#007AB8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006499] focus:outline-none focus:ring-2 focus:ring-[#0095DA] focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          New Return Case
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Awaiting Triage</span>
            <Clock className="h-4 w-4 text-[#0095DA]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">{openCount}</p>
          <p className="mt-0.5 text-xs text-[#64748B]">Tickets in active queue</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Urgent SLA (Under 24h)</span>
            <AlertTriangle className="h-4 w-4 text-[#B45309]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#B45309] tabular-nums">{urgentCount}</p>
          <p className="mt-0.5 text-xs text-[#64748B]">Flagged before 72h breach</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>AI Assessed</span>
            <Sparkles className="h-4 w-4 text-[#0095DA]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#007AB8] tabular-nums">{analyzedCount}</p>
          <p className="mt-0.5 text-xs text-[#64748B]">Brief and verdicts ready</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
            <span>Dispatched to Recovery</span>
            <ShieldCheck className="h-4 w-4 text-[#047857]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#047857] tabular-nums">{dispatchedCount}</p>
          <p className="mt-0.5 text-xs text-[#64748B]">Active warehouse and claim tasks</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case code, product, order ID, or customer"
              className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by triage tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
            >
              {TIER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by seller channel"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
            >
              <option value="ALL">All Channels</option>
              <option value="marketplace">Marketplace Sellers</option>
              <option value="retail">Retail Direct</option>
            </select>

            <select
              aria-label="Filter by ticket status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Awaiting Triage</option>
              <option value="ANALYZED">AI Assessed</option>
              <option value="IN_RECOVERY">In Recovery</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                <th className="px-4 py-3">Case and Order</th>
                <th className="px-4 py-3">Product and Channel</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">SLA Countdown</th>
                <th className="px-4 py-3">Triage Tier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredCases.map((c) => {
                const isUrgent = c.sla_remaining_hours < 24 && c.status !== "CLOSED";
                const isBreached = c.sla_remaining_hours <= 0 && c.status !== "CLOSED";
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCase(c.id)}
                    className="cursor-pointer transition hover:bg-[#EBF7FD]/60"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex rounded-md border border-[#BAE6FD] bg-[#EBF7FD] px-2 py-0.5 text-xs font-bold text-[#007AB8]">
                          {c.case_code}
                        </span>
                        <span className="text-xs text-[#64748B] tabular-nums">{c.order_id}</span>
                      </div>
                      <p className="mt-1 font-semibold text-[#0F172A]">{c.title}</p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {c.customer_name} | {c.event_count} chronological logs
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#0F172A]">{c.product_name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475569]">
                          <Store className="h-3 w-3 text-[#0095DA]" />
                          {c.seller_type === "marketplace" ? "Marketplace" : "Retail Direct"}
                        </span>
                        {c.insurance_active && (
                          <span className="inline-flex rounded border border-[#BAE6FD] bg-[#EBF7FD] px-2 py-0.5 text-xs font-medium text-[#0369A1]">
                            Insured
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatIdr(c.order_value_idr)}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                          c.status === "CLOSED"
                            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                            : isBreached
                            ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                            : isUrgent
                            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                            : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {c.status === "CLOSED"
                          ? "Resolved"
                          : isBreached
                          ? `Breached (${Math.abs(c.sla_remaining_hours)}h)`
                          : `${c.sla_remaining_hours}h left`}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {c.triage_tier ? (
                        <span className="inline-flex rounded-md border border-[#BAE6FD] bg-[#EBF7FD] px-2 py-0.5 text-xs font-semibold text-[#0369A1]">
                          {c.triage_tier}
                        </span>
                      ) : (
                        <span className="text-xs text-[#64748B]">Pending AI Triage</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                          c.status
                        )}`}
                      >
                        {formatStatusLabel(c.status)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCase(c.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BAE6FD] bg-[#EBF7FD] px-3 py-1.5 text-xs font-semibold text-[#007AB8] transition hover:bg-[#007AB8] hover:text-white"
                      >
                        Inspect
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredCases.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    No return cases match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-case-heading"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 id="create-case-heading" className="text-lg font-bold text-[#0F172A]">
                  Create Return Case
                </h2>
                <p className="text-xs text-[#64748B]">
                  Log a new customer return request into the active triage queue.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#334155]">
                    Case Title
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Cracked wireless speaker delivered during campaign"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">
                    Customer Name
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Andi Kusuma"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">
                    Product Name
                  </label>
                  <input
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="SoundWave Mini Speaker"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">SKU</label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="ELC-SPK-22"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Sports Footwear">Sports Footwear</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="Health Supplements">Health Supplements</option>
                    <option value="Home Appliances">Home Appliances</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">
                    Order Value (IDR)
                  </label>
                  <input
                    required
                    type="number"
                    min={1000}
                    value={orderValue}
                    onChange={(e) => setOrderValue(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">Channel</label>
                  <select
                    value={sellerType}
                    onChange={(e) => setSellerType(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  >
                    <option value="marketplace">Marketplace Seller</option>
                    <option value="retail">Retail Direct</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">
                    Seller or Warehouse Name
                  </label>
                  <input
                    required
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">
                    Expected vs Courier Weight (grams)
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={10}
                      value={packedWeight}
                      onChange={(e) => setPackedWeight(e.target.value)}
                      placeholder="Expected"
                      className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0095DA] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={10}
                      value={courierWeight}
                      onChange={(e) => setCourierWeight(e.target.value)}
                      placeholder="Courier"
                      className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0095DA] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155]">
                    Expiry Months Remaining (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={expiryMonths}
                    onChange={(e) => setExpiryMonths(e.target.value)}
                    placeholder="Leave blank if not consumable"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="insurance-toggle"
                    type="checkbox"
                    checked={insuranceActive}
                    onChange={(e) => setInsuranceActive(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#0095DA] focus:ring-[#0095DA]"
                  />
                  <label htmlFor="insurance-toggle" className="text-xs font-semibold text-[#334155]">
                    Transit Insurance Active
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#334155]">
                    Customer Complaint Details
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={complaintText}
                    onChange={(e) => setComplaintText(e.target.value)}
                    placeholder="Describe what happened when the customer opened the parcel"
                    className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#334155]">
                    Evidence Photo Upload (Optional PNG or JPG)
                  </label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#EBF7FD] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#007AB8] hover:file:bg-[#D5EFFB]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#007AB8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006499] disabled:opacity-60"
                >
                  {submitting ? "Creating..." : "Create Return Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
