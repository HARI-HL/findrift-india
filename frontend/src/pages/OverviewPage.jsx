import { useEffect, useState } from "react";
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

function StatCell({ index, label, value, sub }) {
  return (
    <div className="p-5 sm:p-6">
      <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#6E7685]">
        {index} / {label}
      </div>
      <div className="font-mono text-2xl sm:text-[26px] font-medium text-white tabular-nums mt-2 tracking-tight">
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

  const audited = headlines.filter((h) => h.gold_label);
  const jargonRows = audited.filter((h) => h.has_indian_jargon);
  const stdRows = audited.filter((h) => !h.has_indian_jargon);

  const jargonAcc = jargonRows.length
    ? (jargonRows.filter((h) => h.base_label === h.gold_label).length /
        jargonRows.length) *
      100
    : 0;
  const stdAcc = stdRows.length
    ? (stdRows.filter((h) => h.base_label === h.gold_label).length /
        stdRows.length) *
      100
    : 0;

  const disagreements = headlines
    .filter((h) => h.gold_label && h.base_label !== h.gold_label)
    .slice(0, 6);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-fade-up">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6E7685]">
              01 / Market Sentiment &amp; Domain Drift Workbench
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white mt-1.5">
              Market &amp; Sentiment Drift Overview
            </h1>
            <p className="text-[13.5px] text-[#848C9B] mt-1">
              Evaluating FinBERT sentiment against audited Indian financial news
              alongside Nifty 50 daily closes.
            </p>
          </div>
          {overview && (
            <div className="font-mono text-[11.5px] text-[#7C8494] border border-[#1E222B] bg-[#0E1015] px-3 py-1.5 rounded-md self-start sm:self-auto">
              {overview.nifty_trading_days} Trading Days · Live Neon DB
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-[#F43F5E]/25 bg-[#F43F5E]/10 px-4 py-3 text-[13px] text-[#FDA4AF]">
            {error}
          </div>
        )}

        {/* KPI Strip */}
        <div
          ref={kpiRef}
          className={`surface-card rounded-xl grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#1C2029] reveal ${
            kpiVis ? "is-visible" : ""
          }`}
        >
          <StatCell
            index="01"
            label="Audited"
            value={loading ? "—" : overview?.audited_headlines ?? 0}
            sub="Gold test headlines"
          />
          <StatCell
            index="02"
            label="Base FinBERT"
            value={
              loading || overview?.base_accuracy == null
                ? "—"
                : `${(overview.base_accuracy * 100).toFixed(1)}%`
            }
            sub="Overall accuracy"
          />
          <StatCell
            index="03"
            label="Adapted"
            value={
              loading
                ? "—"
                : overview?.adapted_accuracy != null
                ? `${(overview.adapted_accuracy * 100).toFixed(1)}%`
                : "Pending"
            }
            sub="Domain-tuned model"
          />
          <StatCell
            index="04"
            label="Jargon Slice"
            value={loading ? "—" : overview?.jargon_headlines ?? 0}
            sub="Indian market idioms"
          />
          <StatCell
            index="05"
            label="Disagreements"
            value={
              loading
                ? "—"
                : headlines.filter(
                    (h) => h.gold_label && h.base_label !== h.gold_label
                  ).length
            }
            sub="Base vs. human gold"
          />
        </div>

        {/* Chart + Drift Attribution */}
        <div
          ref={chartRef}
          className={`grid lg:grid-cols-12 gap-6 reveal ${
            chartVis ? "is-visible" : ""
          }`}
        >
          <div className="lg:col-span-8 surface-card rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
                  Nifty 50 Closing Price
                </h2>
                <p className="text-[12px] text-[#6E7685] mt-0.5">
                  Daily index closes from Neon PostgreSQL
                </p>
              </div>
              {prices.length > 0 && (
                <div className="font-mono text-[13px] text-white tabular-nums">
                  \u20B9{prices[prices.length - 1].close.toLocaleString("en-IN")}
                </div>
              )}
            </div>

            <div className="h-[280px] sm:h-[310px] w-full">
              {loading ? (
                <div className="h-full w-full rounded-lg bg-[#14171F] animate-pulse" />
              ) : (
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
                      width={54}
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
                        `\u20B9${Number(value).toLocaleString("en-IN")}`,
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
              )}
            </div>
          </div>

          <div className="lg:col-span-4 surface-card rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div>
              <h2 className="text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
                Model Drift Attribution
              </h2>
              <p className="text-[12px] text-[#6E7685] mt-0.5">
                Baseline accuracy split by jargon presence
              </p>

              <div className="space-y-5 mt-6">
                <div>
                  <div className="flex justify-between text-[12.5px] mb-1.5">
                    <span className="text-[#D1D5DB]">Indian Jargon Slice</span>
                    <span className="font-mono text-white tabular-nums">
                      {loading ? "—" : `${jargonAcc.toFixed(1)}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#191D26] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C7CDD8] rounded-full transition-all duration-700"
                      style={{ width: `${jargonAcc}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono text-[#6E7685] mt-1">
                    {jargonRows.length} audited headlines
                  </p>
                </div>

                <div>
                  <div className="flex justify-between text-[12.5px] mb-1.5">
                    <span className="text-[#D1D5DB]">Standard Financial</span>
                    <span className="font-mono text-white tabular-nums">
                      {loading ? "—" : `${stdAcc.toFixed(1)}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#191D26] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#7C8494] rounded-full transition-all duration-700"
                      style={{ width: `${stdAcc}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono text-[#6E7685] mt-1">
                    {stdRows.length} audited headlines
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#1C2029] text-[12px] text-[#7C8494] leading-relaxed">
              Jargon terms like <span className="font-mono text-[#C7CDD8]">SEBI</span>,{" "}
              <span className="font-mono text-[#C7CDD8]">FII/DII</span>, and{" "}
              <span className="font-mono text-[#C7CDD8]">promoter pledge</span>{" "}
              account for the largest domain-shift errors in baseline FinBERT.
            </div>
          </div>
        </div>

        {/* Recent Disagreements Preview */}
        <div
          ref={tableRef}
          className={`surface-card rounded-xl overflow-hidden reveal ${
            tableVis ? "is-visible" : ""
          }`}
        >
          <div className="px-5 sm:px-6 py-4 border-b border-[#1C2029] flex items-center justify-between">
            <h2 className="text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
              Recent Audit Disagreements
            </h2>
            <span className="text-[11.5px] font-mono text-[#6E7685]">
              Showing {disagreements.length} samples
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1C2029] text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#6E7685]">
                  <th className="py-3 px-5 sm:px-6">Headline</th>
                  <th className="py-3 px-4">Base</th>
                  <th className="py-3 px-4">Human Gold</th>
                  <th className="py-3 px-5 sm:px-6 text-right">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181C24] text-[13px]">
                {disagreements.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#141720]/70 transition-colors"
                  >
                    <td className="py-3.5 px-5 sm:px-6 text-[#E8EAEE] max-w-md">
                      {row.title}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12px] text-[#9CA3AF] capitalize">
                      {row.base_label}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12px] text-white capitalize">
                      {row.gold_label}
                    </td>
                    <td className="py-3.5 px-5 sm:px-6 text-right">
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                          row.has_indian_jargon
                            ? "border-[#D97706]/30 text-[#FCD34D] bg-[#D97706]/10"
                            : "border-[#252A36] text-[#9CA3AF] bg-[#161922]"
                        }`}
                      >
                        {row.has_indian_jargon ? "Jargon Miss" : "Standard Miss"}
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && disagreements.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-[13px] text-[#6E7685]"
                    >
                      No audited disagreements found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-[#1A1E27] bg-[#0F1218] overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#1A1E27] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-medium text-[#E8EAEE]">
                Market Grounding
              </h2>
              <p className="text-[12px] text-[#6E7685] mt-0.5">
                Nifty 50 ticker mentions paired with latest valid (non-zero volume) daily close
              </p>
            </div>
            <span className="font-mono text-[11px] px-2.5 py-1 rounded border border-[#252A36] text-[#9CA3AF] bg-[#161922] whitespace-nowrap">
              {grounding.length} linked
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#1A1E27] text-[11px] font-mono uppercase tracking-wider text-[#6E7685]">
                  <th className="py-3 px-5 sm:px-6">Ticker</th>
                  <th className="py-3 px-4">Headline</th>
                  <th className="py-3 px-4 text-right">Close</th>
                  <th className="py-3 px-5 sm:px-6 text-right">Daily Return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1E27]">
                {grounding.slice(0, 15).map((row) => {
                  const ret = row.daily_return_pct !== null && row.daily_return_pct !== undefined
                    ? Number(row.daily_return_pct)
                    : null;
                  const retColor =
                    ret === null
                      ? "text-[#6E7685]"
                      : ret > 0
                      ? "text-emerald-400"
                      : ret < 0
                      ? "text-rose-400"
                      : "text-[#9CA3AF]";
                  return (
                    <tr
                      key={`${row.id}-${row.ticker}`}
                      className="hover:bg-[#141720]/70 transition-colors"
                    >
                      <td className="py-3.5 px-5 sm:px-6 font-mono text-[12px] whitespace-nowrap">
                        <span className="text-[#E8EAEE]">{row.ticker}</span>
                        {row.is_primary && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded border border-[#252A36] text-[#9CA3AF] bg-[#161922]">
                            PRIMARY
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#E8EAEE] max-w-md">
                        <div>{row.title}</div>
                        <div className="text-[11px] text-[#6E7685] mt-0.5">{row.source}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[12px] text-[#E8EAEE] text-right whitespace-nowrap">
                        {row.close_price !== null && row.close_price !== undefined
                          ? `\u20B9${Number(row.close_price).toFixed(2)}`
                          : "?"}
                      </td>
                      <td className={`py-3.5 px-5 sm:px-6 font-mono text-[12px] text-right whitespace-nowrap ${retColor}`}>
                        {ret === null ? "?" : `${ret > 0 ? "+" : ""}${ret.toFixed(2)}%`}
                      </td>
                    </tr>
                  );
                })}
                {!loading && grounding.length === 0 && (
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
      </div>
    </Layout>
  );
}

