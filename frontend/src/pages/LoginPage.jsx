import { useEffect, useRef, useState } from "react";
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

function rrect(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/* Granules are painted once on a canvas as a soft disc of matte pellets around the pivot.
   The rotating line keeps one half of the disc, so the heap is always flush against the line.
   Each pellet is a short cylinder seen from above: dark side, lit top face, dark contact shadow.
   Sizes follow the reference: sphere radius r = 10.7% of the hero width, pellet length ~ 0.07 r. */
function paintGranules(canvas, W, H, px, py, r) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // dark bed under the heap, so the gaps between granules are deep like in the reference
  const bed = ctx.createRadialGradient(px, py, 0, px, py, r * 0.66);
  bed.addColorStop(0, "rgba(22,7,2,.55)");
  bed.addColorStop(0.75, "rgba(22,7,2,.4)");
  bed.addColorStop(1, "rgba(22,7,2,0)");
  ctx.fillStyle = bed;
  ctx.beginPath();
  ctx.arc(px, py, r * 0.66, 0, Math.PI * 2);
  ctx.fill();

  const rand = mulberry32(21);
  const pts = [];
  const polar = (rad) => {
    const a = rand() * Math.PI * 2;
    return [px + Math.cos(a) * rad, py + Math.sin(a) * rad];
  };
  for (let i = 0; i < 1450; i++) pts.push(polar(r * 0.6 * Math.sqrt(rand())));           // dense core
  for (let i = 0; i < 420; i++) pts.push(polar(r * (0.54 + 0.32 * Math.pow(rand(), 1.6)))); // thinning edge
  for (let i = 0; i < 34; i++) pts.push(polar(r * (0.95 + 0.28 * Math.pow(rand(), 1.2))));  // loose spill
  pts.sort((m, n) => m[1] - n[1]); // upper ones first, lower ones overlap them

  // Most granules lie on their side (a curved barrel shaded across its width); some stand on end
  // and show a flat oval top with a darker wall. Light comes from the top-left.
  const LX = -0.6, LY = -0.8;
  const lit = ["#dc6c24", "#d6641e", "#e07329", "#d05c18"];
  const midT = ["#c4540f", "#bc4f0e", "#cb5a14"];
  const dark = ["#7e2f0a", "#762b09", "#86330b"];
  const wallT = ["#8e350b", "#852f0a", "#933b0c"];
  for (const [x, y] of pts) {
    const standing = rand() < 0.22;
    const len = r * (0.05 + rand() * 0.013);
    const ang = rand() * Math.PI;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    ctx.save();
    ctx.translate(x, y);

    if (standing) {
      const w = len * 0.72;
      const h = len * 0.62;
      const depth = Math.max(1.2, len * 0.34);
      const wall = wallT[Math.floor(rand() * wallT.length)];
      ctx.save(); // contact shadow
      ctx.translate(depth * 0.6, depth * 1.2);
      ctx.fillStyle = "rgba(16,5,1,.5)";
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      for (let k = 3; k >= 1; k--) {
        ctx.fillStyle = wall;
        ctx.beginPath();
        ctx.ellipse(0, (depth * k) / 3, w / 2, h / 2, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = lit[Math.floor(rand() * lit.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,196,150,.22)";
      ctx.lineWidth = Math.max(0.5, r * 0.003);
      ctx.stroke();
    } else {
      const w = len;
      const h = len * (0.6 + rand() * 0.1);
      const lx = LX * ca + LY * sa; // light direction inside the pellet's own frame
      const ly = -LX * sa + LY * ca;
      const ext = (Math.abs(lx) * w + Math.abs(ly) * h) / 2;
      ctx.rotate(ang);
      ctx.shadowColor = "rgba(16,5,1,.6)";
      ctx.shadowBlur = Math.max(1.4, r * 0.01);
      ctx.shadowOffsetX = r * 0.006;
      ctx.shadowOffsetY = r * 0.011;
      const g = ctx.createLinearGradient(lx * ext, ly * ext, -lx * ext, -ly * ext);
      g.addColorStop(0, lit[Math.floor(rand() * lit.length)]);
      g.addColorStop(0.38, midT[Math.floor(rand() * midT.length)]);
      g.addColorStop(1, dark[Math.floor(rand() * dark.length)]);
      ctx.fillStyle = g;
      rrect(ctx, -w / 2, -h / 2, w, h, h * 0.3);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(30,9,2,.38)"; // crisp edge so neighbouring granules stay distinct
      ctx.lineWidth = Math.max(0.5, r * 0.0035);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function Check() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-orange-700">
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  const hasContact = Object.values(CONTACT).some(Boolean);
  const heroRef = useRef(null);
  const sphereRef = useRef(null);
  const sphereDiscRef = useRef(null);
  const pelletRef = useRef(null);
  const canvasRef = useRef(null);
  const lineRef = useRef(null);
  const bandRef = useRef(null);

  /* The line turns 360 degrees around a fixed pivot (the circle's centre). The solid circle keeps one
     side of the line and the granules keep the other, so the line covers one and reveals the other. */
  useEffect(() => {
    const hero = heroRef.current;
    const sphereLayer = sphereRef.current;
    const disc = sphereDiscRef.current;
    const pelletLayer = pelletRef.current;
    const canvas = canvasRef.current;
    const line = lineRef.current;
    const band = bandRef.current;
    if (!hero || !sphereLayer || !disc || !pelletLayer || !canvas || !line || !band) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const PERIOD = 100000; // ms per full turn
    const START = (-80.5 * Math.PI) / 180; // near-vertical, leaning, like the reference
    let raf;
    let paintedKey = "";
    const t0 = performance.now();

    const layout = () => {
      const W = hero.clientWidth;
      const H = hero.clientHeight;
      const desk = window.innerWidth >= 1024;
      const r = desk ? W * 0.107 : W * 0.2; // sphere radius: 10.7% of hero width in the reference
      const px = desk ? W * 0.502 : W * 0.74;
      const py = desk ? H * 0.5 : H * 0.2;
      disc.style.width = disc.style.height = `${r * 2}px`;
      disc.style.left = `${px - r}px`;
      disc.style.top = `${py - r}px`;
      line.style.left = `${px - 2500}px`;
      line.style.top = `${py - 0.5}px`;
      band.style.height = `${r * 0.38}px`;
      const key = [W, H, px, py, r].map(Math.round).join("|");
      if (key !== paintedKey) {
        paintedKey = key;
        paintGranules(canvas, W, H, px, py, r);
      }
      return { W, H, px, py };
    };

    const draw = (now) => {
      const { W, H, px, py } = layout();
      const a = START + (reduce ? 0 : ((now - t0) % PERIOD) / PERIOD) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const nx = -dy, ny = dx;
      const L = Math.max(W, H) * 3;
      const p = (x, y) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      const A = [px + dx * L, py + dy * L];
      const B = [px - dx * L, py - dy * L];
      const poly = (sg) => {
        const C = [B[0] + sg * nx * L, B[1] + sg * ny * L];
        const D = [A[0] + sg * nx * L, A[1] + sg * ny * L];
        return `polygon(${p(...A)}, ${p(...B)}, ${p(...C)}, ${p(...D)})`;
      };
      sphereLayer.style.clipPath = poly(1);
      pelletLayer.style.clipPath = poly(-1);
      line.style.transform = `rotate(${a}rad)`;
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
        .jp-sphere { position: absolute; border-radius: 50%;
          background: radial-gradient(circle at 36% 26%, #c8520f 0%, #b8460d 55%, #9d3a0b 100%);
          box-shadow: inset -18px -22px 56px rgba(30,9,2,.26), 0 0 30px 2px rgba(25,7,2,.14); }
        .jp-rim, .jp-rim-dark { position: absolute; inset: 0; border-radius: 50%; pointer-events: none; }
        .jp-rim { border: 2px solid rgba(255,190,140,.34);
          -webkit-mask-image: linear-gradient(145deg, #000 0%, rgba(0,0,0,.5) 30%, transparent 58%);
                  mask-image: linear-gradient(145deg, #000 0%, rgba(0,0,0,.5) 30%, transparent 58%); }
        .jp-rim-dark { border: 2px solid rgba(25,7,2,.42);
          -webkit-mask-image: linear-gradient(325deg, #000 0%, rgba(0,0,0,.5) 30%, transparent 56%);
                  mask-image: linear-gradient(325deg, #000 0%, rgba(0,0,0,.5) 30%, transparent 56%); }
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
      <main className="mx-auto max-w-[1920px] px-3 pb-6 pt-4 sm:px-[5vw]">
        <section
          ref={heroRef}
          className="relative overflow-hidden rounded-[28px] text-white shadow-[0_40px_90px_-40px_rgba(194,65,12,.65)] ring-1 ring-black/5"
          style={{ minHeight: "max(640px, 36.7vw)", background: "linear-gradient(160deg, #ea580c 0%, #c8470d 50%, #a53a0c 100%)" }}
        >
          {/* the line: a hairline edge and a soft shadow that fades out on the circle's side */}
          <div ref={lineRef} aria-hidden="true" className="absolute" style={{ width: 5000, height: 1, background: "rgba(25,7,2,.4)" }}>
            <div ref={bandRef} className="absolute left-0 w-full" style={{ top: 1, background: "linear-gradient(to bottom, rgba(25,7,2,.15), rgba(25,7,2,0))" }} />
          </div>
          {/* solid circle: keeps one side of the line */}
          <div ref={sphereRef} aria-hidden="true" className="absolute inset-0">
            <div ref={sphereDiscRef} className="jp-sphere"><div className="jp-rim" /><div className="jp-rim-dark" /></div>
          </div>
          {/* granules: keep the other side of the line */}
          <div ref={pelletRef} aria-hidden="true" className="absolute inset-0">
            <canvas ref={canvasRef} className="absolute left-0 top-0" />
          </div>

          <div className="relative z-10 grid gap-10 px-7 py-14 sm:px-14 lg:min-h-[max(640px,36.7vw)] lg:grid-cols-2 lg:items-center lg:py-0 lg:pl-[9%] lg:pr-[9%]">
            <div className="max-w-xl">
              <p className="jp-rise text-[13px] font-medium uppercase tracking-[0.22em] text-orange-100">Clarity in every price</p>
              <h1
                className="jp-rise mt-5 font-semibold leading-[1.04] tracking-tight [text-shadow:0_2px_16px_rgba(60,16,4,.25)]"
                style={{ fontSize: "clamp(2.5rem, 4.4vw, 4.7rem)", animationDelay: ".12s" }}
              >
                Plastic raw material prices
              </h1>
              <p className="jp-rise mt-7 max-w-xl text-[17px] font-light leading-8 text-orange-50 [text-shadow:0_1px_10px_rgba(60,16,4,.35)]" style={{ animationDelay: ".24s" }}>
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

            <ul className="flex flex-col gap-10 lg:w-[69%] lg:justify-self-end">
              {POINTS.map((p, i) => (
                <li
                  key={p}
                  className="jp-rise flex items-center gap-5 text-[19px] font-semibold leading-snug"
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
