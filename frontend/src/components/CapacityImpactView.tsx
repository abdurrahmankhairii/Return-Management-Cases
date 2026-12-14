"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronDown, ChevronUp, Info, TrendingDown } from "lucide-react";
import { ImpactMetrics } from "@/lib/api";

interface Props {
  metrics: ImpactMetrics | null;
  dailyVolume: number;
  onVolumeChange: (nextVolume: number) => void;
}

export default function CapacityImpactView({
  metrics,
  dailyVolume,
  onVolumeChange,
}: Props) {
  const [assumptionsOpen, setAssumptionsOpen] = useState(true);

  if (!metrics) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">
        Loading capacity and KPI model...
      </div>
    );
  }

  const projectedRow = metrics.capacity_comparison[1];
  const surplusHours = Math.round(
    (metrics.team_daily_capacity_hours - projectedRow.to_be_hours) * 10
  ) / 10;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Operations Analytics and Capacity Forecast
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Monitor team capacity, active handling time, and SLA targets across projected daily return volumes.
          </p>
        </div>

        <div className="rounded-xl border border-[#BAE6FD] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:min-w-[360px]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#334155]">
            <span>Simulated Daily Return Volume</span>
            <span className="rounded bg-[#EBF7FD] px-2 py-0.5 font-bold text-[#007AB8] tabular-nums">
              {dailyVolume} cases/day
            </span>
          </div>
          <input
            aria-label="Simulated daily return volume"
            type="range"
            min={300}
            max={500}
            step={10}
            value={dailyVolume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="mt-2.5 w-full accent-[#0095DA]"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onVolumeChange(300)}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                dailyVolume === 300
                  ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
              }`}
            >
              300 Today
            </button>
            <button
              type="button"
              onClick={() => onVolumeChange(390)}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                dailyVolume === 390
                  ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
              }`}
            >
              390 Forecast (+30%)
            </button>
            <button
              type="button"
              onClick={() => onVolumeChange(480)}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                dailyVolume === 480
                  ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
              }`}
            >
              480 Peak Promo
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">As Is Hours Needed</p>
          <p className="mt-1.5 text-2xl font-bold text-[#B91C1C] tabular-nums">
            {projectedRow.as_is_hours}h / day
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Exceeds 117h team ceiling at {dailyVolume}/day
          </p>
        </div>

        <div className="rounded-xl border border-[#BAE6FD] bg-[#EBF7FD]/60 p-4">
          <p className="text-xs font-medium text-[#0369A1]">To Be Hours Needed</p>
          <p className="mt-1.5 text-2xl font-bold text-[#007AB8] tabular-nums">
            {projectedRow.to_be_hours}h / day
          </p>
          <p className="mt-0.5 text-xs text-[#0369A1]">
            {surplusHours >= 0
              ? `${surplusHours}h daily capacity buffer retained`
              : `${Math.abs(surplusHours)}h above existing team`}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">Queue Reviewed</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] tabular-nums">
            {metrics.live_workbench_counts.analyzed_cases} / {metrics.live_workbench_counts.total_cases}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">Active tickets assessed</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-[#64748B]">Automated Events Logged</p>
          <p className="mt-1.5 text-2xl font-bold text-[#047857] tabular-nums">
            {metrics.live_workbench_counts.automated_events_logged}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {metrics.live_workbench_counts.active_post_resolution_tasks} tracked recovery tasks
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <h2 className="text-sm font-bold text-[#0F172A]">
            Daily Required Team Hours vs 18 Specialist Ceiling (117h/day)
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Compares unassisted workflow load against transformed AI and automation capacity.
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.capacity_comparison} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="scenario" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 12, fill: "#475569" }} unit="h" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine
                  y={metrics.team_daily_capacity_hours}
                  stroke="#B91C1C"
                  strokeDasharray="4 4"
                  label={{
                    value: "18 Staff Limit (117h)",
                    position: "insideTopRight",
                    fill: "#B91C1C",
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="as_is_hours" name="As Is Manual Hours" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="to_be_hours" name="To Be Automated Hours" fill="#0095DA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                Active Handling Time Breakdown (30 min down to 12 min)
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Average active minutes per return ticket across case review, evidence verification, and recovery follow up.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857]">
              <TrendingDown className="h-3.5 w-3.5" />
              60% Faster
            </span>
          </div>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.handling_time_breakdown}
                layout="vertical"
                margin={{ top: 12, right: 20, left: 20, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" unit="m" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis
                  dataKey="stage"
                  type="category"
                  width={155}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="as_is_min" name="As Is (Minutes)" fill="#CBD5E1" radius={[0, 6, 6, 0]} />
                <Bar dataKey="to_be_min" name="To Be (Minutes)" fill="#007AB8" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-sm font-bold text-[#0F172A]">
          Transformation Success Scorecard (Baseline vs 6 Month Target)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                <th className="px-4 py-2.5">KPI Metric</th>
                <th className="px-4 py-2.5">Current Baseline</th>
                <th className="px-4 py-2.5">6 Month Target</th>
                <th className="px-4 py-2.5">Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {metrics.kpi_scorecard.map((row) => (
                <tr key={row.metric}>
                  <td className="px-4 py-3 font-semibold text-[#0F172A]">{row.metric}</td>
                  <td className="px-4 py-3 text-[#475569] tabular-nums">{row.baseline}</td>
                  <td className="px-4 py-3 font-semibold text-[#007AB8] tabular-nums">{row.target}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475569]">
                      {row.source}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[#BAE6FD] bg-white">
        <button
          type="button"
          onClick={() => setAssumptionsOpen(!assumptionsOpen)}
          className="flex w-full items-center justify-between px-5 py-4 text-left"
        >
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#0095DA]" />
            <span className="text-sm font-bold text-[#0F172A]">
              Operational Baseline and Capacity Model Assumptions
            </span>
          </div>
          {assumptionsOpen ? (
            <ChevronUp className="h-4 w-4 text-[#64748B]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#64748B]" />
          )}
        </button>

        {assumptionsOpen && (
          <div className="grid grid-cols-1 gap-6 border-t border-[#E2E8F0] p-5 md:grid-cols-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#007AB8]">
                Current Operational Baseline
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#334155] list-disc pl-4">
                {metrics.verified_facts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#B45309]">
                Capacity Model Assumptions
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#334155] list-disc pl-4">
                {metrics.explicit_assumptions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
