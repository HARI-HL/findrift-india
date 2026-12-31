import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { ArrowUpRight, TrendingUp, Layers, Database, Activity } from "lucide-react";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";
import CustomCursor from "../components/CustomCursor";

const DRIFT_WORDS = ["drifts", "diverges", "shifts", "misreads"];

const ORBIT_TOKENS = [
  { label: "NIFTY 50", top: "14%", left: "6%", depth: 18, delay: "0s" },
  { label: "SEBI", top: "24%", left: "44%", depth: 26, delay: "1.2s" },
  { label: "FII / DII", top: "68%", left: "8%", depth: 22, delay: "2.1s" },
  { label: "FINBERT", top: "82%", left: "34%", depth: 14, delay: "0.7s" },
  { label: "+11.7 PTS", top: "12%", left: "86%", depth: 20, delay: "1.8s" },
  { label: "NEON DB", top: "84%", left: "84%", depth: 16, delay: "2.8s" },
];

const SIGNAL_FEED = [
  { ticker: "RELIANCE.NS", note: "FII flow vs. baseline tone", tag: "Jargon" },
  { ticker: "HDFCBANK.NS", note: "Base 50.0% -> Adapted 61.7%", tag: "Drift" },
  { ticker: "NIFTY 50", note: "Neon DB audit sync active", tag: "Corpus" },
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
    <span className="inline-grid align-baseline overflow-hidden whitespace-nowrap text-amber-300">
      {words.map((word, i) => (
        <span
          key={word}
          className={`col-start-1 row-start-1 transition-all duration-500 ease-out ${
            i === index
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-4 pointer-events-none select-none"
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
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signalIdx, setSignalIdx] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });

  const stageRef = useRef(null);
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

  function handlePointerMove(e) {
    const el = stageRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--spot-x", `${(nx * 100).toFixed(1)}%`);
    el.style.setProperty("--spot-y", `${(ny * 100).toFixed(1)}%`);
    setParallax({ x: (nx - 0.5) * 2, y: (ny - 0.5) * 2 });
  }

  function handleCardMove(e) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilt({ rx: -y * 5, ry: x * 6 });
  }

  function handleCardLeave() {
    setCardTilt({ rx: 0, ry: 0 });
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
      style={{ "--spot-x": "62%", "--spot-y": "28%" }}
      className="min-h-screen bg-[#050608] text-[#F1F5F9] relative overflow-hidden selection:bg-amber-300/20 selection:text-amber-200"
    >
      <CustomCursor />

      <style>{`
        @keyframes fdFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes fdWave {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -240; }
        }
        @keyframes fdMaskUp {
          0% { opacity: 0; transform: translateY(105%); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .fd-float { animation: fdFloat 6.5s ease-in-out infinite; }
        .fd-wave { stroke-dasharray: 12 8; animation: fdWave 14s linear infinite; }
        .fd-mask-up { animation: fdMaskUp 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Interactive radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(620px circle at var(--spot-x) var(--spot-y), rgba(245, 158, 11, 0.09), rgba(16, 185, 129, 0.035) 38%, transparent 72%)",
        }}
      />

      {/* Ambient SoundHound-inspired sentiment waveform */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 220"
        className="pointer-events-none fixed bottom-0 inset-x-0 w-full h-44 opacity-[0.16]"
        preserveAspectRatio="none"
      >
        <path
          d="M0,140 C150,80 280,190 450,120 C620,50 760,180 940,110 C1060,65 1140,130 1200,105"
          fill="none"
          stroke="url(#fdWaveGrad)"
          strokeWidth="1.5"
          className="fd-wave"
        />
        <defs>
          <linearGradient id="fdWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>

      {/* Gob.earth-inspired spatial orbital tokens */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 hidden lg:block">
        {ORBIT_TOKENS.map((t) => (
          <div
            key={t.label}
            className="absolute transition-transform duration-300 ease-out"
            style={{
              top: t.top,
              left: t.left,
              transform: `translate3d(${(parallax.x * t.depth).toFixed(1)}px, ${(
                parallax.y * t.depth
              ).toFixed(1)}px, 0)`,
            }}
          >
            <span
              className="fd-float inline-block font-mono text-[10px] tracking-[0.26em] text-white/[0.16] border border-white/[0.06] bg-white/[0.015] px-2.5 py-1 rounded-full"
              style={{ animationDelay: t.delay }}
            >
              {t.label}
            </span>
          </div>
        ))}
      </div>

      {/* Minimal Top Brand Bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5" data-cursor="HOME">
          <div className="w-6 h-6 rounded-[6px] bg-white text-[#050608] flex items-center justify-center font-mono font-bold text-[10px] tracking-tighter">
            FD
          </div>
          <span className="text-[14px] font-medium tracking-[-0.01em] text-white">
            FinDrift India
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-[#94A3B8]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span className="hidden sm:inline">Nifty 50 · Sentiment Drift</span>
          <span className="sm:hidden">Live</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-16 lg:pt-14 lg:pb-20">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Editorial Copy & Research Snapshot */}
          <div className="lg:col-span-7 space-y-8 lg:pt-3">
            <div className="space-y-4">
              <div className="overflow-hidden">
                <p className="fd-mask-up font-mono text-[11px] uppercase tracking-[0.22em] text-[#64748B]">
                  Market Sentiment Evaluation
                </p>
              </div>
              <div className="overflow-hidden">
                <h1 className="fd-mask-up text-[2.2rem] sm:text-[2.9rem] lg:text-[3.35rem] font-semibold tracking-[-0.035em] leading-[1.08] text-white max-w-xl">
                  Track where FinBERT <RotatingWord words={DRIFT_WORDS} /> on
                  Indian equities.
                </h1>
              </div>
            </div>

            {/* Rotating corpus pulse pill */}
            <div
              data-cursor="LIVE"
              className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-md px-3.5 py-1.5 text-[11.5px] font-mono text-[#94A3B8]"
            >
              <Activity className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-white">{activeSignal.ticker}</span>
              <span className="text-white/25">/</span>
              <span className="truncate max-w-[210px] sm:max-w-none">
                {activeSignal.note}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[10px]">
                {activeSignal.tag}
              </span>
            </div>

            {/* Clean Typographic Metric Row */}
            <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-6 border-t border-white/10 max-w-lg">
              <div>
                <div className="font-mono text-2xl sm:text-[28px] font-medium text-white tabular-nums tracking-tight">
                  60
                </div>
                <div className="text-[12px] text-[#64748B] mt-1">
                  Audited headlines
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-[28px] font-medium text-white tabular-nums tracking-tight">
                  50.0%
                </div>
                <div className="text-[12px] text-[#64748B] mt-1">
                  Base accuracy
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-[28px] font-medium text-emerald-400 tabular-nums tracking-tight">
                  +11.7
                </div>
                <div className="text-[12px] text-[#64748B] mt-1">
                  Adapted pts gain
                </div>
              </div>
            </div>

            {/* Quiet Capability Strip */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#64748B]">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-amber-400/80" />
                SEBI &amp; FII/DII jargon tracking
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#94A3B8]" />
                Base vs. Adapted audit
              </span>
              <span className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400/80" />
                Neon PostgreSQL
              </span>
            </div>
          </div>

          {/* 3D-Tilting Dark-Glass Auth Card */}
          <div className="lg:col-span-5" style={{ perspective: "1000px" }}>
            <div
              onMouseMove={handleCardMove}
              onMouseLeave={handleCardLeave}
              style={{
                transform: `rotateX(${cardTilt.rx.toFixed(2)}deg) rotateY(${cardTilt.ry.toFixed(2)}deg)`,
              }}
              className="fd-card fd-beam-track backdrop-blur-2xl bg-[#0C0F16]/85 border border-white/10 rounded-2xl p-6 sm:p-8 max-w-[420px] lg:ml-auto mx-auto shadow-[0_30px_90px_rgba(0,0,0,0.7)] transition-transform duration-200 ease-out"
            >
              <div className="mb-6">
                <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-white">
                  {mode === "login" ? "Welcome back" : "Create account"}
                </h2>
                <p className="text-[13px] text-[#94A3B8] mt-0.5">
                  {mode === "login"
                    ? "Sign in to open the workbench."
                    : "Register for standard researcher access."}
                </p>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#050608] border border-white/10 mb-5">
                <button
                  type="button"
                  data-cursor="SIGN IN"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`py-1.5 text-[12.5px] font-medium rounded-md transition-all ${
                    mode === "login"
                      ? "bg-white/10 text-white border border-white/10 shadow-sm"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  data-cursor="JOIN"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className={`py-1.5 text-[12.5px] font-medium rounded-md transition-all ${
                    mode === "register"
                      ? "bg-white/10 text-white border border-white/10 shadow-sm"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Create account
                </button>
              </div>

              {/* Google Auth */}
              <div className="mb-5">
                {hasGoogleClientId ? (
                  <div className="flex justify-center rounded-lg overflow-hidden border border-white/10 bg-[#050608] p-1">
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
                ) : null}
              </div>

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
                      data-cursor="TYPE"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-white/10 bg-[#050608] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-amber-300/40 focus:outline-none transition-all"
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
                    data-cursor="TYPE"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-white/10 bg-[#050608] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-amber-300/40 focus:outline-none transition-all"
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
                    data-cursor="TYPE"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-white/10 bg-[#050608] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#64748B] focus:border-amber-300/40 focus:outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  data-cursor="ENTER"
                  className="group w-full mt-1 flex items-center justify-center gap-2 rounded-lg bg-white hover:bg-amber-200 active:scale-[0.99] text-[#050608] font-medium text-[13.5px] py-2.5 transition-all disabled:opacity-50"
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
