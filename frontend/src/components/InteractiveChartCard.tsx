"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  BarChart2,
  Download,
  FileSpreadsheet,
  LineChart as LineChartIcon,
  Maximize2,
  Minimize2,
  RefreshCw,
  Type,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartSeriesConfig {
  dataKey: string;
  name: string;
  color: string;
}

interface InteractiveChartCardProps {
  title: string;
  subtitle: string;
  exportBaseName: string;
  data: Array<Record<string, string | number>>;
  categoryKey: string;
  categoryLabel: string;
  series: ChartSeriesConfig[];
  unit: string;
  horizontalBar?: boolean;
  yAxisWidth?: number;
  referenceLine?: {
    value: number;
    label: string;
    color?: string;
  };
  badgeText?: string;
}

const WATERMARK =
  "\u00a9 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only";

export default function InteractiveChartCard({
  title,
  subtitle,
  exportBaseName,
  data,
  categoryKey,
  categoryLabel,
  series,
  unit,
  horizontalBar = false,
  yAxisWidth = 150,
  referenceLine,
  badgeText,
}: InteractiveChartCardProps) {
  const [chartType, setChartType] = useState<"bar" | "line">("bar");
  const [stacked, setStacked] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showDataView, setShowDataView] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const inlineChartRef = useRef<HTMLDivElement>(null);
  const modalChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fullscreen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setFullscreen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreen]);

  function handleRestore() {
    setChartType("bar");
    setStacked(false);
    setShowLabels(false);
    setShowDataView(false);
  }

  function handleDownloadCsv() {
    const headers = [categoryLabel, ...series.map((s) => s.name)];
    const rows = data.map((row) => [
      `"${String(row[categoryKey] ?? "").replaceAll('"', '""')}"`,
      ...series.map((s) => String(row[s.dataKey] ?? "")),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${exportBaseName} Data.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadPng() {
    if (showDataView) {
      handleDownloadCsv();
      return;
    }
    const host = fullscreen ? modalChartRef.current : inlineChartRef.current;
    const svgEl = host?.querySelector(
      ".recharts-wrapper > svg.recharts-surface"
    ) as SVGSVGElement | null;
    if (!svgEl) return;

    const rect = svgEl.getBoundingClientRect();
    const width = Math.max(Math.round(rect.width), 640);
    const height = Math.max(Math.round(rect.height), 300);

    const cloned = svgEl.cloneNode(true) as SVGSVGElement;
    cloned.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    cloned.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    cloned.setAttribute("width", String(width));
    cloned.setAttribute("height", String(height));
    cloned.setAttribute("viewBox", `0 0 ${width} ${height}`);

    const origNodes = svgEl.querySelectorAll("*");
    const cloneNodes = cloned.querySelectorAll("*");
    const styleProps = [
      "fill",
      "stroke",
      "stroke-width",
      "stroke-dasharray",
      "opacity",
      "fill-opacity",
      "stroke-opacity",
      "font-family",
      "font-size",
      "font-weight",
      "text-anchor",
      "dominant-baseline",
    ];

    origNodes.forEach((origNode, idx) => {
      const targetNode = cloneNodes[idx] as SVGElement | undefined;
      if (!targetNode) return;
      if (targetNode.classList?.contains("recharts-tooltip-cursor")) {
        targetNode.setAttribute("fill", "transparent");
        targetNode.setAttribute("stroke", "none");
        return;
      }
      const computed = window.getComputedStyle(origNode);
      const inlineRules: string[] = [];
      for (const prop of styleProps) {
        const val = computed.getPropertyValue(prop);
        if (val) {
          inlineRules.push(`${prop}:${val}`);
        }
      }
      if (inlineRules.length > 0) {
        const existing = targetNode.getAttribute("style") || "";
        targetNode.setAttribute("style", `${existing};${inlineRules.join(";")}`);
      }
    });

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(cloned);
    const base64Svg = window.btoa(unescape(encodeURIComponent(svgString)));
    const dataUrl = `data:image/svg+xml;base64,${base64Svg}`;

    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const padX = 28;
      const headerH = 56;
      const legendH = 34;
      const footerH = 34;
      const canvasW = width + padX * 2;
      const canvasH = headerH + height + legendH + footerH;

      const canvas = document.createElement("canvas");
      canvas.width = canvasW * scale;
      canvas.height = canvasH * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.scale(scale, scale);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvasW, canvasH);

      ctx.fillStyle = "#0F172A";
      ctx.font = "600 15px 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
      ctx.fillText(title, padX, 26);

      if (badgeText) {
        ctx.fillStyle = "#047857";
        ctx.font = "600 12px 'JetBrains Mono', ui-monospace, monospace";
        const badgeW = ctx.measureText(badgeText).width;
        ctx.fillText(badgeText, canvasW - padX - badgeW, 26);
      }

      ctx.fillStyle = "#64748B";
      ctx.font = "400 11px 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, padX, 44);

      ctx.drawImage(img, padX, headerH, width, height);

      const legendY = headerH + height + 18;
      ctx.font = "500 11px 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
      const legendGap = 24;
      const swatchSize = 10;
      const itemWidths = series.map((s) => swatchSize + 6 + ctx.measureText(s.name).width);
      const totalLegendW =
        itemWidths.reduce((acc, w) => acc + w, 0) + Math.max(0, series.length - 1) * legendGap;
      let cursorX = Math.max(padX, (canvasW - totalLegendW) / 2);

      series.forEach((s, idx) => {
        ctx.fillStyle = s.color;
        ctx.fillRect(cursorX, legendY - 9, swatchSize, swatchSize);
        ctx.fillStyle = "#334155";
        ctx.fillText(s.name, cursorX + swatchSize + 6, legendY);
        cursorX += itemWidths[idx] + legendGap;
      });

      const footerTop = canvasH - footerH;
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, footerTop + 4);
      ctx.lineTo(canvasW - padX, footerTop + 4);
      ctx.stroke();

      ctx.fillStyle = "#64748B";
      ctx.font = "400 10px 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
      ctx.fillText(WATERMARK, padX, canvasH - 11);

      const modeSuffix =
        chartType === "line" ? "Line" : stacked ? "Stacked Bar" : "Bar";
      const fileName = `${exportBaseName} ${modeSuffix} Chart.png`;

      canvas.toBlob((blob) => {
        if (!blob) return;
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      }, "image/png");
    };
    img.src = dataUrl;
  }

  function renderToolbar(inModal: boolean) {
    const btnBase =
      "inline-flex h-7 w-7 items-center justify-center rounded-sm border border-transparent text-[#64748B] transition hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#0F172A]";
    const btnActive =
      "inline-flex h-7 w-7 items-center justify-center rounded-sm border border-[#BAE6FD] bg-[#EBF7FD] text-[#007AB8]";

    return (
      <div className="flex items-center gap-0.5" role="toolbar" aria-label={`${title} chart tools`}>
        <button
          type="button"
          title={showDataView ? "Download CSV Data" : "Download Chart PNG"}
          aria-label={showDataView ? "Download CSV Data" : "Download Chart PNG"}
          onClick={handleDownloadPng}
          className={btnBase}
        >
          <Download className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Toggle Data Table View"
          aria-label="Toggle Data Table View"
          onClick={() => setShowDataView((v) => !v)}
          className={showDataView ? btnActive : btnBase}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Switch to Line Chart"
          aria-label="Switch to Line Chart"
          onClick={() => {
            setShowDataView(false);
            setChartType("line");
          }}
          className={!showDataView && chartType === "line" ? btnActive : btnBase}
        >
          <LineChartIcon className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Switch to Bar Chart"
          aria-label="Switch to Bar Chart"
          onClick={() => {
            setShowDataView(false);
            setChartType("bar");
          }}
          className={!showDataView && chartType === "bar" ? btnActive : btnBase}
        >
          <BarChart2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Restore Default View"
          aria-label="Restore Default View"
          onClick={handleRestore}
          className={btnBase}
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title={stacked ? "Switch to Grouped Bars" : "Switch to Stacked Bars"}
          aria-label="Toggle Stacked Mode"
          onClick={() => {
            setShowDataView(false);
            setChartType("bar");
            setStacked((v) => !v);
          }}
          className={!showDataView && chartType === "bar" && stacked ? btnActive : btnBase}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title={showLabels ? "Hide Value Labels" : "Show Value Labels"}
          aria-label="Toggle Value Labels"
          onClick={() => {
            setShowDataView(false);
            setShowLabels((v) => !v);
          }}
          className={!showDataView && showLabels ? btnActive : btnBase}
        >
          <Type className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title={inModal ? "Exit Full View" : "Full View"}
          aria-label={inModal ? "Exit Full View" : "Full View"}
          onClick={() => setFullscreen(!inModal)}
          className={inModal ? btnActive : btnBase}
        >
          {inModal ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    );
  }

  function renderChartBody(heightClass: string) {
    if (showDataView) {
      return (
        <div className="mt-3 space-y-2.5">
          <div className="overflow-x-auto rounded-sm border border-[#E2E8F0]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  <th className="px-3 py-2">{categoryLabel}</th>
                  {series.map((s) => (
                    <th key={s.dataKey} className="px-3 py-2 text-right">
                      {s.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-medium text-[#0F172A]">
                      {String(row[categoryKey] ?? "")}
                    </td>
                    {series.map((s) => (
                      <td
                        key={s.dataKey}
                        className="px-3 py-2 text-right font-mono text-[#334155] tabular-nums"
                      >
                        {String(row[s.dataKey] ?? "")}
                        {unit}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] hover:border-[#0095DA] hover:text-[#007AB8]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      );
    }

    if (chartType === "line") {
      return (
        <div className={`mt-3 w-full ${heightClass}`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 18, right: 24, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey={categoryKey} tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis tick={{ fontSize: 11, fill: "#475569" }} unit={unit} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {referenceLine && (
                <ReferenceLine
                  y={referenceLine.value}
                  stroke={referenceLine.color || "#DC2626"}
                  strokeDasharray="4 4"
                  label={{
                    value: referenceLine.label,
                    position: "insideTopRight",
                    fill: referenceLine.color || "#B91C1C",
                    fontSize: 10,
                  }}
                />
              )}
              {series.map((s) => (
                <Line
                  key={s.dataKey}
                  type="monotone"
                  dataKey={s.dataKey}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2.5}
                  isAnimationActive={false}
                  dot={{ r: 4, fill: s.color }}
                  activeDot={{ r: 6 }}
                  label={
                    showLabels
                      ? {
                          position: "top",
                          offset: 8,
                          formatter: (val: number) => `${val}${unit}`,
                          style: { fontSize: 10, fill: "#0F172A", fontWeight: 600 },
                        }
                      : false
                  }
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (horizontalBar) {
      return (
        <div className={`mt-3 w-full ${heightClass}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 10, right: 28, left: 16, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" unit={unit} tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis
                dataKey={categoryKey}
                type="category"
                width={yAxisWidth}
                tick={{ fontSize: 11, fill: "#334155" }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {series.map((s) => (
                <Bar
                  key={s.dataKey}
                  dataKey={s.dataKey}
                  name={s.name}
                  fill={s.color}
                  stackId={stacked ? "stack" : undefined}
                  radius={stacked ? [0, 0, 0, 0] : [0, 4, 4, 0]}
                >
                  {showLabels && (
                    <LabelList
                      dataKey={s.dataKey}
                      position={stacked ? "center" : "right"}
                      formatter={(val: number) => `${val}${unit}`}
                      style={{
                        fontSize: 10,
                        fill: stacked ? "#FFFFFF" : "#0F172A",
                        fontWeight: 600,
                      }}
                    />
                  )}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      );
    }

    return (
      <div className={`mt-3 w-full ${heightClass}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 18, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey={categoryKey} tick={{ fontSize: 11, fill: "#475569" }} />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} unit={unit} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {referenceLine && (
              <ReferenceLine
                y={referenceLine.value}
                stroke={referenceLine.color || "#DC2626"}
                strokeDasharray="4 4"
                label={{
                  value: referenceLine.label,
                  position: "insideTopRight",
                  fill: referenceLine.color || "#B91C1C",
                  fontSize: 10,
                }}
              />
            )}
            {series.map((s) => (
              <Bar
                key={s.dataKey}
                dataKey={s.dataKey}
                name={s.name}
                fill={s.color}
                stackId={stacked ? "stack" : undefined}
                radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]}
              >
                {showLabels && (
                  <LabelList
                    dataKey={s.dataKey}
                    position={stacked ? "center" : "top"}
                    formatter={(val: number) => `${val}${unit}`}
                    style={{
                      fontSize: 10,
                      fill: stacked ? "#FFFFFF" : "#0F172A",
                      fontWeight: 600,
                    }}
                  />
                )}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border border-[#E2E8F0] bg-white p-4" ref={inlineChartRef}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                {title}
              </h2>
              {badgeText && (
                <span className="font-mono text-[11px] font-semibold text-[#047857]">
                  {badgeText}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[#64748B]">{subtitle}</p>
          </div>
          {renderToolbar(false)}
        </div>

        {renderChartBody("h-64")}
      </div>

      {fullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          onClick={() => setFullscreen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} full view`}
        >
          <div
            ref={modalChartRef}
            className="flex max-h-[92vh] w-[94vw] max-w-6xl flex-col rounded-md border border-[#E2E8F0] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-[#0F172A]">{title}</h2>
                  {badgeText && (
                    <span className="font-mono text-xs font-semibold text-[#047857]">
                      {badgeText}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>
              </div>
              {renderToolbar(true)}
            </div>

            <div className="flex-1 overflow-y-auto">{renderChartBody("h-[60vh]")}</div>

            <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#64748B]">
              <span>{WATERMARK}</span>
              <span>Press Esc or minimize icon to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
