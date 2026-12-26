import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiFetch } from "../api";
import Layout from "../components/Layout";

function ConfBar({ value, tone = "neutral" }) {
  const pct = value != null ? Math.round(Number(value) * 100) : 0;
  const color =
    tone === "positive"
      ? "bg-emerald-400/80"
      : tone === "negative"
      ? "bg-rose-400/80"
      : "bg-[#6E7685]";
  return (
    <div className="flex items-center gap-2">
      <div className="w-12 h-1 bg-[#1B1F27] rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[11px] text-[#848C9B] tabular-nums">
        {value != null ? `${pct}%` : "—"}
      </span>
    </div>
  );
}

export default function AuditPage() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("all"); // all | jargon | disagreements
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

  const filtered = rows.filter((r) =>
    r.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  const tabClass = (key) =>
    `text-[12.5px] px-3 py-1.5 rounded-md transition-all cursor-pointer ${
      filter === key
        ? "bg-[#1A1E27] text-white border border-[#282E3B]"
        : "text-[#848C9B] hover:text-white border border-transparent"
    }`;

  return (
    <Layout>
      <div className="space-y-6 animate-fade-up">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6E7685]">
            Drift Audit Log / Live Corpus
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white mt-1.5">
            Audit Log
          </h1>
          <p className="text-[13.5px] text-[#848C9B] mt-1">
            Inspect baseline FinBERT predictions against human consensus across
            Indian market headlines.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border border-[#1C2029] bg-[#0D0F14] w-fit">
            <button onClick={() => setFilter("all")} className={tabClass("all")}>
              All Headlines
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

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#5B6270] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headlines..."
              className="w-full rounded-lg border border-[#1E222B] bg-[#0D0F14] pl-9 pr-3 py-2 text-[13px] text-white placeholder-[#4B5260] focus:border-[#3E4554] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-[#F43F5E]/25 bg-[#F43F5E]/10 px-4 py-3 text-[13px] text-[#FDA4AF]">
            {error}
          </div>
        )}

        <div className="surface-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1C2029] text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#6E7685]">
                  <th className="py-3.5 px-5">ID</th>
                  <th className="py-3.5 px-4">Headline</th>
                  <th className="py-3.5 px-4">Jargon</th>
                  <th className="py-3.5 px-4">Base FinBERT</th>
                  <th className="py-3.5 px-4">Human Gold</th>
                  <th className="py-3.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171B22] text-[13px]">
                {loading && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-[#6E7685] font-mono text-[12px]"
                    >
                      Loading headlines from Neon...
                    </td>
                  </tr>
                )}
                {!loading &&
                  filtered.map((row) => {
                    const match =
                      row.gold_label && row.base_label === row.gold_label;
                    const miss =
                      row.gold_label && row.base_label !== row.gold_label;
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-[#13161F]/80 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono text-[11.5px] text-[#6E7685] tabular-nums">
                          #{row.id}
                        </td>
                        <td className="py-3.5 px-4 text-[#E8EAEE] min-w-[260px] max-w-lg">
                          <div className="leading-snug">{row.title}</div>
                          <div className="text-[11px] font-mono text-[#5B6270] mt-0.5">
                            {row.source}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {row.has_indian_jargon ? (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-[#D97706]/30 text-[#FCD34D] bg-[#D97706]/10">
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
                          <ConfBar
                            value={row.base_conf}
                            tone={row.base_label}
                          />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] capitalize text-white">
                          {row.gold_label || "—"}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {match && (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-emerald-500/25 text-emerald-300 bg-emerald-500/10">
                              Match
                            </span>
                          )}
                          {miss && (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-rose-500/25 text-rose-300 bg-rose-500/10">
                              {row.has_indian_jargon ? "Jargon Miss" : "Miss"}
                            </span>
                          )}
                          {!row.gold_label && (
                            <span className="text-[11px] font-mono text-[#5B6270]">
                              Unlabeled
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
