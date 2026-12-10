import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../lib/AuthContext";

const POINTS = [
  "Prices for 162 plastic products",
  "AI market summaries and trend explanations",
  "Ask the data in plain English",
  "Price history and alerts in one place",
];
const NUDGE = ["0px", "30px", "38px", "24px"]; // staggered like the reference

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Granules: a heap that fills the lower half-disc plus a few loose ones spilling outside.
// Positions are in units of the sphere radius (--r); y > 0 is "below the line".
function makePellets() {
  const rand = mulberry32(7);
  const out = [];
  for (let i = 0; i < 215; i++) {
    const loose = i >= 175;
    const ang = loose ? Math.PI * (0.4 + rand() * 0.58) : Math.PI * rand();
    const rad = loose ? 1.03 + rand() * 0.5 : Math.sqrt(rand()) * 0.98;
    const s = (loose ? 0.07 : 0.055) + rand() * 0.04;
    const w = s * (1 + rand() * 0.6);
    out.push({
      left: Math.cos(ang) * rad - w / 2,
      top: Math.sin(ang) * rad - s / 2,
      w,
      h: s,
      rot: Math.floor(rand() * 180),
      loose,
      delay: -(rand() * 6).toFixed(2),
    });
  }
  return out;
}

function Check() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-orange-600">
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.5l4 4 8-9" />
      </svg>
    </span>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

export default function LoginPage() {
  const { authenticate, continueAsGuest } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const pellets = useMemo(makePellets, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      await authenticate(mode, email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const pill =
    "inline-flex items-center gap-4 rounded-2xl bg-orange-50 px-6 py-4 text-base font-semibold text-orange-800 transition hover:bg-white focus:outline-none focus:ring-4 focus:ring-orange-200";

  return (
    <div className="min-h-screen bg-white text-slate-900" style={{ fontFamily: "Poppins, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{`
        /* The whole scene rotates around ONE fixed point (the sphere centre). */
        @keyframes jp-axis { from { transform: rotate(-58deg); } to { transform: rotate(34deg); } }
        @keyframes jp-drift { 0%,100% { transform: translate(0,0) rotate(var(--rot)); } 50% { transform: translate(5px,-7px) rotate(calc(var(--rot) + 25deg)); } }
        @keyframes jp-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        .jp-rot { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-origin: 0 0; will-change: transform; animation: jp-axis 30s ease-in-out infinite alternate; }
        .jp-plane { position: absolute; left: -4000px; top: 0; width: 8000px; height: 4000px;
          background: linear-gradient(to bottom, rgba(67,20,7,.30), rgba(67,20,7,.42));
          box-shadow: 0 -1px 0 rgba(255,255,255,.22), 0 -10px 28px rgba(67,20,7,.25); }
        .jp-solid { position: absolute; left: calc(var(--r) * -1); top: calc(var(--r) * -1); width: calc(var(--r) * 2); height: var(--r); overflow: hidden; }
        .jp-sphere { width: 100%; height: calc(var(--r) * 2); border-radius: 50%;
          background: radial-gradient(circle at 38% 30%, #fb923c 0%, #ea580c 42%, #9a3412 78%, #7c2d12 100%);
          box-shadow: inset -10px -14px 40px rgba(67,20,7,.45); }
        .jp-pellet { position: absolute; border-radius: 22%; transform: rotate(var(--rot));
          background: linear-gradient(135deg, #fed7aa 0%, #fb923c 35%, #c2410c 75%, #7c2d12 100%);
          box-shadow: 1px 2px 3px rgba(67,20,7,.45); }
        .jp-loose { animation: jp-drift 7s ease-in-out infinite; }
        .jp-rise { opacity: 0; animation: jp-rise .7s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .jp-rot { animation: none; transform: rotate(-20deg); }
          .jp-loose { animation: none; }
          .jp-rise { opacity: 1; animation: none; }
        }
      `}</style>

      {/* Top bar */}
      <header className="mx-auto flex max-w-[1760px] items-center gap-6 px-6 py-6 sm:px-12">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-orange-600">jp</span>
          <span className="hidden text-xs font-semibold uppercase tracking-widest text-orange-400 sm:inline">Jagdish Polymers</span>
        </div>
        <nav className="ml-6 hidden gap-10 text-[17px] font-semibold text-orange-700 lg:flex" aria-label="Main">
          <span>Prices</span>
          <span>Market insights</span>
          <span>Alerts</span>
          <span>About us</span>
          <span>Contact</span>
        </nav>
        <div className="ml-auto hidden items-center gap-4 md:flex" aria-hidden="true">
          <div className="flex w-64 items-center gap-3 rounded-2xl bg-orange-50 px-5 py-3.5 text-[17px] font-semibold text-orange-800">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="9" r="6" /><path d="M14 14l4 4" /></svg>
            Search
          </div>
          <div className="rounded-2xl bg-orange-50 px-5 py-3.5 text-sm font-bold text-orange-800">EN</div>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-[1760px] px-3 pb-10 sm:px-6">
        <section
          className="relative min-h-[680px] overflow-hidden rounded-[28px] text-white lg:min-h-[705px]"
          style={{ "--r": "clamp(90px, 11.2vw, 205px)", background: "linear-gradient(155deg, #ea580c 0%, #c2410c 55%, #9a3412 100%)" }}
        >
          {/* Fixed pivot point; everything inside rotates around it */}
          <div aria-hidden="true" className="absolute h-0 w-0 left-[78%] top-[26%] lg:left-[52%] lg:top-[52%]">
            <div className="jp-rot">
              <div className="jp-plane" />
              <div className="jp-solid"><div className="jp-sphere" /></div>
              {pellets.map((p, i) => (
                <span
                  key={i}
                  className={`jp-pellet${p.loose ? " jp-loose" : ""}`}
                  style={{
                    "--rot": `${p.rot}deg`,
                    left: `calc(var(--r) * ${p.left.toFixed(3)})`,
                    top: `calc(var(--r) * ${p.top.toFixed(3)})`,
                    width: `calc(var(--r) * ${p.w.toFixed(3)})`,
                    height: `calc(var(--r) * ${p.h.toFixed(3)})`,
                    animationDelay: p.loose ? `${p.delay}s` : undefined,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="relative z-10 grid gap-10 px-7 py-14 sm:px-14 lg:min-h-[705px] lg:grid-cols-2 lg:items-center lg:py-0 lg:pl-[9%] lg:pr-[6%]">
            <div className="max-w-xl">
              <p className="jp-rise text-lg font-semibold">Clarity in every price</p>
              <h1
                className="jp-rise mt-4 font-bold leading-[1.05]"
                style={{ fontSize: "clamp(2.6rem, 4.6vw, 4.9rem)", animationDelay: ".1s" }}
              >
                Plastic raw material prices
              </h1>
              <p className="jp-rise mt-7 max-w-lg text-lg leading-8 text-orange-50" style={{ animationDelay: ".2s" }}>
                Live and historical prices for PP, HDPE, LDPE, PVC and EVA. Track the market, read AI summaries of what is moving, and ask the data directly.
              </p>
              <div className="jp-rise mt-9 flex flex-wrap gap-4" style={{ animationDelay: ".3s" }}>
                <button type="button" onClick={() => { setMode("login"); setError(""); setOpen(true); }} className={pill}>
                  Log in <Arrow />
                </button>
                <button type="button" onClick={continueAsGuest} className={pill}>
                  Continue as guest <Arrow />
                </button>
              </div>
            </div>

            <ul className="space-y-6 lg:max-w-[360px] lg:justify-self-end">
              {POINTS.map((p, i) => (
                <li
                  key={p}
                  className="jp-rise flex items-center gap-4 text-lg font-semibold"
                  style={{ animationDelay: `${0.4 + i * 0.15}s`, marginLeft: NUDGE[i] }}
                >
                  <Check />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {/* Login dialog */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-orange-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-xl text-orange-700 hover:bg-orange-50"
            >
              ×
            </button>
            <h2 id="auth-title" className="text-2xl font-bold">{mode === "login" ? "Log in" : "Create account"}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {mode === "login" ? "Welcome back." : "It takes a few seconds."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email</label>
                <input
                  id="email"
                  type="email"
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-full border border-orange-200 bg-white px-5 py-3 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-200"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className="w-full rounded-full border border-orange-200 bg-white px-5 py-3 pr-20 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-orange-700 hover:text-orange-900"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-orange-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              {mode === "login" ? "New here? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                className="font-semibold text-orange-700 hover:text-orange-900"
              >
                {mode === "login" ? "Create an account" : "Log in"}
              </button>
            </p>
            <button
              type="button"
              onClick={continueAsGuest}
              className="mt-4 w-full rounded-full border-2 border-orange-600 bg-white px-6 py-3 text-sm font-semibold text-orange-700 transition hover:bg-orange-50 focus:outline-none focus:ring-4 focus:ring-orange-300"
            >
              Continue as guest
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
