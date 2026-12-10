import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

/* Contact details. Fill these in to show the Contact section. Empty fields stay hidden. */
const CONTACT = { email: "", phone: "", address: "" };

/* Nav tabs. A tab with a `path` enters the app as a guest and opens that page.
   A tab with a `section` scrolls to a section on this page. */
const NAV = [
  { label: "Prices", path: "/products" },
  { label: "Market insights", path: "/" },
  { label: "Alerts", path: "/alerts" },
  { label: "About us", section: "about" },
  { label: "Contact", section: "contact" },
];

const POINTS = [
  "Prices for 162 plastic products",
  "AI market summaries and trend explanations",
  "The trust of 3 generations over the last 50 years",
  "Price history and alerts in one place",
];
const NUDGE = ["0px", "26px", "34px", "20px"];

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A dense heap of small granules on the right of the sphere, packed like the reference.
   Units: fraction of the sphere radius (--r). Heap is inside the right half-disc. */
function makePellets() {
  const rand = mulberry32(21);
  const out = [];
  const total = 800;
  for (let i = 0; i < total; i++) {
    const ang = (rand() - 0.5) * Math.PI * 0.62; // tight fan on the right side
    const rad = 0.55 + Math.sqrt(rand()) * 0.5; // dense heap spilling over the sphere edge
    const s = 0.03 + rand() * 0.012;
    const w = s * (1.2 + rand() * 0.5);
    const x = Math.cos(ang) * rad + 0.2;
    const y = Math.sin(ang) * rad * 1.25; // taller than wide, like the reference heap
    out.push({
      left: x - w / 2,
      top: y - s / 2,
      w,
      h: s,
      rot: Math.floor(rand() * 180),
      delay: -(rand() * 9).toFixed(2),
      loose: i > total - 30,
    });
  }
  return out;
}

function Check() {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/15 text-white">
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10.5l4 4 8-9" />
      </svg>
    </span>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function LoginPage() {
  const { authenticate, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const pellets = useMemo(makePellets, []);
  const hasContact = Object.values(CONTACT).some(Boolean);
  const heroRef = useRef(null);
  const sphereRef = useRef(null);
  const pelletRef = useRef(null);

  /* Wipe: the line rotates 360 degrees around a fixed pivot. Everything on the
     "covered" side of the line is hidden and everything on the other side is revealed,
     so granules and the sphere are gradually covered and uncovered as it turns. */
  useEffect(() => {
    const hero = heroRef.current;
    const sphereLayer = sphereRef.current;
    const pelletLayer = pelletRef.current;
    if (!hero || !sphereLayer || !pelletLayer) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const PERIOD = 90000; // ms for one full turn
    let raf;
    const start = performance.now();

    const draw = (now) => {
      const W = hero.clientWidth;
      const H = hero.clientHeight;
      // pivot = sphere centre, as a fraction of the hero
      const px = W * (window.innerWidth >= 1024 ? 0.55 : 0.5);
      const py = H * 0.5;
      const t = reduce ? 0.2 : ((now - start) % PERIOD) / PERIOD;
      const a = -Math.PI / 3 + t * Math.PI * 2; // line angle
      const dx = Math.cos(a), dy = Math.sin(a);
      const nx = -dy, ny = dx;               // normal: side that keeps the layer
      const L = Math.max(W, H) * 3;
      const p = (x, y) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      const A = [px + dx * L, py + dy * L];
      const B = [px - dx * L, py - dy * L];
      const poly = (sg) => {
        const C = [B[0] + sg * nx * L, B[1] + sg * ny * L];
        const D = [A[0] + sg * nx * L, A[1] + sg * ny * L];
        return `polygon(${p(...A)}, ${p(...B)}, ${p(...C)}, ${p(...D)})`;
      };
      sphereLayer.style.clipPath = poly(1);   // sphere keeps one side of the line
      pelletLayer.style.clipPath = poly(-1);  // granules keep the other side
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const onResize = () => requestAnimationFrame(draw);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function goTo(item) {
    if (item.section) return scrollToId(item.section);
    continueAsGuest();
    navigate(item.path);
  }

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

  const primary =
    "group inline-flex items-center gap-3 rounded-full bg-white px-7 py-3.5 text-[15px] font-medium text-orange-800 shadow-[0_10px_30px_-12px_rgba(67,20,7,.6)] transition duration-300 hover:-translate-y-0.5 hover:bg-orange-50 focus:outline-none focus:ring-4 focus:ring-white/40";
  const secondary =
    "group inline-flex items-center gap-3 rounded-full border border-white/40 bg-white/10 px-7 py-3.5 text-[15px] font-medium text-white backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/20 focus:outline-none focus:ring-4 focus:ring-white/40";
  const navBtn = "text-[15px] font-medium text-orange-800/90 transition hover:text-orange-600 focus:outline-none focus-visible:underline";

  return (
    <div className="min-h-screen bg-white text-slate-900" style={{ fontFamily: "Poppins, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes jp-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes jp-drift { 0%,100% { transform: translate(0,0) rotate(var(--rot)); } 50% { transform: translate(2px,-3px) rotate(calc(var(--rot) + 12deg)); } }
        .jp-sphere { position: absolute; left: 60%; top: 50%; width: calc(var(--r) * 2); height: calc(var(--r) * 2);
          margin: calc(var(--r) * -1) 0 0 calc(var(--r) * -1); border-radius: 50%;
          background: radial-gradient(circle at 36% 28%, #fdba74 0%, #f97316 30%, #c2410c 66%, #7c2d12 100%);
          box-shadow: inset -12px -16px 46px rgba(67,20,7,.5); }
        .jp-pellet { position: absolute; border-radius: 24%; transform: rotate(var(--rot));
          background: linear-gradient(135deg, #ffedd5 0%, #fdba74 28%, #ea580c 66%, #7c2d12 100%);
          box-shadow: .4px .8px 1px rgba(67,20,7,.5); }
        .jp-loose { animation: jp-drift 9s ease-in-out infinite; }
        .jp-rise { opacity: 0; animation: jp-rise 1s cubic-bezier(.22,1,.36,1) forwards; }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          .jp-loose { animation: none; }
          .jp-rise { opacity: 1; animation: none; }
        }
      `}</style>

      {/* Top bar */}
      <header className="mx-auto flex max-w-[1760px] items-center gap-8 px-6 py-5 sm:px-12">
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-3" aria-label="Jagdish Polymers, back to top">
          <span className="text-[56px] font-bold leading-none tracking-tight text-orange-600">jp</span>
          <span className="hidden flex-col text-left leading-none sm:flex">
            <span className="text-[17px] font-semibold uppercase tracking-[0.18em] text-orange-600">Jagdish</span>
            <span className="mt-1 text-[17px] font-semibold uppercase tracking-[0.18em] text-orange-600">Polymers</span>
          </span>
        </button>
        <nav className="ml-auto hidden items-center gap-9 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <button key={item.label} type="button" onClick={() => goTo(item)} className={navBtn}>
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Mobile nav */}
      <nav className="mx-auto flex flex-wrap gap-x-6 gap-y-2 px-6 pb-2 lg:hidden" aria-label="Main mobile">
        {NAV.map((item) => (
          <button key={item.label} type="button" onClick={() => goTo(item)} className={navBtn}>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Hero */}
      <main className="mx-auto max-w-[1760px] px-3 pb-6 pt-4 sm:px-6">
        <section
          ref={heroRef}
          className="relative min-h-[680px] overflow-hidden rounded-[32px] text-white shadow-[0_40px_90px_-40px_rgba(194,65,12,.65)] ring-1 ring-black/5 lg:min-h-[705px]"
          style={{ "--r": "clamp(120px, 14vw, 270px)", background: "linear-gradient(155deg, #ea580c 0%, #c2410c 55%, #9a3412 100%)" }}
        >
          {/* Scene: sphere + granules. The wipe layer reveals or hides it along the rotating line. */}
          <div ref={sphereRef} aria-hidden="true" className="absolute inset-0 will-change-[clip-path]">
            <div className="jp-sphere" style={{ left: "55%", top: "50%" }} />
          </div>
          <div ref={pelletRef} aria-hidden="true" className="absolute inset-0 will-change-[clip-path]">
            <div className="absolute" style={{ left: "55%", top: "50%", width: 0, height: 0 }}>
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
              <p className="jp-rise text-[13px] font-medium uppercase tracking-[0.22em] text-orange-100">Clarity in every price</p>
              <h1
                className="jp-rise mt-5 font-semibold leading-[1.04] tracking-tight"
                style={{ fontSize: "clamp(2.5rem, 4.4vw, 4.7rem)", animationDelay: ".12s" }}
              >
                Plastic raw material prices
              </h1>
              <p className="jp-rise mt-7 max-w-lg text-[17px] font-light leading-8 text-orange-50" style={{ animationDelay: ".24s" }}>
                Live and historical prices for PP, HDPE, LDPE, PVC and EVA. Track the market, read AI summaries of what is moving, and ask the data directly.
              </p>
              <div className="jp-rise mt-10 flex flex-wrap gap-4" style={{ animationDelay: ".36s" }}>
                <button type="button" onClick={() => { setMode("login"); setError(""); setOpen(true); }} className={primary}>
                  Log in <Arrow />
                </button>
                <button type="button" onClick={continueAsGuest} className={secondary}>
                  Continue as guest <Arrow />
                </button>
              </div>
            </div>

            <ul className="space-y-6 lg:max-w-[360px] lg:justify-self-end">
              {POINTS.map((p, i) => (
                <li
                  key={p}
                  className="jp-rise flex items-center gap-4 text-[17px] font-medium leading-snug"
                  style={{ animationDelay: `${0.5 + i * 0.14}s`, marginLeft: NUDGE[i] }}
                >
                  <Check />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {/* About us */}
      <section id="about" className="mx-auto max-w-5xl scroll-mt-6 px-6 py-24 sm:px-12">
        <div className="grid gap-12 md:grid-cols-[1fr_1.25fr] md:items-start">
          <div>
            <p className="text-[13px] font-medium uppercase tracking-[0.22em] text-orange-500">About us</p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-slate-900">
              Three generations.
              <br />
              Fifty years of trust.
            </h2>
          </div>
          <div>
            <p className="text-[17px] font-light leading-8 text-slate-600">
              Jagdish Polymers deals in plastic raw materials, including PP, HDPE, LDPE, PVC and EVA. This platform brings the prices, their history and AI-written market summaries together in one place, so you can see what is moving and decide with confidence.
            </p>
            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-orange-100 pt-8">
              {[
                ["50+", "years of trust"],
                ["3", "generations"],
                ["162", "products tracked"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="text-3xl font-semibold tracking-tight text-orange-600">{n}</dt>
                  <dd className="mt-1 text-sm text-slate-500">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Contact (shown only when CONTACT is filled in) */}
      {hasContact && (
        <section id="contact" className="mx-auto max-w-5xl scroll-mt-6 px-6 pb-24 sm:px-12">
          <div className="rounded-[28px] bg-orange-50 px-8 py-12 sm:px-12">
            <p className="text-[13px] font-medium uppercase tracking-[0.22em] text-orange-500">Contact</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight">Get in touch</h2>
            <div className="mt-8 space-y-3 text-[17px] text-slate-700">
              {CONTACT.email && (
                <p><a className="font-medium text-orange-700 hover:text-orange-900" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
              )}
              {CONTACT.phone && (
                <p><a className="font-medium text-orange-700 hover:text-orange-900" href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}>{CONTACT.phone}</a></p>
              )}
              {CONTACT.address && <p className="font-light">{CONTACT.address}</p>}
            </div>
          </div>
        </section>
      )}
      {!hasContact && <div id="contact" className="scroll-mt-6" />}

      <footer className="border-t border-orange-100 py-8 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} Jagdish Polymers
      </footer>

      {/* Login dialog */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-orange-950/55 p-4 backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative w-full max-w-sm rounded-[28px] bg-white p-9 shadow-[0_40px_80px_-30px_rgba(67,20,7,.6)]">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-xl text-orange-700 transition hover:bg-orange-50"
            >
              ×
            </button>
            <h2 id="auth-title" className="text-2xl font-semibold tracking-tight">{mode === "login" ? "Log in" : "Create account"}</h2>
            <p className="mt-1 text-sm font-light text-slate-500">
              {mode === "login" ? "Welcome back." : "It takes a few seconds."}
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
                <input
                  id="email"
                  type="email"
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-full border border-orange-200 bg-white px-5 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className="w-full rounded-full border border-orange-200 bg-white px-5 py-3 pr-20 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-orange-700 hover:text-orange-900"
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
                className="w-full rounded-full bg-orange-600 px-6 py-3 text-sm font-medium text-white shadow-[0_12px_28px_-14px_rgba(194,65,12,.9)] transition hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              {mode === "login" ? "New here? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                className="font-medium text-orange-700 hover:text-orange-900"
              >
                {mode === "login" ? "Create an account" : "Log in"}
              </button>
            </p>
            <button
              type="button"
              onClick={continueAsGuest}
              className="mt-4 w-full rounded-full border border-orange-300 bg-white px-6 py-3 text-sm font-medium text-orange-700 transition hover:bg-orange-50 focus:outline-none focus:ring-4 focus:ring-orange-100"
            >
              Continue as guest
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
