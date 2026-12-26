import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import Layout from "../components/Layout";

export default function AdminPage() {
  const [flags, setFlags] = useState([]);
  const [headlineId, setHeadlineId] = useState("");
  const [suggestedLabel, setSuggestedLabel] = useState("negative");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadFlags() {
    try {
      const data = await apiFetch("/api/admin/flags");
      setFlags(data.flags || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadFlags();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await apiFetch("/api/admin/flags", {
        method: "POST",
        body: JSON.stringify({
          headline_id: Number(headlineId),
          suggested_label: suggestedLabel,
          notes,
        }),
      });
      setHeadlineId("");
      setNotes("");
      await loadFlags();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-up">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#6E7685]">
            Restricted RBAC / Single-Admin Queue
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white mt-1.5">
            Admin Drift Flags
          </h1>
          <p className="text-[13.5px] text-[#848C9B] mt-1">
            Log corrected sentiment labels directly to Neon for future
            fine-tuning rounds.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-[#F43F5E]/25 bg-[#F43F5E]/10 px-4 py-3 text-[13px] text-[#FDA4AF]">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="surface-card rounded-xl p-5 sm:p-6 grid sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-[11.5px] font-mono text-[#848C9B]">
              Headline ID
            </label>
            <input
              type="number"
              required
              min="1"
              value={headlineId}
              onChange={(e) => setHeadlineId(e.target.value)}
              placeholder="e.g. 12"
              className="w-full rounded-lg border border-[#1E222B] bg-[#0B0D11] px-3 py-2 text-[13px] text-white focus:border-[#4B5563] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 space-y-1.5">
            <label className="text-[11.5px] font-mono text-[#848C9B]">
              Corrected Label
            </label>
            <select
              value={suggestedLabel}
              onChange={(e) => setSuggestedLabel(e.target.value)}
              className="w-full rounded-lg border border-[#1E222B] bg-[#0B0D11] px-3 py-2 text-[13px] text-white focus:border-[#4B5563] focus:outline-none"
            >
              <option value="positive">Positive</option>
              <option value="negative">Negative</option>
              <option value="neutral">Neutral</option>
            </select>
          </div>
          <div className="sm:col-span-5 space-y-1.5">
            <label className="text-[11.5px] font-mono text-[#848C9B]">
              Audit Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Misread SEBI compliance penalty as neutral"
              className="w-full rounded-lg border border-[#1E222B] bg-[#0B0D11] px-3 py-2 text-[13px] text-white focus:border-[#4B5563] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#E8EAEE] hover:bg-white text-[#090A0D] font-medium text-[13px] py-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : "Add Flag"}
            </button>
          </div>
        </form>

        <div className="surface-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1C2029] text-[12px] font-mono uppercase tracking-[0.14em] text-[#A1A7B3]">
            Flagged Entries ({flags.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#1C2029] text-[10.5px] font-mono uppercase tracking-[0.12em] text-[#6E7685]">
                  <th className="py-3 px-5">Headline</th>
                  <th className="py-3 px-4">Base</th>
                  <th className="py-3 px-4">Suggested</th>
                  <th className="py-3 px-5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171B22]">
                {flags.map((f) => (
                  <tr key={f.id}>
                    <td className="py-3 px-5 text-[#E8EAEE]">
                      <span className="font-mono text-[#6E7685] mr-2">
                        #{f.headline_id}
                      </span>
                      {f.title}
                    </td>
                    <td className="py-3 px-4 font-mono text-[12px] capitalize text-[#848C9B]">
                      {f.base_label}
                    </td>
                    <td className="py-3 px-4 font-mono text-[12px] capitalize text-white">
                      {f.suggested_label}
                    </td>
                    <td className="py-3 px-5 text-[#848C9B]">{f.notes || "—"}</td>
                  </tr>
                ))}
                {flags.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-[#6E7685] text-[13px]"
                    >
                      No drift flags logged yet.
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
