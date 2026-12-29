"use strict";
function boot() {
const T = JSON.parse(document.getElementById("t").textContent);
const $ = (s, r = document) => r.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };

/* Short intro, once per visit */
if (!calm.matches && !store("seen")) {
  store("seen", "1");
  root.classList.add("booting");
  const count = $("#count"), t1 = performance.now();
  const end = () => root.classList.remove("booting");
  const step = now => { const k = Math.min(1, (now - t1) / 900); count.textContent = String(Math.round(k * 100)).padStart(3, "0"); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  $("#boot").addEventListener("click", end);
  setTimeout(end, 1400);
}

/* Theme */
const setTheme = t => { if (t) root.dataset.mode = t; };
try { setTheme(localStorage.getItem("theme")); } catch {}
$("#mode").addEventListener("click", () => {
  const t = root.dataset.mode === "dark" ? "light" : "dark";
  setTheme(t);
  try { localStorage.setItem("theme", t); } catch {}
});

/* Network behind the hero */
const cv = $("#net"), cx = cv.getContext("2d");
const mouse = { x: -999, y: -999 };
$(".hero").addEventListener("pointermove", e => { const b = cv.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
$(".hero").addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
let dots = [], W = 0, H = 0, live = true, loop = 0;
const size = () => {
  W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight;
  dots = Array.from({ length: Math.min(70, W / 18 | 0) }, () => ({ x: Math.random() * W, y: Math.random() * H, a: Math.random() - .5, b: Math.random() - .5 }));
};
const draw = () => {
  loop = 0;
  if (!cv.isConnected) return;
  cx.clearRect(0, 0, W, H);
  for (let i = 0; i < dots.length; i++) {
    const p = dots[i];
    p.x = (p.x + p.a * .35 + W) % W; p.y = (p.y + p.b * .35 + H) % H;
    cx.fillStyle = i % 7 ? "#5f97a0" : "#2fe39b";
    const m = Math.hypot(p.x - mouse.x, p.y - mouse.y);
    if (m < 170) { cx.strokeStyle = `rgba(47,227,155,${1 - m / 170})`; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(mouse.x, mouse.y); cx.stroke(); }
    cx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    for (let j = i + 1; j < dots.length; j++) {
      const q = dots[j], d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 130) { cx.strokeStyle = `rgba(95,151,160,${(1 - d / 130) * .5})`; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); }
    }
  }
  if (live && !calm.matches) loop = requestAnimationFrame(draw);
};
new ResizeObserver(() => { size(); if (!loop) draw(); }).observe(cv);
new IntersectionObserver(([e]) => { live = e.isIntersecting; if (live && !loop) draw(); }).observe(cv);

/* Lens */
const svg = $("#xray"), circles = [$("#lc"), $("#ring")], full = $("#full");
const lens = { x: 250, y: 105, r: 0 }, aim = { x: 250, y: 105, r: 118 };
let touched = false, open = false, seen = true, raf = 0, t0 = performance.now();
const paint = () => circles.forEach(c => { c.setAttribute("cx", lens.x); c.setAttribute("cy", lens.y); c.setAttribute("r", lens.r); });
const tick = now => {
  raf = 0;
  if (!touched && !open) { const t = (now - t0) / 1000; aim.x = 235 + Math.sin(t * .45) * 75; aim.y = 200 - Math.cos(t * .32) * 105; }
  let far = 0;
  for (const k of ["x", "y", "r"]) { const d = aim[k] - lens[k]; far += Math.abs(d); lens[k] += d * .14; }
  paint();
  if (seen && (far > .3 || (!touched && !open))) raf = requestAnimationFrame(tick);
};
const wake = () => {
  if (calm.matches) { Object.assign(lens, aim); paint(); }
  else if (!raf) raf = requestAnimationFrame(tick);
};
const move = e => {
  if (open) return;
  const b = svg.getBoundingClientRect();
  touched = true;
  aim.x = (e.clientX - b.left) / b.width * 440;
  aim.y = (e.clientY - b.top) / b.height * 500;
  wake();
};
svg.addEventListener("pointermove", move);
svg.addEventListener("pointerdown", move);
full.addEventListener("click", () => {
  open = !open;
  aim.r = open ? 720 : 118;
  full.setAttribute("aria-pressed", open);
  full.textContent = open ? T.back : T.full;
  wake();
});
const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
watch.observe(svg);
wake();

/* Progress and current section */
const prog = $("#prog");
window.onscroll = () => { prog.style.transform = `scaleX(${scrollY / Math.max(1, root.scrollHeight - innerHeight)})`; };
window.onscroll();
const here = new IntersectionObserver(es => es.forEach(e => all(`a[href="#${e.target.id}"]`).forEach(a => {
  if (a.closest(".links,.tabbar")) a.toggleAttribute("data-here", e.isIntersecting);
})), { rootMargin: "-40% 0px -59% 0px" });
all(".group,footer").forEach(s => here.observe(s));

/* Changing language keeps the reader's place */
all(".langs a").forEach(a => a.addEventListener("click", () => {
  const s = all("#top,.group,footer").findLast(s => s.getBoundingClientRect().top <= 140);
  store("place", s ? s.id : "");
}));
const place = store("place");
store("place", "");
if (place && place !== "top") document.getElementById(place)?.scrollIntoView({ behavior: "instant" });

/* Certificate filter */
all(".filters button").forEach(b => b.addEventListener("click", () => {
  all(".filters button").forEach(o => o.setAttribute("aria-pressed", o === b));
  all(".certs li").forEach(li => { li.hidden = !!b.dataset.f && li.dataset.k !== b.dataset.f; });
}));

/* Scope gate: same order of checks as internal/scopegate/gate.go */
const TARGETS = [
  { url: "https://api.shop.example", fail: -1 },
  { url: "https://payments.shop.example", fail: 2, code: "host_denied" },
  { url: "https://img.shop.example", fail: 3, code: "cname_out_of_scope" },
  { url: "https://old.shop.example", fail: 4, code: "ip_denied" },
  { url: "http://shop.example", fail: 0, code: "scheme_denied" }
];
let log = [], busy = Promise.resolve();
const body = ({ hash, ...e }) => JSON.stringify(e, Object.keys(e).sort());
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const append = async e => {
  const prev = log.at(-1);
  const entry = { ...e, seq: log.length, prev_hash: prev ? prev.hash : "0".repeat(64) };
  entry.hash = await sha(body(entry));
  log.push(entry);
};
const verify = async () => {
  for (let i = 0; i < log.length; i++)
    if (log[i].hash !== await sha(body(log[i])) || (i && log[i].prev_hash !== log[i - 1].hash)) return i;
  return -1;
};
const drawLog = async () => {
  const bad = await verify(), c = $("#chain");
  c.textContent = bad < 0 ? T.intact.replace("{n}", log.length) : T.broken.replace("{n}", bad);
  c.className = bad < 0 ? "" : "no";
  $("#log").replaceChildren(...log.map((e, i) => {
    const li = el("li", bad >= 0 && i >= bad ? "bad" : "");
    li.append(el("span", "", e.seq), el("code", "", e.host || T.opened), el("span", "", e.event_type === "genesis" ? "genesis" : e.event_type), el("code", "", e.hash.slice(0, 16) + "…"));
    return li;
  }).slice(-5));
  $("#tamper").disabled = bad >= 0 || log.length < 2;
};
const show = t => {
  const v = $("#verdict");
  v.className = t.fail < 0 ? "" : "no";
  v.replaceChildren(t.fail < 0 ? T.allowed : T.denied, el("small", "", (t.fail < 0 ? "" : T.at.replace("{n}", t.fail + 1) + " ") + T.say[TARGETS.indexOf(t)]));
  $("#checks").replaceChildren(...T.checks.map((c, i) => {
    const state = t.fail < 0 || i < t.fail ? 0 : i === t.fail ? 1 : 2;
    const li = el("li", ["", "bad", "skip2"][state]);
    li.append(el("span", "", c), el("span", "", T.state[state]));
    return li;
  }));
  for (const b of $("#targets").children) b.setAttribute("aria-pressed", b.dataset.url === t.url);
};
const entry = t => ({ event_type: t.fail < 0 ? "scope.allow" : "scope.deny", host: new URL(t.url).hostname, reason: t.code || "allowed" });
const queue = fn => { busy = busy.then(fn).then(drawLog).catch(() => { $("#chain").textContent = T.nohash; }); };
const start = async () => { log = []; await append({ event_type: "genesis" }); await append(entry(TARGETS[0])); await append(entry(TARGETS[3])); };
$("#targets").append(...TARGETS.map((t, i) => {
  const b = el("button"); b.type = "button"; b.dataset.url = t.url;
  b.append(el("code", "", t.url), el("span", "", T.why[i]));
  b.addEventListener("click", () => { show(t); queue(() => append(entry(t))); });
  return b;
}));
$("#tamper").addEventListener("click", () => queue(() => {
  const i = log.findLastIndex(e => e.event_type === "scope.deny");
  const e = log[i < 1 ? 1 : i];
  e.event_type = e.event_type === "scope.deny" ? "scope.allow" : "scope.deny";
}));
$("#reset").addEventListener("click", () => queue(start));
show(TARGETS[0]);
queue(start);

/* Light that follows the pointer across cards */
all(".research li,.services li,.grow li,.certs li,.edu,.proj").forEach(c => c.addEventListener("pointermove", e => {
  const b = c.getBoundingClientRect();
  c.style.setProperty("--mx", e.clientX - b.left + "px");
  c.style.setProperty("--my", e.clientY - b.top + "px");
}));

/* Typed command line */
const cmd = $("#cmd");
if (!calm.matches) {
  let w = 0, n = T.cmds[0].length, dir = -1;
  const type = () => {
    if (!cmd.isConnected) return;
    n += dir;
    cmd.textContent = T.cmds[w].slice(0, n);
    let wait = dir > 0 ? 70 : 35;
    if (dir > 0 && n >= T.cmds[w].length) { dir = -1; wait = 1600; }
    else if (dir < 0 && n <= 0) { dir = 1; w = (w + 1) % T.cmds.length; }
    setTimeout(type, wait);
  };
  setTimeout(type, 2600);
}

/* Headings decrypt as they arrive (Latin scripts only, Arabic letters must stay joined) */
if (!calm.matches && root.lang !== "ar") {
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const h = e.target, text = h.textContent, t1 = performance.now();
    h.setAttribute("aria-label", text);
    const step = now => {
      const done = Math.floor((now - t1) / 700 * text.length);
      h.textContent = [...text].map((c, i) => i < done || c === " " ? c : "01<>/#$_"[Math.random() * 8 | 0]).join("");
      if (done < text.length) requestAnimationFrame(step); else h.textContent = text;
    };
    requestAnimationFrame(step);
  }));
  all("main h2,footer h2").forEach(h => seen.observe(h));
}

/* Contact form */
const form = $("#cf");
/* open the connection while the visitor is still typing */
form.addEventListener("focusin", () => {
  const l = document.createElement("link");
  l.rel = "preconnect"; l.href = "https://formsubmit.co"; l.crossOrigin = "anonymous";
  document.head.append(l);
}, { once: true });
form.addEventListener("submit", async e => {
  e.preventDefault();
  const state = $("#f-state"), btn = form.querySelector("button"), label = btn.dataset.label || (btn.dataset.label = btn.textContent);
  const show = (s, text) => { btn.dataset.s = s; btn.textContent = text; };
  btn.disabled = true; show("busy", T.sending); state.className = "wide"; state.textContent = "";
  const slow = setTimeout(() => { state.textContent = T.slow; }, 3500);
  try {
    const r = await fetch("https://formsubmit.co/ajax/" + $("#mail").textContent, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
    const j = await r.json();
    if (!r.ok || String(j.success) !== "true") throw new Error();
    form.reset(); show("done", "✓ " + T.done); state.textContent = T.sent; state.className = "wide ok";
    setTimeout(() => { if (btn.dataset.s === "done") { show("", label); btn.disabled = false; } }, 3000);
  } catch { show("", label); btn.disabled = false; state.textContent = T.failed; state.className = "wide no"; }
  clearTimeout(slow);
});

/* Contact */
$("#copy").addEventListener("click", async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText($("#mail").textContent); b.textContent = T.copied; }
  catch { getSelection().selectAllChildren($("#mail")); b.textContent = T.selected; }
  setTimeout(() => { b.textContent = T.copy; }, 1800);
});
}
boot();
