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
function paintGranules(canvas, W, H, px, py, r, dpr) {
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // dark bed under the heap, so the gaps between granules are deep like in the reference
  const bed = ctx.createRadialGradient(px, py, 0, px, py, r * 0.66);
  bed.addColorStop(0, "rgba(22,7,2,.3)");
  bed.addColorStop(0.75, "rgba(22,7,2,.26)");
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
  for (let i = 0; i < 980; i++) pts.push(polar(r * 0.62 * Math.sqrt(rand())));           // dense core
  for (let i = 0; i < 270; i++) pts.push(polar(r * (0.55 + 0.33 * Math.pow(rand(), 1.6)))); // thinning edge
  for (let i = 0; i < 28; i++) pts.push(polar(r * (0.95 + 0.28 * Math.pow(rand(), 1.2))));  // loose spill
  pts.sort((m, n) => m[1] - n[1]); // upper ones first, lower ones overlap them

  // Most granules lie on their side: a smooth barrel shaded across its width with a lighter flat end face.
  // Some stand on end and show an oval top with a darker wall. Light comes from the top-left.
  const LX = -0.6, LY = -0.8;
  const litC = ["#d9691f", "#d4621b", "#dd7024", "#cf5c17"];
  const midC = ["#c55612", "#bd5010", "#cb5b15"];
  const darkC = ["#82300a", "#7a2c09", "#8a350b"];
  const capC = ["#e07629", "#da6f24", "#e37d30"];
  const wallC = ["#8e350b", "#852f0a", "#933b0c"];
  const topC = ["#d2601a", "#cc5a15", "#d76720"];
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  for (const [x, y] of pts) {
    const standing = rand() < 0.18;
    const len = r * (0.062 + rand() * 0.012);
    const ang = rand() * Math.PI;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    ctx.save();
    ctx.translate(x, y);

    if (standing) {
      const w = len * 0.72;
      const h = len * 0.6;
      const depth = Math.max(1.2, len * 0.32);
      const wall = pick(wallC);
      ctx.fillStyle = "rgba(14,4,1,.6)"; // crisp contact shadow
      ctx.beginPath();
      ctx.ellipse(depth * 0.5, depth * 1.2, w / 2, h / 2, ang, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 3; k >= 1; k--) {
        ctx.fillStyle = wall;
        ctx.beginPath();
        ctx.ellipse(0, (depth * k) / 3, w / 2, h / 2, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = pick(topC);
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(30,9,2,.35)";
      ctx.lineWidth = Math.max(0.5, r * 0.0035);
      ctx.stroke();
    } else {
      const w = len;
      const h = len * (0.62 + rand() * 0.1);
      const lx = LX * ca + LY * sa; // light direction in the pellet's own frame
      const ly = -LX * sa + LY * ca;
      const ext = (Math.abs(lx) * w + Math.abs(ly) * h) / 2;
      const d = h * 0.14;
      ctx.rotate(ang);

      ctx.fillStyle = "rgba(14,4,1,.6)"; // crisp contact shadow toward the bottom-right
      rrect(ctx, -w / 2 + (d * ca + d * 1.6 * sa), -h / 2 + (-d * sa + d * 1.6 * ca), w, h, h * 0.28);
      ctx.fill();

      const g = ctx.createLinearGradient(lx * ext, ly * ext, -lx * ext, -ly * ext);
      g.addColorStop(0, pick(litC));
      g.addColorStop(0.42, pick(midC));
      g.addColorStop(1, pick(darkC));
      ctx.fillStyle = g;
      rrect(ctx, -w / 2, -h / 2, w, h, h * 0.28);
      ctx.fill();
      ctx.strokeStyle = "rgba(30,9,2,.4)";
      ctx.lineWidth = Math.max(0.5, r * 0.0035);
      ctx.stroke();

      // flat end face: a lighter oval at one end of the barrel
      const sign = rand() < 0.5 ? -1 : 1;
      ctx.fillStyle = pick(capC);
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(sign * (w / 2 - h * 0.17), 0, h * 0.2, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

function drawBall(ctx, px, py, r) {
  ctx.save();
  ctx.shadowColor = "rgba(25,7,2,.35)"; // soft halo on the plane
  ctx.shadowBlur = r * 0.18;
  ctx.fillStyle = "#a9400c";
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const body = ctx.createRadialGradient(px - r * 0.25, py - r * 0.35, r * 0.1, px, py, r * 1.02);
  body.addColorStop(0, "#c6510f");
  body.addColorStop(0.55, "#ae420c");
  body.addColorStop(0.9, "#8f350a");
  body.addColorStop(1, "#7a2b08");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();

  const shade = ctx.createLinearGradient(px - r * 0.5, py - r * 0.5, px + r * 0.8, py + r * 0.9);
  shade.addColorStop(0.45, "rgba(30,9,2,0)");
  shade.addColorStop(1, "rgba(30,9,2,.3)");
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();

  // perimeter, visible on part of the circle only
  const light = ctx.createLinearGradient(px - r, py - r, px, py);
  light.addColorStop(0, "rgba(255,190,140,.38)");
  light.addColorStop(1, "rgba(255,190,140,0)");
  const darkRim = ctx.createLinearGradient(px + r, py + r, px, py);
  darkRim.addColorStop(0, "rgba(25,7,2,.45)");
  darkRim.addColorStop(1, "rgba(25,7,2,0)");
  ctx.lineWidth = Math.max(1.5, r * 0.012);
  ctx.strokeStyle = light;
  ctx.beginPath();
  ctx.arc(px, py, r - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = darkRim;
  ctx.beginPath();
  ctx.arc(px, py, r - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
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
  const canvasRef = useRef(null);

  /* One canvas draws everything each frame: the plane shading, the soft shadow along the line,
     the circle (one side of the line) and the heap of granules (the other side), so nothing flickers.
     The line turns 360 degrees around a fixed pivot (the circle's centre). */
  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const PERIOD = 100000; // ms per full turn
    const START = (-80.5 * Math.PI) / 180;
    let W = 0, H = 0, dpr = 1, px = 0, py = 0, r = 0, heap = null, hs = 0, raf = 0;
    const t0 = performance.now();

    const setup = () => {
      W = hero.clientWidth;
      H = hero.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt(24e6 / Math.max(1, W * H)), 5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      const desk = window.innerWidth >= 1024;
      r = desk ? W * 0.107 : W * 0.2; // circle radius: 10.7% of the hero width, like the reference
      px = desk ? W * 0.502 : W * 0.74;
      py = desk ? H * 0.5 : H * 0.2;
      hs = Math.ceil(r * 2.9);
      heap = document.createElement("canvas"); // the heap is painted once, then only copied each frame
      paintGranules(heap, hs, hs, hs / 2, hs / 2, r, dpr);
    };

    const frame = (now) => {
      const a = START + (reduce ? 0 : ((now - t0) % PERIOD) / PERIOD) * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const nx = -dy, ny = dx;
      const L = Math.max(W, H) * 3;
      const A = [px + dx * L, py + dy * L];
      const B = [px - dx * L, py - dy * L];
      const clipSide = (sg) => {
        ctx.beginPath();
        ctx.moveTo(A[0], A[1]);
        ctx.lineTo(B[0], B[1]);
        ctx.lineTo(B[0] + sg * nx * L, B[1] + sg * ny * L);
        ctx.lineTo(A[0] + sg * nx * L, A[1] + sg * ny * L);
        ctx.closePath();
        ctx.clip();
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // circle side: slightly darker plane, soft shadow along the line, then the circle
      ctx.save();
      clipSide(1);
      ctx.fillStyle = "rgba(22,6,2,.12)";
      ctx.fillRect(0, 0, W, H);
      const band = ctx.createLinearGradient(px, py, px + nx * r * 0.42, py + ny * r * 0.42);
      band.addColorStop(0, "rgba(25,7,2,.2)");
      band.addColorStop(1, "rgba(25,7,2,0)");
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, W, H);
      drawBall(ctx, px, py, r);
      ctx.restore();

      // granule side
      ctx.save();
      clipSide(-1);
      ctx.drawImage(heap, px - hs / 2, py - hs / 2, hs, hs);
      ctx.restore();

      // thin edge of the line
      ctx.strokeStyle = "rgba(25,7,2,.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.stroke();

      if (!reduce) raf = requestAnimationFrame(frame);
    };

    setup();
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(() => {
      setup();
      if (reduce) frame(performance.now());
    });
    ro.observe(hero);
    const onZoom = () => setup();
    window.addEventListener("resize", onZoom);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", onZoom);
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
        .jp-rise { opacity: 0; animation: jp-rise 1s cubic-bezier(.22,1,.36,1) forwards; }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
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
          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0" />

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
