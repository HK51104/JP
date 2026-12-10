import { useState } from "react";
import { useAuth } from "../lib/AuthContext";

const POINTS = [
  "Live prices for PP, HDPE, LDPE, PVC and EVA",
  "AI market summaries and price-trend explanations",
  "Ask questions about prices in plain English",
  "Full price history across 162 products",
];

function Check() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-orange-600">
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.5l4 4 8-9" />
      </svg>
    </span>
  );
}

export default function LoginPage() {
  const { authenticate, continueAsGuest } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  return (
    <div className="min-h-screen bg-white text-slate-900" style={{ fontFamily: "Poppins, ui-sans-serif, system-ui, sans-serif" }}>
      {/* Top bar */}
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10">
        <div className="text-2xl font-bold tracking-tight text-orange-600">
          jp<span className="text-slate-900">.</span>
        </div>
        <nav className="hidden gap-8 text-sm font-semibold text-orange-700 sm:flex" aria-label="Main">
          <span>Prices</span>
          <span>Market insights</span>
          <span>About us</span>
        </nav>
      </header>

            <style>{`
        @keyframes jp-pivot {
          from { clip-path: polygon(58% 0, 100% 0, 100% 100%, 30% 100%); }
          to   { clip-path: polygon(0 62%, 100% 36%, 100% 100%, 0 100%); }
        }
        @keyframes jp-drift {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          50%      { transform: translate(6px, -8px) rotate(25deg); }
        }
        @keyframes jp-rise {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .jp-split { background: rgba(124, 45, 18, 0.32); animation: jp-pivot 18s ease-in-out infinite alternate; }
        .jp-pellet { animation: jp-drift 6s ease-in-out infinite; opacity: .55; }
        .jp-rise { opacity: 0; animation: jp-rise .7s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .jp-split, .jp-pellet { animation: none; }
          .jp-rise { opacity: 1; animation: none; }
        }
      `}</style>
      <main className="mx-auto grid max-w-7xl gap-6 px-4 pb-10 sm:px-8 lg:grid-cols-[1.15fr_1fr]">
        {/* Hero panel */}
        <section
          className="relative hidden overflow-hidden rounded-3xl p-12 text-white lg:flex lg:flex-col lg:justify-between"
          style={{ background: "linear-gradient(160deg, #F97316 0%, #EA580C 55%, #C2410C 100%)" }}
        >
          {/* darker region whose edge slowly pivots from steep to shallow (like the reference) */}
          <div aria-hidden="true" className="jp-split absolute inset-0" />
          {/* pellets drifting along the moving edge */}
          <div aria-hidden="true" className="jp-pellets absolute right-[12%] top-[28%] grid grid-cols-6 gap-3">
            {Array.from({ length: 24 }).map((_, i) => (
              <span
                key={i}
                className="jp-pellet h-3 w-3 rounded-[4px] bg-orange-100"
                style={{ animationDelay: `${(i % 6) * -0.9}s`, transform: `rotate(${(i * 37) % 90}deg)` }}
              />
            ))}
          </div>

          <div className="jp-rise relative">
            <p className="text-lg font-semibold text-orange-50">Plastic prices, made clear</p>
            <h1 className="mt-4 text-5xl font-bold leading-[1.1]">
              Know the market
              <br />
              before you buy
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-orange-50">
              Track raw material prices, read AI summaries of what is moving, and ask the data directly.
            </p>
          </div>

          <ul className="relative mt-12 space-y-4">
            {POINTS.map((p, i) => (
              <li key={p} style={{ animationDelay: `${0.35 + i * 0.15}s` }} className="jp-rise flex items-center gap-4 text-base font-semibold">
                <Check />
                {p}
              </li>
            ))}
          </ul>
        </section>

        {/* Login card */}
        <section className="flex items-center justify-center rounded-3xl bg-orange-50 px-6 py-12 sm:px-12">
          <div className="w-full max-w-sm">
            <h2 className="text-3xl font-bold">{mode === "login" ? "Log in" : "Create account"}</h2>
            <p className="mt-2 text-sm text-slate-600">Use your account, or look around as a guest.</p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-full border border-orange-200 bg-white px-5 py-3 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-200"
                  placeholder="you@company.com"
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
                    className="w-full rounded-full border border-orange-200 bg-white px-5 py-3 pr-20 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-200"
                    placeholder="Your password"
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
                <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-orange-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-600">
              {mode === "login" ? "New here? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                className="font-semibold text-orange-700 hover:text-orange-900"
              >
                {mode === "login" ? "Create an account" : "Log in"}
              </button>
            </p>

            <div className="my-6 flex items-center gap-4 text-xs text-slate-500">
              <span className="h-px flex-1 bg-orange-200" />
              or
              <span className="h-px flex-1 bg-orange-200" />
            </div>

            <button
              type="button"
              onClick={continueAsGuest}
              className="w-full rounded-full border-2 border-orange-600 bg-white px-6 py-3 text-sm font-semibold text-orange-700 transition hover:bg-orange-100 focus:outline-none focus:ring-4 focus:ring-orange-300"
            >
              Continue as guest
            </button>
            <p className="mt-3 text-center text-xs text-slate-500">
              Guests can view prices. Some features need an account.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
