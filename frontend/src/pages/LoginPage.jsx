import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { ArrowUpRight, TrendingUp, Layers, Database, Activity } from "lucide-react";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

const DRIFT_WORDS = ["drifts", "diverges", "shifts", "misreads"];

const SIGNAL_FEED = [
  { ticker: "FII/DII", note: "Topic planned for error analysis", tag: "Research" },
  { ticker: "FinBERT", note: "Preliminary v1 sentiment audit", tag: "Drift" },
  { ticker: "FinDrift", note: "Indian equity news research", tag: "Corpus" },
];

function RotatingWord({ words }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, 2400);

    return () => window.clearInterval(id);
  }, [words.length]);

  return (
    <span className="inline-grid align-baseline overflow-hidden whitespace-nowrap text-amber-300/95">
      {words.map((word, i) => (
        <span
          key={word}
          className={`col-start-1 row-start-1 transition-all duration-500 ease-out ${
            i === index
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-3 pointer-events-none select-none"
          }`}
          aria-hidden={i !== index}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signalIdx, setSignalIdx] = useState(0);
  const [googleBtnWidth, setGoogleBtnWidth] = useState(320);

  const stageRef = useRef(null);
  const googleWrapRef = useRef(null);
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setSignalIdx((prev) => (prev + 1) % SIGNAL_FEED.length);
    }, 3400);

    return () => window.clearInterval(id);
  }, []);

  // Keep Google button responsive to the auth card width
  useEffect(() => {
    const el = googleWrapRef.current;
    if (!el) return;

    const updateWidth = () => {
      const available = Math.floor(el.clientWidth - 10);
      setGoogleBtnWidth(Math.max(220, Math.min(340, available)));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasGoogleClientId]);

  // Wake Render + Neon in the background before the user clicks Sign In
  useEffect(() => {
    const baseUrl =
      import.meta.env.VITE_API_URL || "https://findrift-backend.onrender.com";
    fetch(`${baseUrl}/api/nifty`).catch(() => {});
  }, []);

  function handlePointerMove(e) {
    const el = stageRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--spot-x", `${x.toFixed(1)}%`);
    el.style.setProperty("--spot-y", `${y.toFixed(1)}%`);
  }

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

  const activeSignal = SIGNAL_FEED[signalIdx];

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      style={{ "--spot-x": "65%", "--spot-y": "22%" }}
      className="min-h-[100dvh] w-full bg-[#090C12] text-[#F1F5F9] relative overflow-x-hidden"
    >
      {/* Subtle interactive dark-glass spotlight + ambient drift aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(560px circle at var(--spot-x) var(--spot-y), rgba(245, 158, 11, 0.08), rgba(16, 185, 129, 0.03) 38%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(255,255,255,0.045),transparent)]"
      />

      {/* Minimal Top Brand Bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between animate-fade-up">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-[6px] bg-[#F1F5F9] text-[#090C12] flex items-center justify-center font-mono-num font-bold text-[10px] tracking-tighter shadow-sm">
            FD
          </div>
          <span className="text-[14px] font-medium tracking-[-0.01em] text-white">
            FinDrift India
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#94A3B8]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span className="hidden sm:inline">Nifty 50 · Sentiment Drift</span>
          <span className="sm:hidden">Research</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 pt-4 pb-12 sm:pt-8 sm:pb-16 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-start">
          {/* Editorial Copy & Research Snapshot */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-8 lg:pt-2 min-w-0">
            <div className="space-y-3 sm:space-y-4 animate-fade-up delay-100">
              <p className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.18em] text-[#64748B]">
                Market Sentiment Evaluation
              </p>
              <h1 className="text-[1.75rem] sm:text-[2.75rem] lg:text-[3.1rem] font-semibold tracking-[-0.03em] leading-[1.15] sm:leading-[1.12] text-white max-w-xl">
                Track where FinBERT <RotatingWord words={DRIFT_WORDS} /> on
                Indian equities.
              </h1>
            </div>

            {/* Subtle rotating corpus pulse pill */}
            <div className="inline-flex items-center gap-2 max-w-full rounded-full border border-white/10 bg-[#111622]/85 backdrop-blur-md px-3 py-1.5 text-[11px] sm:text-[11.5px] font-mono-num text-[#94A3B8] animate-fade-up delay-150">
              <Activity className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-white shrink-0">{activeSignal.ticker}</span>
              <span className="text-white/25 shrink-0">/</span>
              <span className="truncate min-w-0">{activeSignal.note}</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[10px] shrink-0">
                {activeSignal.tag}
              </span>
            </div>

            {/* Clean Typographic Metric Row */}
            <div className="grid grid-cols-3 gap-3 sm:gap-8 pt-5 sm:pt-6 border-t border-white/10 max-w-lg animate-fade-up delay-200">
              <div>
                <div className="font-mono-num text-xl sm:text-[26px] font-medium text-white tracking-tight">
                  60
                </div>
                <div className="text-[11px] sm:text-[12px] text-[#64748B] mt-1">
                  v1 audited headlines
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl sm:text-[26px] font-medium text-white tracking-tight">
                  50.0%
                </div>
                <div className="text-[11px] sm:text-[12px] text-[#64748B] mt-1">
                  Preliminary base accuracy
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl sm:text-[26px] font-medium text-amber-300 tracking-tight">
                  0.39
                </div>
                <div className="text-[11px] sm:text-[12px] text-[#64748B] mt-1">
                  Label agreement (kappa)
                </div>
              </div>
            </div>

            <p className="text-[12px] text-[#94A3B8] max-w-lg">
              Preliminary v1 audit only: small sample, weak label agreement and some irrelevant headlines. Results are not a validated benchmark.
            </p>

            {/* Quiet Capability Strip */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#64748B] animate-fade-up delay-300">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-amber-400/80" />
                SEBI &amp; FII/DII research
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#94A3B8]" />
                Base FinBERT audit
              </span>
              <span className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400/80" />
                Neon PostgreSQL
              </span>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-5 w-full animate-fade-up delay-200">
            <div className="fd-card fd-beam-track backdrop-blur-xl bg-[#111622]/90 rounded-xl p-5 sm:p-8 w-full max-w-[420px] lg:ml-auto mx-auto shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
              <div className="flex items-center justify-between mb-5 sm:mb-6">
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
                    {mode === "login" ? "Welcome back" : "Create account"}
                  </h2>
                  <p className="text-[13px] text-[#94A3B8] mt-0.5">
                    {mode === "login"
                      ? "Sign in to open the workbench."
                      : "Register for standard researcher access."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#090C12] border border-white/10 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`py-1.5 text-[12.5px] font-medium rounded-md transition-all cursor-pointer ${
                    mode === "login"
                      ? "bg-[#161C2A] text-white border border-white/10 shadow-sm"
                      : "text-[#94A3B8] hover:text-white"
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
                      ? "bg-[#161C2A] text-white border border-white/10 shadow-sm"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Create account
                </button>
              </div>

              {/* Google Auth */}
              {hasGoogleClientId && (
                <div className="mb-5">
                  <div
                    ref={googleWrapRef}
                    className="w-full flex justify-center rounded-lg overflow-hidden border border-white/10 bg-[#090C12] p-1"
                  >
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() =>
                        setError("Google sign-in was cancelled or failed.")
                      }
                      theme="filled_black"
                      shape="rectangular"
                      width={String(googleBtnWidth)}
                    />
                  </div>
                </div>
              )}

              {/* Divider */}
              <div className="relative flex items-center mb-5">
                <div className="flex-grow border-t border-white/10" />
                <span className="mx-3 text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#64748B]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              {/* Error Banner */}
              {error && (
                <div className="mb-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                {mode === "register" && (
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#94A3B8]">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-white/10 bg-[#090C12] px-3.5 py-2.5 text-base sm:text-[13.5px] text-white placeholder-[#64748B] focus:border-white/25 focus:outline-none transition-all"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#94A3B8]">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-white/10 bg-[#090C12] px-3.5 py-2.5 text-base sm:text-[13.5px] text-white placeholder-[#64748B] focus:border-white/25 focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#94A3B8]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-white/10 bg-[#090C12] px-3.5 py-2.5 text-base sm:text-[13.5px] text-white placeholder-[#64748B] focus:border-white/25 focus:outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group w-full mt-1 flex items-center justify-center gap-2 rounded-lg bg-[#F1F5F9] hover:bg-white active:scale-[0.99] text-[#090C12] font-medium text-[13.5px] py-2.5 transition-all disabled:opacity-50 cursor-pointer"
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
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}