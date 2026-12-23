// Intro: a tunnel of scrambled text built from this site's own headings.
// Lines arrive as noise and decode as they pass the camera. Enter flies through into the page.
// Shown once per visit, never when a link points into the page (index.html#cases).
// With Reduce Motion on, the tunnel holds still and Enter simply fades.
(() => {
const root = document.documentElement, box = document.getElementById('intro');
if (!box || !root.classList.contains('intro')) { box && box.remove(); return; }

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let still = reduce;
try { if (localStorage.motion === 'full') still = false; } catch {}

const c = box.querySelector('canvas'), g = c.getContext('2d');
const nameEl = box.querySelector('h1'), subEl = box.querySelector('.sub'), go = box.querySelector('.go');
const NOISE = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=<>/\\|{}[]~^';
const rnd = s => s[Math.random() * s.length | 0];
const GREEN = [61, 220, 132], AMBER = [242, 193, 78], RED = [255, 131, 116];

// Words for the tunnel: the page's own headings, plus log lines from the case studies.
const page = [...document.querySelectorAll('main h2, main h3, .tag, .job h3')]
  .map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(t => t && t.length < 70);
const logs = ['02:10 198.51.100.24 spray begins', '02:15 m.hale IMAP mfa=no ok', '02:31 inbox rule: invoice > RSS Feeds',
  '02:40 consent: Mail.Read offline_access', '02:47 new MFA device', 'SigninLogs | summarize by IPAddress',
  'ResultType == "50126"', 'nessus: 300 assets / monthly', 'defender: 400+ endpoints', 'sha256 3f9a..c1e0 quarantined',
  'SPF=pass DMARC=fail', 'while (logs != story) ask("why?");', 'ISO 27001:2022 A.8.13 backup', 'CVSS 9.8 internet-facing'];
const words = [...new Set([...page, ...logs])];

let W = 0, H = 0, D = 1, lines = [];
function size() {
  D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  c.width = W * D; c.height = H * D; c.style.width = W + 'px'; c.style.height = H + 'px';
  const n = Math.round(Math.min(90, Math.max(40, W * H / 14000)));
  while (lines.length < n) lines.push(line(Math.random()));
  lines.length = n;
}
const DEPTH = 14;
function line(depth) {
  const text = words[Math.random() * words.length | 0].toUpperCase();
  return { text, show: [...text].map(ch => ch === ' ' || still ? ch : rnd(NOISE)), a: Math.random() * Math.PI * 2,
           r: 1.5 + Math.random() * 1.8, z: 1 + depth * DEPTH, hue: Math.random() < 0.12 ? (Math.random() < 0.5 ? AMBER : RED) : GREEN };
}

// Camera: drifts on its own, follows the pointer, and can be dragged.
let yaw = 0, pitch = 0, tyaw = 0, tpitch = 0, spin = 0, speed = 1.4, boost = 0, leaving = 0, t0 = performance.now(), last = t0;
let drag = null;
box.addEventListener('pointermove', e => {
  if (drag) { spin += (e.clientX - drag) * 0.004; drag = e.clientX; }
  tyaw = (e.clientX / W - 0.5) * 0.5; tpitch = (e.clientY / H - 0.5) * 0.35;
});
box.addEventListener('pointerdown', e => { if (e.target === c) { drag = e.clientX; c.setPointerCapture(e.pointerId); } });
box.addEventListener('pointerup', () => { drag = null; });
box.addEventListener('wheel', e => { boost = Math.min(6, boost + Math.abs(e.deltaY) * 0.01); }, { passive: true });

function draw(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  yaw += (tyaw - yaw) * 0.05; pitch += (tpitch - pitch) * 0.05; spin += 0.04 * dt;
  boost *= 0.95;
  const v = still ? 0 : (speed + boost + leaving * 40) * dt;
  g.setTransform(D, 0, 0, D, 0, 0);
  g.fillStyle = 'rgba(8,17,13,' + (still ? 1 : 0.55) + ')'; g.fillRect(0, 0, W, H);
  const cx = W / 2 - yaw * W * 0.6, cy = H / 2 - pitch * H * 0.6, f = Math.min(W, H) * 0.9;
  g.textBaseline = 'middle';
  lines.sort((p, q) => q.z - p.z);
  for (const L of lines) {
    L.z -= v;
    if (L.z < 0.35) Object.assign(L, line(1));
    const a = L.a + spin, k = f / L.z;
    const x = cx + Math.cos(a) * L.r * k, y = cy + Math.sin(a) * L.r * k * 0.8;
    const px = Math.max(7, Math.min(W < 600 ? 18 : 26, 0.36 * k));
    if (x < -600 || x > W + 600 || y < -80 || y > H + 80) continue;
    // Far away it is noise; close up the real words come through, letter by letter.
    const clear = still ? 1 : Math.max(0, Math.min(1, (7 - L.z) / 5));
    for (let i = 0; i < L.show.length; i++) {
      const ch = L.text[i];
      if (ch === ' ') continue;
      if (Math.random() < clear * 0.25) L.show[i] = ch;
      else if (Math.random() < 0.12 * (1 - clear)) L.show[i] = rnd(NOISE);
    }
    g.font = `700 ${px}px "Unbounded", "JetBrains Mono", sans-serif`;
    const half = g.measureText(L.text).width / 2;
    // Keep the middle quiet, so the name reads.
    const mid = x + half > W * 0.08 && x - half < W * 0.92 && Math.abs(y - H / 2) < Math.max(H * 0.17, 130) ? 0.08 : 1;
    const fade = mid * Math.min(1, (DEPTH + 1 - L.z) / 4) * Math.min(1, (L.z - 0.35) * 2);
    const [r, gg, b] = L.hue;
    g.fillStyle = `rgba(${r},${gg},${b},${(0.12 + 0.75 * clear) * fade})`;
    g.fillText(L.show.join(''), x - half, y);
  }
  if (!still && !document.hidden) raf = requestAnimationFrame(draw);
}
let raf = 0;

// The name and the line under it decode once, like the rest of the site.
function decode(el, delay) {
  const text = el.dataset.text; let n = 0;
  if (still) { el.textContent = text; return; }
  el.textContent = text.replace(/\S/g, () => rnd(NOISE));
  setTimeout(function step() {
    n += 1;
    el.textContent = [...text].map((ch, i) => i < n || ch === ' ' ? ch : rnd(NOISE)).join('');
    if (n < text.length) setTimeout(step, 30);
  }, delay);
}

function enter() {
  if (leaving) return;
  try { sessionStorage.seenIntro = '1'; } catch {}
  const done = () => {
    cancelAnimationFrame(raf); box.remove(); root.classList.remove('intro');
    scrollTo(0, 0); const h = document.querySelector('main h1'); h && h.focus({ preventScroll: true });
  };
  if (still) { box.classList.add('out'); setTimeout(done, 300); return; }
  leaving = 1; box.classList.add('warp'); setTimeout(() => box.classList.add('out'), 650); setTimeout(done, 1100);
}
go.addEventListener('click', enter);
box.querySelector('.skip').addEventListener('click', enter);
addEventListener('keydown', e => { if (e.key === 'Escape' || (e.key === 'Enter' && document.activeElement === document.body)) enter(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !still && box.isConnected) { last = performance.now(); raf = requestAnimationFrame(draw); } });
addEventListener('resize', () => { size(); if (still) draw(performance.now()); });

const start = () => {
  size(); g.fillStyle = '#08110d'; g.fillRect(0, 0, W, H);
  if (still) draw(performance.now());
  decode(nameEl, 250); subEl.querySelectorAll('[data-text]').forEach((e, i) => decode(e, 900 + i * 250));
  setTimeout(() => go.classList.add('on'), still ? 0 : 1500);
  go.focus({ preventScroll: true });
  if (!still) { last = performance.now(); raf = requestAnimationFrame(draw); }
};
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 20px "Unbounded"'), document.fonts.load('900 20px "Unbounded"')]).catch(() => {}) : Promise.resolve()).then(start);
})();
