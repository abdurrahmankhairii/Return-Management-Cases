"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { ImpactMetrics } from "@/lib/api";
import InteractiveChartCard from "./InteractiveChartCard";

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
      <div className="rounded-md border border-[#E2E8F0] bg-white px-4 py-6 text-xs text-[#64748B]">
        Loading capacity and KPI model...
      </div>
    );
  }

  const projectedRow = metrics.capacity_comparison[1];
  const surplusHours =
    Math.round((metrics.team_daily_capacity_hours - projectedRow.to_be_hours) * 10) / 10;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Operations Analytics & Capacity Forecast
          </h1>
          <p className="text-xs text-[#64748B]">
            Team capacity, active handling time, and SLA targets across projected daily return volumes.
          </p>
        </div>

        <div className="rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2.5 lg:min-w-[340px]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#475569]">Daily Return Volume</span>
            <span className="font-mono font-semibold text-[#007AB8] tabular-nums">
              {dailyVolume} / day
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
            className="mt-1.5 w-full accent-[#0095DA]"
          />
          <div className="mt-1.5 flex items-center justify-between gap-1.5">
            {[
              { vol: 300, label: "300 Today" },
              { vol: 390, label: "390 Forecast (+30%)" },
              { vol: 480, label: "480 Peak" },
            ].map((preset) => (
              <button
                key={preset.vol}
                type="button"
                onClick={() => onVolumeChange(preset.vol)}
                className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium transition ${
                  dailyVolume === preset.vol
                    ? "border-[#0095DA] bg-[#EBF7FD] text-[#007AB8]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-md border border-[#E2E8F0] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            As Is Hours Needed
          </p>
          <p className="mt-1 text-xl font-semibold text-[#B91C1C] tabular-nums">
            {projectedRow.as_is_hours}h / day
          </p>
          <p className="text-[11px] text-[#64748B]">Exceeds 117h ceiling at {dailyVolume}/day</p>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            To Be Hours Needed
          </p>
          <p className="mt-1 text-xl font-semibold text-[#007AB8] tabular-nums">
            {projectedRow.to_be_hours}h / day
          </p>
          <p className="text-[11px] text-[#475569]">
            {surplusHours >= 0
              ? `${surplusHours}h daily buffer retained`
              : `${Math.abs(surplusHours)}h above existing team`}
          </p>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            Queue Reviewed
          </p>
          <p className="mt-1 text-xl font-semibold text-[#0F172A] tabular-nums">
            {metrics.live_workbench_counts.analyzed_cases} / {metrics.live_workbench_counts.total_cases}
          </p>
          <p className="text-[11px] text-[#64748B]">Active tickets assessed</p>
        </div>

        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
            Workflow Events
          </p>
          <p className="mt-1 text-xl font-semibold text-[#047857] tabular-nums">
            {metrics.live_workbench_counts.automated_events_logged}
          </p>
          <p className="text-[11px] text-[#64748B]">
            {metrics.live_workbench_counts.active_post_resolution_tasks} active recovery tasks
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <InteractiveChartCard
          title="Daily Team Hours vs 18 Specialist Ceiling (117h/day)"
          subtitle="Manual workflow load compared against transformed capacity."
          exportBaseName="Company X Daily Team Hours"
          data={metrics.capacity_comparison}
          categoryKey="scenario"
          categoryLabel="Scenario"
          unit="h"
          series={[
            { dataKey: "as_is_hours", name: "As Is Manual Hours", color: "#94A3B8" },
            { dataKey: "to_be_hours", name: "To Be Automated Hours", color: "#0095DA" },
          ]}
          referenceLine={{
            value: metrics.team_daily_capacity_hours,
            label: "18 Staff Limit (117h)",
            color: "#DC2626",
          }}
        />

        <InteractiveChartCard
          title="Active Handling Time Breakdown (30m to 12m)"
          subtitle="Minutes spent per return ticket across review, verification, and follow up."
          exportBaseName="Company X Active Handling Time"
          data={metrics.handling_time_breakdown}
          categoryKey="stage"
          categoryLabel="Process Stage"
          unit="m"
          horizontalBar
          yAxisWidth={150}
          badgeText="60% faster"
          series={[
            { dataKey: "as_is_min", name: "As Is (Minutes)", color: "#CBD5E1" },
            { dataKey: "to_be_min", name: "To Be (Minutes)", color: "#007AB8" },
          ]}
        />
      </div>

      <div className="rounded-md border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-4 py-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
            KPI Scorecard (Baseline vs 6 Month Target)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                <th className="px-4 py-2">Metric</th>
                <th className="px-4 py-2">Baseline</th>
                <th className="px-4 py-2">6 Month Target</th>
                <th className="px-4 py-2">Basis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {metrics.kpi_scorecard.map((row) => (
                <tr key={row.metric}>
                  <td className="px-4 py-2.5 font-medium text-[#0F172A]">{row.metric}</td>
                  <td className="px-4 py-2.5 text-[#475569] tabular-nums">{row.baseline}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#007AB8] tabular-nums">
                    {row.target}
                  </td>
                  <td className="px-4 py-2.5 text-[#64748B]">{row.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-md border border-[#E2E8F0] bg-white">
        <button
          type="button"
          onClick={() => setAssumptionsOpen(!assumptionsOpen)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-[#0095DA]" />
            <span className="text-xs font-semibold text-[#0F172A]">
              Operational Baseline & Capacity Model Assumptions
            </span>
          </div>
          {assumptionsOpen ? (
            <ChevronUp className="h-4 w-4 text-[#64748B]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#64748B]" />
          )}
        </button>

        {assumptionsOpen && (
          <div className="grid grid-cols-1 gap-5 border-t border-[#E2E8F0] p-4 md:grid-cols-2">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#007AB8]">
                Current Operational Baseline
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#334155] list-disc pl-4">
                {metrics.verified_facts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
                Capacity Model Assumptions
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#334155] list-disc pl-4">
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
