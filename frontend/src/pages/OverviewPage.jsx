import { useEffect, useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { apiFetch } from "../api";
import Layout from "../components/Layout";
import { useReveal } from "../hooks/useReveal";
import { OverviewSkeleton } from "../components/Skeleton";
import {
  decodeEntities,
  normalizeSource,
  formatPrice,
  formatPct,
} from "../utils/displayGuards";

function SentimentDot({ label }) {
  const key = String(label || "").toLowerCase();
  const dotColor =
    key === "positive"
      ? "bg-emerald-400"
      : key === "negative"
      ? "bg-rose-400"
      : "bg-slate-400";
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[12px] capitalize">
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      <span>{label || "—"}</span>
    </span>
  );
}

function StatCell({ index, label, value, sub, badge, className = "" }) {
  return (
    <div className={`p-4 sm:p-6 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#6E7685]">
          {index} / {label}
        </span>
        {badge && (
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 whitespace-nowrap">
            {badge}
          </span>
        )}
      </div>
      <div className="font-mono-num text-2xl sm:text-[26px] font-medium text-white mt-2 tracking-tight">
        {value}
      </div>
      <div className="text-[12px] text-[#6E7685] mt-1">{sub}</div>
    </div>
  );
}

export default function OverviewPage() {
  const [overview, setOverview] = useState(null);
  const [prices, setPrices] = useState([]);
  const [headlines, setHeadlines] = useState([]);
  const [grounding, setGrounding] = useState([]);
  const [groundingView, setGroundingView] = useState("latest");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [kpiRef, kpiVis] = useReveal(0.1);
  const [chartRef, chartVis] = useReveal(0.1);
  const [tableRef, tableVis] = useReveal(0.1);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [ov, nf, hl, mg] = await Promise.all([
          apiFetch("/api/overview"),
          apiFetch("/api/nifty"),
          apiFetch("/api/headlines?limit=500"),
          apiFetch("/api/market-grounding"),
        ]);
        if (!active) return;
        setOverview(ov);
        setPrices(
          (nf.prices || []).map((p) => ({
            date: p.date.slice(5),
            fullDate: p.date,
            close: Number(p.close_price),
          }))
        );
        setHeadlines(hl.headlines || []);
        setGrounding(mg.items || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const audited = useMemo(
    () => headlines.filter((h) => h.gold_label),
    [headlines]
  );
  const jargonRows = useMemo(
    () => audited.filter((h) => h.has_indian_jargon),
    [audited]
  );
  const stdRows = useMemo(
    () => audited.filter((h) => !h.has_indian_jargon),
    [audited]
  );

  const jargonAcc = jargonRows.length
    ? (jargonRows.filter((h) => h.base_label === h.gold_label).length /
        jargonRows.length) *
      100
    : null;
  const stdAcc = stdRows.length
    ? (stdRows.filter((h) => h.base_label === h.gold_label).length /
        stdRows.length) *
      100
    : null;
  const driftGap =
    stdAcc != null && jargonAcc != null ? stdAcc - jargonAcc : null;

  const disagreements = useMemo(
    () =>
      headlines
        .filter((h) => h.gold_label && h.base_label !== h.gold_label)
        .slice(0, 6),
    [headlines]
  );

  const totalDisagreements = useMemo(
    () =>
      headlines.filter((h) => h.gold_label && h.base_label !== h.gold_label)
        .length,
    [headlines]
  );

  const baseAccPct =
    overview?.base_accuracy != null ? overview.base_accuracy * 100 : null;

  const latestClose = prices.length > 0 ? prices[prices.length - 1] : null;
  const prevClose = prices.length > 1 ? prices[prices.length - 2] : null;
  const firstClose = prices.length > 0 ? prices[0] : null;

  const dailyChangePts =
    latestClose && prevClose ? latestClose.close - prevClose.close : null;
  const dailyChangePct =
    dailyChangePts != null && prevClose.close > 0
      ? (dailyChangePts / prevClose.close) * 100
      : null;

  const periodChangePct =
    latestClose && firstClose && firstClose.close > 0
      ? ((latestClose.close - firstClose.close) / firstClose.close) * 100
      : null;

  const visibleGrounding =
    groundingView === "latest" ? grounding.slice(0, 10) : grounding;

  return (
    <Layout>
      <div className="space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-fade-up">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6E7685]">
              01 / Market Sentiment &amp; Domain Drift Workbench
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              <h1 className="text-xl sm:text-3xl font-semibold tracking-[-0.025em] text-white">
                Market &amp; Sentiment Drift Overview
              </h1>
              <span
                title="This study investigates whether financial language, news relevance and labeling differences affect model performance."
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 text-[11px] font-mono text-[#94A3B8] cursor-help"
              >
                ?
              </span>
            </div>
            <p className="text-[13px] sm:text-[13.5px] text-[#848C9B] mt-1">
              Evaluating FinBERT sentiment against audited Indian financial news
              alongside Nifty 50 daily closes.
            </p>
          </div>
          {overview && (
            <div className="font-mono-num text-[11px] sm:text-[11.5px] text-[#94A3B8] border border-white/10 bg-[#111622] px-3 py-1.5 rounded-md self-start sm:self-auto">
              {overview.nifty_trading_days} Trading Days
              {latestClose?.fullDate ? ` · Latest close ${latestClose.fullDate}` : ""}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <OverviewSkeleton />
        ) : (
          <>
            {/* KPI Strip */}
            <div
              ref={kpiRef}
              className={`fd-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-white/10 reveal ${
                kpiVis ? "is-visible" : ""
              }`}
            >
              <StatCell
                index="01"
                label="Audited"
                value={overview?.audited_headlines ?? "—"}
                sub="Existing human-labeled headlines"
              />
              <StatCell
                index="02"
                label="Base FinBERT"
                value={baseAccPct != null ? `${baseAccPct.toFixed(1)}%` : "—"}
                sub="Preliminary audit accuracy"
              />
              <StatCell
                index="03"
                label="Research Status"
                value="Pending"
                sub="No validated tuned-model result"
              />
              <StatCell
                index="04"
                label="Jargon Slice"
                value={overview?.jargon_headlines ?? "—"}
                sub="Indian market idioms"
              />
              <StatCell
                index="05"
                label="Disagreements"
                value={totalDisagreements}
                sub="Base vs. human labels (loaded rows)"
                className="sm:col-span-2 lg:col-span-1"
              />
            </div>

            <p className="text-[12px] text-[#94A3B8] leading-relaxed">
              Preliminary v1 audit: 60 headlines, weak annotator agreement
              (kappa 0.39), and some irrelevant news. The existing audit is not
              a validated benchmark; the jargon comparisons below use only
              loaded rows. No improvement from fine-tuning has been established.
            </p>

            {/* Chart + Descriptive Jargon Comparison */}
            <div
              ref={chartRef}
              className={`grid lg:grid-cols-12 gap-6 reveal ${
                chartVis ? "is-visible" : ""
              }`}
            >
              <div className="lg:col-span-8 fd-card p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                  <div>
                    <h2 className="text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
                      Nifty 50 Closing Price
                    </h2>
                    <p className="text-[12px] text-[#6E7685] mt-0.5">
                      {prices.length} trading days · Daily close comparison
                    </p>
                  </div>

                  {latestClose && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-[15px] sm:text-[16px] text-white font-semibold">
                        ₹{latestClose.close.toLocaleString("en-IN")}
                      </span>

                      {dailyChangePts != null && dailyChangePct != null && (
                        <span
                          title={`Compared to previous close on ${prevClose.fullDate} (₹${prevClose.close.toLocaleString("en-IN")})`}
                          className={`font-mono-num text-[11px] px-2 py-0.5 rounded border whitespace-nowrap ${
                            dailyChangePts >= 0
                              ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                              : "border-rose-500/35 bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {dailyChangePts >= 0 ? "▲ +" : "▼ "}
                          {dailyChangePts.toFixed(2)} (
                          {dailyChangePct >= 0 ? "+" : ""}
                          {dailyChangePct.toFixed(2)}%) 1D
                        </span>
                      )}

                      {periodChangePct != null && (
                        <span className="font-mono-num text-[10.5px] px-2 py-0.5 rounded border border-white/10 bg-white/[0.03] text-[#94A3B8] whitespace-nowrap">
                          {prices.length}D: {periodChangePct >= 0 ? "+" : ""}
                          {periodChangePct.toFixed(2)}%
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="h-[240px] sm:h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={prices}>
                      <defs>
                        <linearGradient id="niftyFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#E8EAEE" stopOpacity={0.12} />
                          <stop offset="100%" stopColor="#E8EAEE" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#1A1E27" vertical={false} />
                      <XAxis
                        dataKey="date"
                        stroke="#5B6270"
                        tick={{ fontSize: 11, fill: "#6E7685" }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={28}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        stroke="#5B6270"
                        tick={{ fontSize: 11, fill: "#6E7685" }}
                        tickLine={false}
                        axisLine={false}
                        width={48}
                        tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0E1015",
                          border: "1px solid #252A36",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#E8EAEE",
                        }}
                        labelStyle={{ color: "#8E96A4", marginBottom: "4px" }}
                        formatter={(value) => [
                          `₹${Number(value).toLocaleString("en-IN")}`,
                          "Close",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="close"
                        stroke="#E8EAEE"
                        strokeWidth={1.5}
                        fill="url(#niftyFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 fd-card fd-beam-track p-4 sm:p-6 flex flex-col justify-between gap-6">
                <div>
                  <h2 className="text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
                    Preliminary Jargon Comparison
                  </h2>
                  <p className="text-[12px] text-[#6E7685] mt-0.5">
                    Base accuracy by jargon presence (loaded audited rows)
                  </p>

                  <div className="space-y-5 mt-6">
                    <div>
                      <div className="flex justify-between text-[12.5px] mb-1.5">
                        <span className="text-[#D1D5DB]">Indian Jargon Slice</span>
                        <span className="font-mono-num text-amber-400">
                          {jargonAcc != null ? `${jargonAcc.toFixed(1)}%` : "—"}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#191D26] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400/90 rounded-full transition-all duration-700"
                          style={{ width: `${jargonAcc ?? 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-mono-num text-[#6E7685] mt-1">
                        {jargonRows.length} audited headlines
                      </p>
                    </div>

                    <div>
                      <div className="flex justify-between text-[12.5px] mb-1.5">
                        <span className="text-[#D1D5DB]">Standard Financial</span>
                        <span className="font-mono-num text-white">
                          {stdAcc != null ? `${stdAcc.toFixed(1)}%` : "—"}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#191D26] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#94A3B8] rounded-full transition-all duration-700"
                          style={{ width: `${stdAcc ?? 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-mono-num text-[#6E7685] mt-1">
                        {stdRows.length} audited headlines
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 text-[12px] text-[#94A3B8] leading-relaxed">
                  {driftGap != null ? (
                    <>
                      Standard minus jargon accuracy: {" "}
                      <span className="font-mono-num text-amber-400 font-medium">
                        {driftGap.toFixed(1)} pts
                      </span>. This descriptive gap does not establish a cause.
                    </>
                  ) : (
                    "Not enough loaded audited rows to compare both groups."
                  )}
                </div>
              </div>
            </div>

            {/* Recent Disagreements Preview */}
            <div
              ref={tableRef}
              className={`fd-card overflow-hidden reveal ${
                tableVis ? "is-visible" : ""
              }`}
            >
              <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
                  Preliminary Audit Disagreements
                </h2>
                <span className="text-[11.5px] font-mono-num text-[#6E7685] whitespace-nowrap">
                  Showing {disagreements.length} samples
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#6E7685]">
                      <th className="py-3 px-4 sm:px-6">Headline</th>
                      <th className="py-3 px-4">Base</th>
                      <th className="py-3 px-4">Human Label</th>
                      <th className="py-3 px-4 sm:px-6 text-right">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-[13px]">
                    {disagreements.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3.5 px-4 sm:px-6 text-[#E8EAEE] max-w-md">
                          {decodeEntities(row.title)}
                        </td>
                        <td className="py-3.5 px-4 text-[#9CA3AF] whitespace-nowrap">
                          <SentimentDot label={row.base_label} />
                        </td>
                        <td className="py-3.5 px-4 text-white whitespace-nowrap">
                          <SentimentDot label={row.gold_label} />
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <span
                            className={`text-[11px] font-mono px-2 py-0.5 rounded border whitespace-nowrap ${
                              row.has_indian_jargon
                                ? "border-amber-500/30 text-amber-300 bg-amber-500/10"
                                : "border-white/10 text-[#9CA3AF] bg-white/[0.04]"
                            }`}
                          >
                            {row.has_indian_jargon ? "Jargon Miss" : "Standard Miss"}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {disagreements.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-[13px] text-[#6E7685]"
                        >
                          No audited disagreements in the loaded rows.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Market Grounding */}
            <div className="fd-card overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-[15px] font-medium text-[#E8EAEE]">
                    Market Grounding
                  </h2>
                  <p className="text-[12px] text-[#6E7685] mt-0.5">
                    Nifty 50 ticker mentions paired with latest valid daily close
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-md border border-white/10 bg-[#090c12] p-0.5 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setGroundingView("latest")}
                      className={`px-2.5 py-1 rounded transition-colors ${
                        groundingView === "latest"
                          ? "bg-white/10 text-white"
                          : "text-[#6E7685] hover:text-[#CBD5E1]"
                      }`}
                    >
                      Latest 10
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroundingView("all")}
                      className={`px-2.5 py-1 rounded transition-colors ${
                        groundingView === "all"
                          ? "bg-white/10 text-white"
                          : "text-[#6E7685] hover:text-[#CBD5E1]"
                      }`}
                    >
                      All ({grounding.length})
                    </button>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-wider text-[#6E7685]">
                      <th className="py-3 px-4 sm:px-6">Ticker</th>
                      <th className="py-3 px-4">Headline</th>
                      <th className="py-3 px-4 text-right">Close</th>
                      <th className="py-3 px-4 sm:px-6 text-right">Daily Return</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {visibleGrounding.map((row) => {
                      const priceStr = formatPrice(row.close_price);
                      const pctStr = formatPct(row.daily_return_pct);
                      const ret =
                        row.daily_return_pct !== null &&
                        row.daily_return_pct !== undefined
                          ? Number(row.daily_return_pct)
                          : null;
                      const retColor =
                        pctStr === null || ret === null
                          ? "text-[#6E7685]"
                          : ret > 0
                          ? "text-emerald-400"
                          : ret < 0
                          ? "text-rose-400"
                          : "text-[#9CA3AF]";
                      return (
                        <tr
                          key={`${row.id}-${row.ticker}`}
                          className="hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-3.5 px-4 sm:px-6 font-mono text-[12px] whitespace-nowrap">
                            <span className="text-[#E8EAEE]">{row.ticker}</span>
                            {row.is_primary && (
                              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded border border-white/10 text-[#9CA3AF] bg-white/[0.04]">
                                PRIMARY
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[#E8EAEE] max-w-md">
                            <div>{decodeEntities(row.title)}</div>
                            <div className="text-[11px] text-[#6E7685] mt-0.5">
                              {normalizeSource(row.source)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono-num text-[12px] text-right whitespace-nowrap">
                            {priceStr ? (
                              <span className="text-[#E8EAEE]">{priceStr}</span>
                            ) : (
                              <span className="text-[11px] px-2 py-0.5 rounded border border-white/10 text-[#6E7685] bg-white/[0.03]">
                                Unavailable
                              </span>
                            )}
                          </td>
                          <td
                            className={`py-3.5 px-4 sm:px-6 font-mono-num text-[12px] text-right whitespace-nowrap ${retColor}`}
                          >
                            {pctStr ?? "—"}
                          </td>
                        </tr>
                      );
                    })}
                    {visibleGrounding.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-[13px] text-[#6E7685]"
                        >
                          No ticker-grounded headlines found yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
