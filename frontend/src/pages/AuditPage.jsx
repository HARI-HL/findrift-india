import { useEffect, useState, useMemo } from "react";
import { Search } from "lucide-react";
import { apiFetch } from "../api";
import Layout from "../components/Layout";
import { TableSkeleton } from "../components/Skeleton";
import { decodeEntities, normalizeSource } from "../utils/displayGuards";

function ConfBar({ value, tone = "neutral" }) {
  const pct = value != null ? Math.round(Number(value) * 100) : 0;
  const color =
    tone === "positive"
      ? "bg-emerald-400/80"
      : tone === "negative"
      ? "bg-rose-400/80"
      : "bg-slate-400/70";
  return (
    <div className="flex items-center gap-2">
      <div className="w-12 h-[3px] bg-white/10 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono-num text-[11px] text-[#848C9B]">
        {value != null ? `${pct}%` : "—"}
      </span>
    </div>
  );
}

function StatusBadge({ row }) {
  const match = row.gold_label && row.base_label === row.gold_label;
  const miss = row.gold_label && row.base_label !== row.gold_label;
  if (match) {
    return (
      <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-emerald-500/25 text-emerald-300 bg-emerald-500/10">
        Match
      </span>
    );
  }
  if (miss) {
    return (
      <span
        className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
          row.has_indian_jargon
            ? "border-amber-500/30 text-amber-300 bg-amber-500/10"
            : "border-rose-500/25 text-rose-300 bg-rose-500/10"
        }`}
      >
        {row.has_indian_jargon ? "Jargon Miss" : "Miss"}
      </span>
    );
  }
  return (
    <span className="text-[11px] font-mono text-[#4B5260]">Pending</span>
  );
}

export default function AuditPage() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("all");
  const [auditedOnly, setAuditedOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: "200" });
        if (filter === "jargon") params.set("jargon", "true");
        if (filter === "disagreements") params.set("disagreements", "true");
        const data = await apiFetch(`/api/headlines?${params.toString()}`);
        if (active) setRows(data.headlines || []);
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
  }, [filter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (auditedOnly && !r.gold_label) return false;
      if (!q) return true;
      return decodeEntities(r.title).toLowerCase().includes(q);
    });
  }, [rows, query, auditedOnly]);

  const auditedCount = useMemo(
    () => rows.filter((r) => Boolean(r.gold_label)).length,
    [rows]
  );

  const tabClass = (key) =>
    `flex-1 sm:flex-none text-center text-[12px] sm:text-[12.5px] px-3 py-1.5 rounded-md transition-all cursor-pointer ${
      filter === key
        ? "bg-white/10 text-white border border-white/15"
        : "text-[#848C9B] hover:text-white border border-transparent"
    }`;

  return (
    <Layout>
      <div className="space-y-6 animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6E7685]">
              02 / Drift Audit Log · Live Corpus
            </p>
            <h1 className="text-xl sm:text-3xl font-semibold tracking-[-0.025em] text-white mt-1.5">
              Audit Log
            </h1>
            <p className="text-[13px] sm:text-[13.5px] text-[#848C9B] mt-1">
              Inspect baseline FinBERT predictions against human consensus across
              Indian market headlines.
            </p>
          </div>
          {!loading && (
            <div className="font-mono-num text-[11.5px] text-[#94A3B8] border border-white/10 bg-[#111622] px-3 py-1.5 rounded-md self-start sm:self-auto whitespace-nowrap">
              {filtered.length} shown · {auditedCount} audited
            </div>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg border border-white/10 bg-[#0D0F14] w-full sm:w-fit">
              <button onClick={() => setFilter("all")} className={tabClass("all")}>
                All
              </button>
              <button
                onClick={() => setFilter("jargon")}
                className={tabClass("jargon")}
              >
                Indian Jargon
              </button>
              <button
                onClick={() => setFilter("disagreements")}
                className={tabClass("disagreements")}
              >
                Disagreements
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAuditedOnly((v) => !v)}
              className={`text-[12px] font-mono px-3 py-1.5 rounded-lg border transition-colors cursor-pointer self-start sm:self-auto ${
                auditedOnly
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : "border-white/10 bg-[#0D0F14] text-[#848C9B] hover:text-white"
              }`}
            >
              Audited Only
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-[#5B6270] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headlines..."
              className="w-full rounded-lg border border-white/10 bg-[#0D0F14] pl-9 pr-3 py-2 text-[13px] text-white placeholder-[#4B5260] focus:border-white/25 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <TableSkeleton rows={8} />
        ) : (
          <div className="fd-card overflow-hidden">
            {/* Mobile Card View (<768px) */}
            <div className="md:hidden divide-y divide-white/10">
              {filtered.map((row) => (
                <div key={row.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] text-[#6E7685]">
                      #{row.id} · {normalizeSource(row.source)}
                    </span>
                    <StatusBadge row={row} />
                  </div>
                  <p className="text-[13.5px] text-[#E8EAEE] leading-snug">
                    {decodeEntities(row.title)}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5 text-[12px]">
                    <div>
                      <span className="text-[10.5px] font-mono uppercase text-[#6E7685] block">
                        Base FinBERT
                      </span>
                      <div className="capitalize text-[#D1D5DB] mb-0.5">
                        {row.base_label || "—"}
                      </div>
                      <ConfBar value={row.base_conf} tone={row.base_label} />
                    </div>
                    <div className="text-right">
                      <span className="text-[10.5px] font-mono uppercase text-[#6E7685] block">
                        Human Gold
                      </span>
                      <span className="font-mono capitalize text-white">
                        {row.gold_label || "—"}
                      </span>
                      {row.has_indian_jargon && (
                        <span className="block mt-1 text-[10px] font-mono text-amber-300">
                          Indian Jargon
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="py-10 text-center text-[13px] text-[#6E7685]">
                  No headlines match the current filter.
                </div>
              )}
            </div>

            {/* Desktop Table View (>=768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#6E7685]">
                    <th className="py-3.5 px-5">ID</th>
                    <th className="py-3.5 px-4">Headline</th>
                    <th className="py-3.5 px-4">Jargon</th>
                    <th className="py-3.5 px-4">
                      <span
                        title="Model certainty (softmax probability) — not proof of accuracy."
                        className="cursor-help border-b border-dotted border-white/25 pb-0.5"
                      >
                        Base FinBERT
                      </span>
                    </th>
                    <th className="py-3.5 px-4">Human Gold</th>
                    <th className="py-3.5 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-[13px]">
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono-num text-[11.5px] text-[#6E7685]">
                        #{row.id}
                      </td>
                      <td className="py-3.5 px-4 text-[#E8EAEE] min-w-[260px] max-w-lg">
                        <div className="leading-snug">
                          {decodeEntities(row.title)}
                        </div>
                        <div className="text-[11px] font-mono text-[#6E7685] mt-0.5">
                          {normalizeSource(row.source)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {row.has_indian_jargon ? (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-amber-500/30 text-amber-300 bg-amber-500/10">
                            Yes
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-[#5B6270]">
                            No
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="capitalize text-[12px] text-[#D1D5DB] mb-1">
                          {row.base_label || "—"}
                        </div>
                        <ConfBar value={row.base_conf} tone={row.base_label} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[12px] capitalize text-white">
                        {row.gold_label || "—"}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <StatusBadge row={row} />
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-[13px] text-[#6E7685]"
                      >
                        No headlines match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
