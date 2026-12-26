import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { ArrowUpRight, Lock, TrendingUp, Layers, Database } from "lucide-react";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  async function handleEmailSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { full_name: fullName, email, password };
      const data = await apiFetch(path, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      loginSuccess(data.token, data.user);
      navigate("/overview");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });
      loginSuccess(data.token, data.user);
      navigate("/overview");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#E8EAEE] bg-research-grid relative overflow-x-hidden">
      {/* Subtle ambient top vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(255,255,255,0.045),transparent)]"
      />

      {/* Minimal Top Brand Bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between animate-fade-up">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-[5px] bg-[#E8EAEE] text-[#090A0D] flex items-center justify-center font-mono font-bold text-[10px] tracking-tighter">
            FD
          </div>
          <span className="text-[14px] font-medium tracking-[-0.01em] text-white">
            FinDrift India
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-[#7C8494]">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400/90" />
          <span className="hidden sm:inline">Nifty 50 · Sentiment Drift</span>
          <span className="sm:hidden">Live</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-16 lg:pt-14 lg:pb-20">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Editorial Copy & Research Snapshot */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4 animate-fade-up delay-100">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6E7685]">
                Market Sentiment Evaluation
              </p>
              <h1 className="text-[2.1rem] sm:text-[2.75rem] lg:text-[3.1rem] font-semibold tracking-[-0.03em] leading-[1.08] text-white max-w-xl">
                Track where FinBERT drifts on Indian equities.
              </h1>
              <p className="text-[15px] sm:text-[16px] leading-[1.65] text-[#8E96A4] max-w-lg">
                Compare baseline and domain-adapted sentiment predictions against
                audited Economic Times &amp; Livemint headlines alongside Nifty
                50 daily closes.
              </p>
            </div>

            {/* Clean Typographic Metric Row */}
            <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 border-t border-[#1C2029] max-w-lg animate-fade-up delay-200">
              <div>
                <div className="font-mono text-2xl sm:text-[26px] font-medium text-white tabular-nums tracking-tight">
                  60
                </div>
                <div className="text-[12px] text-[#6E7685] mt-1">
                  Audited headlines
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-[26px] font-medium text-white tabular-nums tracking-tight">
                  50.0%
                </div>
                <div className="text-[12px] text-[#6E7685] mt-1">
                  Base accuracy
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-[26px] font-medium text-white tabular-nums tracking-tight">
                  126
                </div>
                <div className="text-[12px] text-[#6E7685] mt-1">
                  Trading days
                </div>
              </div>
            </div>

            {/* Quiet Capability Strip */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#6E7685] animate-fade-up delay-300">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#8E96A4]" />
                SEBI &amp; FII/DII jargon tracking
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#8E96A4]" />
                Base vs. Adapted audit
              </span>
              <span className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#8E96A4]" />
                Neon PostgreSQL
              </span>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-5 animate-fade-up delay-200">
            <div className="surface-card rounded-xl p-6 sm:p-8 max-w-[420px] lg:ml-auto mx-auto">
              {/* Segmented Sign In / Create Account Switch */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
                    {mode === "login" ? "Welcome back" : "Create account"}
                  </h2>
                  <p className="text-[13px] text-[#7C8494] mt-0.5">
                    {mode === "login"
                      ? "Sign in to open the workbench."
                      : "Register for standard researcher access."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#090A0D] border border-[#1B1F27] mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`py-1.5 text-[12.5px] font-medium rounded-md transition-all cursor-pointer ${
                    mode === "login"
                      ? "bg-[#1A1E27] text-white shadow-sm"
                      : "text-[#7C8494] hover:text-[#C8CDD6]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className={`py-1.5 text-[12.5px] font-medium rounded-md transition-all cursor-pointer ${
                    mode === "register"
                      ? "bg-[#1A1E27] text-white shadow-sm"
                      : "text-[#7C8494] hover:text-[#C8CDD6]"
                  }`}
                >
                  Create account
                </button>
              </div>

              {/* Google Auth */}
              <div className="mb-5">
                {hasGoogleClientId ? (
                  <div className="flex justify-center rounded-lg overflow-hidden border border-[#1F242E] bg-[#0B0D11] p-1">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() =>
                        setError("Google sign-in was cancelled or failed.")
                      }
                      theme="filled_black"
                      shape="rectangular"
                      width="340"
                    />
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-[#242934] bg-[#0B0D11] px-3.5 py-2.5 text-[11.5px] text-[#7C8494] text-center">
                    Google Sign-In activates when{" "}
                    <code className="font-mono text-[#D1D5DB]">
                      VITE_GOOGLE_CLIENT_ID
                    </code>{" "}
                    is added.
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="relative flex items-center mb-5">
                <div className="flex-grow border-t border-[#1C2029]" />
                <span className="mx-3 text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#5B6270]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-[#1C2029]" />
              </div>

              {/* Error Banner */}
              {error && (
                <div className="mb-4 rounded-lg border border-[#F43F5E]/25 bg-[#F43F5E]/10 px-3.5 py-2.5 text-[12.5px] text-[#FDA4AF]">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                {mode === "register" && (
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#9CA3AF]">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-[#1E222B] bg-[#0B0D11] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#4B5260] focus:border-[#4B5563] focus:bg-[#0D1015] focus:outline-none transition-all"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#9CA3AF]">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-[#1E222B] bg-[#0B0D11] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#4B5260] focus:border-[#4B5563] focus:bg-[#0D1015] focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#9CA3AF]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-[#1E222B] bg-[#0B0D11] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#4B5260] focus:border-[#4B5563] focus:bg-[#0D1015] focus:outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group w-full mt-1 flex items-center justify-center gap-2 rounded-lg bg-[#E8EAEE] hover:bg-white active:scale-[0.99] text-[#090A0D] font-medium text-[13.5px] py-2.5 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {loading
                    ? "Verifying..."
                    : mode === "login"
                    ? "Continue"
                    : "Create account"}
                  {!loading && (
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  )}
                </button>
              </form>

              <div className="mt-6 pt-4 border-t border-[#1C2029] flex items-center justify-between text-[11px] font-mono text-[#5B6270]">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3 h-3" /> scrypt + JWT
                </span>
                <span>Single-admin RBAC</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
