"use client";

import { useState, FormEvent } from "react";
import { Plus, Search, X } from "lucide-react";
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

export function statusDotClass(status: string): string {
  switch (status) {
    case "OPEN":
      return "bg-[#D97706]";
    case "ANALYZED":
      return "bg-[#0095DA]";
    case "IN_RECOVERY":
      return "bg-[#007AB8]";
    case "CLOSED":
      return "bg-[#10B981]";
    default:
      return "bg-[#94A3B8]";
  }
}

export function formatStatusLabel(status: string): string {
  const map: Record<string, string> = {
    OPEN: "Awaiting Triage",
    ANALYZED: "Assessed",
    APPROVED: "Approved",
    IN_RECOVERY: "In Recovery",
    CLOSED: "Closed",
  };
  return map[status] || status;
}

function formatShortTier(tier: string | null): string {
  if (!tier) return "Pending";
  if (tier.includes("Tier 1")) return "Tier 1 Auto Approve";
  if (tier.includes("Tier 2")) return "Tier 2 Fast Track";
  if (tier.includes("Tier 3")) return "Tier 3 Complex";
  return tier;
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
  const urgentCount = cases.filter(
    (c) => c.sla_remaining_hours < 24 && c.status !== "CLOSED"
  ).length;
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
      onNotify(`Created ${created.case_code}. Opened in Case Review.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not create return case.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Return Queue
          </h1>
          <p className="text-xs text-[#64748B]">
            Sorted by remaining 72h SLA window. Select a ticket to inspect evidence and dispatch recovery tasks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#007AB8] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#006499] focus:outline-none focus:ring-2 focus:ring-[#0095DA] focus:ring-offset-1"
        >
          <Plus className="h-3.5 w-3.5" />
          New Case
        </button>
      </div>

      <div className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-md border border-[#E2E8F0] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            Awaiting Triage
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-[#0F172A] tabular-nums">{openCount}</span>
            <span className="text-xs text-[#64748B]">open tickets</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            Urgent SLA (&lt; 24h)
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-[#B45309] tabular-nums">{urgentCount}</span>
            <span className="text-xs text-[#64748B]">near 72h limit</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            Assessed
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-[#007AB8] tabular-nums">{analyzedCount}</span>
            <span className="text-xs text-[#64748B]">verdicts prepared</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            Dispatched
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-[#047857] tabular-nums">{dispatchedCount}</span>
            <span className="text-xs text-[#64748B]">in recovery workflow</span>
          </div>
        </div>
      </div>

      <div className="rounded-md border border-[#E2E8F0] bg-white">
        <div className="flex flex-col gap-2.5 border-b border-[#E2E8F0] px-3.5 py-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case ID, product, order, or customer"
              className="h-8 w-full rounded-md border border-[#CBD5E1] bg-white pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by triage tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="op-select h-8 rounded-md border border-[#CBD5E1] bg-white pl-2.5 text-xs font-medium text-[#334155] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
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
              className="op-select h-8 rounded-md border border-[#CBD5E1] bg-white pl-2.5 text-xs font-medium text-[#334155] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
            >
              <option value="ALL">All Channels</option>
              <option value="marketplace">Marketplace Sellers</option>
              <option value="retail">Retail Direct</option>
            </select>

            <select
              aria-label="Filter by ticket status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="op-select h-8 rounded-md border border-[#CBD5E1] bg-white pl-2.5 text-xs font-medium text-[#334155] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Awaiting Triage</option>
              <option value="ANALYZED">Assessed</option>
              <option value="IN_RECOVERY">In Recovery</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                <th className="px-3.5 py-2.5">Case</th>
                <th className="px-3.5 py-2.5">Product & Channel</th>
                <th className="px-3.5 py-2.5">Value</th>
                <th className="px-3.5 py-2.5">SLA</th>
                <th className="px-3.5 py-2.5">Tier</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredCases.map((c) => {
                const isUrgent = c.sla_remaining_hours < 24 && c.status !== "CLOSED";
                const isBreached = c.sla_remaining_hours <= 0 && c.status !== "CLOSED";
                const slaDot =
                  c.status === "CLOSED"
                    ? "bg-[#10B981]"
                    : isBreached
                    ? "bg-[#DC2626]"
                    : isUrgent
                    ? "bg-[#D97706]"
                    : "bg-[#94A3B8]";

                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCase(c.id)}
                    className="cursor-pointer transition hover:bg-[#F8FAFC]"
                  >
                    <td className="px-3.5 py-2.5 align-top">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#0F172A]">
                          {c.case_code}
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {c.order_id}
                        </span>
                      </div>
                      <p className="mt-0.5 font-medium text-[#0F172A] leading-snug">{c.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {c.customer_name} · {c.event_count} logs
                      </p>
                    </td>

                    <td className="px-3.5 py-2.5 align-top">
                      <p className="font-medium text-[#0F172A]">{c.product_name}</p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {c.seller_type === "marketplace" ? "Marketplace" : "Retail Direct"}
                        {c.insurance_active ? " · Insured" : ""}
                      </p>
                    </td>

                    <td className="px-3.5 py-2.5 align-top font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatIdr(c.order_value_idr)}
                    </td>

                    <td className="px-3.5 py-2.5 align-top whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <span className={`h-2 w-2 rounded-full ${slaDot}`} />
                        <span
                          className={
                            isBreached
                              ? "font-semibold text-[#B91C1C]"
                              : isUrgent
                              ? "font-semibold text-[#B45309]"
                              : "text-[#334155]"
                          }
                        >
                          {c.status === "CLOSED"
                            ? "Resolved"
                            : isBreached
                            ? `Breached (${Math.abs(c.sla_remaining_hours)}h)`
                            : `${c.sla_remaining_hours}h left`}
                        </span>
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 align-top whitespace-nowrap">
                      <span
                        className={
                          c.triage_tier ? "font-medium text-[#0F172A]" : "text-[#64748B]"
                        }
                      >
                        {formatShortTier(c.triage_tier)}
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 align-top whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[#334155]">
                        <span className={`h-2 w-2 rounded-full ${statusDotClass(c.status)}`} />
                        <span>{formatStatusLabel(c.status)}</span>
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCase(c.id);
                        }}
                        className="rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] transition hover:border-[#0095DA] hover:text-[#007AB8]"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredCases.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3.5 py-6 text-left text-xs text-[#64748B]">
                    No return tickets match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-case-heading"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-md border border-[#E2E8F0] bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 id="create-case-heading" className="text-sm font-semibold text-[#0F172A]">
                  Create Return Case
                </h2>
                <p className="text-xs text-[#64748B]">
                  Log a new return request into the active queue.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="rounded-sm p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155]">Case Title</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Cracked wireless speaker delivered during campaign"
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">Customer Name</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Andi Kusuma"
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">Product Name</label>
                  <input
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="SoundWave Mini Speaker"
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">SKU</label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="ELC-SPK-22"
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 font-mono text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="op-select mt-1 h-8 w-full rounded-md border border-[#CBD5E1] bg-white pl-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Sports Footwear">Sports Footwear</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="Health Supplements">Health Supplements</option>
                    <option value="Home Appliances">Home Appliances</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">
                    Order Value (IDR)
                  </label>
                  <input
                    required
                    type="number"
                    min={1000}
                    value={orderValue}
                    onChange={(e) => setOrderValue(e.target.value)}
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] tabular-nums focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">Channel</label>
                  <select
                    value={sellerType}
                    onChange={(e) => setSellerType(e.target.value)}
                    className="op-select mt-1 h-8 w-full rounded-md border border-[#CBD5E1] bg-white pl-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  >
                    <option value="marketplace">Marketplace Seller</option>
                    <option value="retail">Retail Direct</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">
                    Seller or Warehouse
                  </label>
                  <input
                    required
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">
                    Expected vs Hub Weight (g)
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={10}
                      value={packedWeight}
                      onChange={(e) => setPackedWeight(e.target.value)}
                      placeholder="Expected"
                      className="h-8 rounded-md border border-[#CBD5E1] px-2.5 text-xs tabular-nums focus:border-[#0095DA] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={10}
                      value={courierWeight}
                      onChange={(e) => setCourierWeight(e.target.value)}
                      placeholder="Hub"
                      className="h-8 rounded-md border border-[#CBD5E1] px-2.5 text-xs tabular-nums focus:border-[#0095DA] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155]">
                    Expiry Months Left (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={expiryMonths}
                    onChange={(e) => setExpiryMonths(e.target.value)}
                    placeholder="Blank if not consumable"
                    className="mt-1 h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs tabular-nums focus:border-[#0095DA] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="insurance-toggle"
                    type="checkbox"
                    checked={insuranceActive}
                    onChange={(e) => setInsuranceActive(e.target.checked)}
                    className="h-3.5 w-3.5 rounded-sm border-[#CBD5E1] text-[#0095DA] focus:ring-[#0095DA]"
                  />
                  <label htmlFor="insurance-toggle" className="text-xs font-medium text-[#334155]">
                    Transit Insurance Active
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155]">
                    Complaint Details
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={complaintText}
                    onChange={(e) => setComplaintText(e.target.value)}
                    placeholder="Describe what happened when the customer opened the parcel"
                    className="mt-1 w-full rounded-md border border-[#CBD5E1] p-2.5 text-xs text-[#0F172A] focus:border-[#0095DA] focus:outline-none focus:ring-2 focus:ring-[#EBF7FD]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155]">
                    Evidence Photo (Optional PNG or JPG)
                  </label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-[#475569] file:mr-2.5 file:rounded-md file:border file:border-[#CBD5E1] file:bg-[#F8FAFC] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#334155] hover:file:border-[#0095DA]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[#007AB8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#006499] disabled:opacity-60"
                >
                  {submitting ? "Creating..." : "Create Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
