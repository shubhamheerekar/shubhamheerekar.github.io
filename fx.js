// Click transitions, the 3D attack model and card tilt. Plain canvas, no libraries.
(() => {
// With Reduce Motion on, visitors get a calm version: drawings appear in place, with no spinning or zooming.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let still = reduce;
try { if (localStorage.motion === 'full') still = false; } catch {}
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - (1 - t) ** 3;
const GO = '#3ddc84', BAD = '#ff8374', SOFT = '#a3b8ac', MONO = '14px "JetBrains Mono",monospace';

function fit(c) {
  const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w, h];
}
// Turn a 3D point by yaw and pitch, then project it with perspective.
function project([x, y, z], yaw, pitch, scale, w, h, cam = 6) {
  const a = x * Math.cos(yaw) + z * Math.sin(yaw), b = z * Math.cos(yaw) - x * Math.sin(yaw);
  const c = y * Math.cos(pitch) - b * Math.sin(pitch), d = b * Math.cos(pitch) + y * Math.sin(pitch);
  const k = cam / (cam + d);
  return [w / 2 + a * k * scale, h / 2 - c * k * scale, k];
}
function decode(el) {
  if (still || !el || el.children.length) return;
  const text = el.getAttribute('aria-label') || el.textContent, set = '01<>/{}[]#$%&*+=', t0 = performance.now();
  el.setAttribute('aria-label', text);
  (function step(now) {
    const n = Math.floor((now - t0) / 550 * text.length);
    el.textContent = n >= text.length ? text : [...text].map((c, i) => i < n || c === ' ' ? c : set[Math.random() * set.length | 0]).join('');
    if (n < text.length) requestAnimationFrame(step); else el.removeAttribute('aria-label');
  })(t0);
}

// One line drawing per destination, given depth when it is drawn.
const arc = (x, y, r, a, b, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const P = Math.PI, ICON = {
  home: [box(-1.2, -.9, 2.4, 1.8), [[-.8, .4], [-.35, 0], [-.8, -.4]], [[-.1, -.4], [.6, -.4]]],
  cases: [arc(-.25, .25, .75, 0, 2 * P), [[.3, -.3], [1.05, -1.05]]],
  projects: [[[-.55, .8], [-1.25, 0], [-.55, -.8]], [[.55, .8], [1.25, 0], [.55, -.8]], [[.25, .9], [-.25, -.9]]],
  experience: [box(-.6, -1.1, 1.2, 2.2), ...[.55, .05, -.45].flatMap(y => [box(-.38, y, .28, .28), box(.1, y, .28, .28)])],
  contact: [box(-1.2, -.8, 2.4, 1.6), [[-1.2, .8], [0, -.15], [1.2, .8]]],
  account: [arc(-.75, 0, .45, 0, 2 * P), [[-.3, 0], [1.2, 0], [1.2, -.4]], [[.8, 0], [.8, -.32]]],
  phishing: [arc(.35, 1, .18, 0, 2 * P, 14), [[.35, .82], [.35, -.35], ...arc(-.2, -.35, .55, 0, -P), [-.75, .15], [-.45, -.15]]],
  iso: [[[0, 1.15], [.95, .75], [.85, -.25], [0, -1.15], [-.85, -.25], [-.95, .75], [0, 1.15]], [[-.42, 0], [-.1, -.35], [.48, .4]]]
};
let busy = false;
function fly(name, label, done) {
  if (busy) return; busy = true;
  const o = document.createElement('div'); o.className = 'fly'; o.setAttribute('aria-hidden', 'true');
  o.innerHTML = '<canvas></canvas><p></p>'; document.body.append(o);
  const c = o.firstChild, say = o.lastChild, lines = ICON[name], pts = [], calm = still, MS = calm ? 900 : 1150, t0 = performance.now();
  say.textContent = '$ open ' + label; decode(say);
  if (!calm) for (const l of lines) for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .07));
    for (let j = 0; j < n; j++) for (const z of [-.22, .22]) {
      const q = Math.random() * 2 * P, r = 2 + Math.random() * 4;
      pts.push([[a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, z], [r * Math.cos(q), r * Math.sin(q), Math.random() * 14 - 4], Math.random() * .16]);
    }
  }
  let over = false;
  const end = () => { if (over) return; over = true; removeEventListener('keydown', end); done(); };
  o.onclick = end; addEventListener('keydown', end); setTimeout(end, MS + 250);
  (function frame(now) {
    if (!o.isConnected) return;
    const t = Math.min(1, (now - t0) / MS), [g, w, h] = fit(c), out = Math.max(0, (t - .78) / .22);
    const yaw = calm ? -.35 : -2 + 1.75 * ease(t / .8), s = Math.min(w, h) * .24 * (calm ? 1 : 1 + out * out * 9), at = p => project(p, yaw, .28, s, w, h);
    g.globalAlpha = 1 - out; g.fillStyle = GO;
    for (const [end, start, wait] of pts) {
      const m = ease((t - wait) / .5), [x, y, k] = at(end.map((v, i) => start[i] + (v - start[i]) * m)), r = Math.min(7, 3 * k);
      if (k > 0) g.fillRect(x - r / 2, y - r / 2, r, r);
    }
    g.globalAlpha = (calm ? 1 : Math.max(0, Math.min(1, (t - .45) / .2))) * (1 - out); g.strokeStyle = GO; g.lineWidth = 2; g.beginPath();
    for (const l of lines) for (const z of [-.22, .22]) l.slice(0, calm ? Math.ceil(l.length * ease(t / .6)) : l.length).forEach((p, i) => { const [x, y] = at([...p, z]); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    if (!calm || t > .5) for (const l of lines) if (l.length < 12) for (const p of l) { g.moveTo(...at([...p, -.22]).slice(0, 2)); g.lineTo(...at([...p, .22]).slice(0, 2)); }
    g.stroke(); say.style.opacity = 1 - out;
    if (t < 1) requestAnimationFrame(frame); else end();
  })(t0);
}
const clear = () => { all('.fly').forEach(o => o.remove()); busy = false; };
addEventListener('pageshow', e => { if (e.persisted) clear(); });

document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target) return;
  const u = new URL(a.href);
  if (u.origin !== location.origin || !u.protocol.startsWith('http')) return;
  const file = p => p.split('/').pop() || 'index.html', id = u.hash.slice(1), f = file(u.pathname);
  const name = f.includes('account') ? 'account' : f.includes('phishing') ? 'phishing' : f.includes('iso') ? 'iso' : ICON[id] ? id : 'home';
  e.preventDefault();
  fly(name, id || f.replace('.html', ''), () => {
    if (f !== file(location.pathname)) { try { sessionStorage.fx = '1'; } catch {} location.href = u.href; setTimeout(clear, 4000); return; }
    clear();
    const to = id && document.getElementById(id);
    if (to) to.scrollIntoView(); else scrollTo(0, 0);
    decode(to ? (to.tagName === 'H2' ? to : to.querySelector('h2')) : $('h1'));
  });
});
// The address never keeps a #section, so a copied link always opens at the top. Links inside the site still land on their section.
let inside = document.referrer.startsWith(location.origin + '/');
try { if (sessionStorage.fx) { delete sessionStorage.fx; inside = true; decode((location.hash && $(location.hash)) || $('h1')); } } catch {}
const visit = (performance.getEntriesByType('navigation')[0] || {}).type;
if (visit !== 'back_forward') {
  const to = inside && visit !== 'reload' && location.hash && $(location.hash);
  const place = () => { if (to) to.scrollIntoView(); else scrollTo(0, 0); };
  history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  place();
  addEventListener('load', () => { place(); setTimeout(() => { history.scrollRestoration = 'auto'; }, 300); });
}

// Cards lean towards the pointer.
if (!still && matchMedia('(hover: hover)').matches) all('.card').forEach(c => {
  c.onpointermove = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(700px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg)`; };
  c.onpointerleave = () => c.style.transform = '';
});

// The account compromise case as a model you can turn.
const map = $('#map');
if (map) {
  const A = [-2.3, .75, -.5], B = [-2.3, -.85, .6], HALE = [.1, 0, 0];
  const others = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].map(([y, z]) => [.1, y * .85, z * .95]);
  const back = [['Inbox rule', [2.2, .95, -.4]], ['App access', [2.3, 0, .5]], ['MFA device', [2.2, -.95, -.3]]];
  const STEPS = [
    ['One address tries nine accounts, once each. Eight fail.', -.5],
    ['m.hale lets them in. The older mail connection never asked for MFA.', -.25],
    ['A second address signs in as m.hale through a browser.', .3],
    ['An inbox rule hides invoices. An app and a new MFA device give them lasting access.', .45],
    ['Sessions ended, password reset, and the rule, app and device removed. Every route is closed.', .3]
  ];
  const btns = all('.steps3 button:not(#play)'), text = $('#mapsay');
  let step = 0, t0 = -1e4, yaw = still ? .3 : STEPS[0][1], pitch = .25, from = yaw, to = yaw, playing = 0, raf = 0, drag = null;
  const draw = now => {
    raf = 0;
    const [g, w, h] = fit(map), t = Math.max(0, Math.min(1, (now - t0) / 1300)), s = Math.min(w / 6.2, h / 3.7), wide = Math.max(1, Math.min(1.35, w / h / 1.6));
    if (!drag && from !== to) { yaw = from + (to - from) * ease(t); if (t >= 1) from = to; }
    const at = p => project([p[0] * wide, p[1], p[2]], yaw, pitch, s, w, h, 11), shut = step === 4;
    const line = (a, b, k, col, thick = 1.5) => {
      if (k <= 0) return; const e = b.map((v, i) => a[i] + (v - a[i]) * Math.min(1, k)), [x, y] = at(a), [X, Y] = at(e);
      g.strokeStyle = col; g.lineWidth = thick; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
      if (k < 1) { g.fillStyle = col; g.fillRect(X - 4, Y - 4, 8, 8); }
    };
    const dot = (p, r, col, name, under) => {
      const [x, y, k] = at(p); g.fillStyle = '#0e1b15'; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); g.stroke();
      if (name) { g.font = MONO; const n = g.measureText(name).width, X = Math.max(4, Math.min(w - n - 4, x - n / 2)), Y = under ? y + r * k + 18 : y - r * k - 8; g.fillStyle = '#0e1b15'; g.fillRect(X - 3, Y - 13, n + 6, 18); g.fillStyle = col; g.fillText(name, X, Y); }
    };
    const fade = shut ? 1 - ease(t) : 1; g.globalAlpha = fade;
    if (step < 2 || shut) others.forEach((p, i) => line(A, p, step ? 1 : t * 2.2 - i * .14, 'rgba(163,184,172,.45)', 1));
    if (step >= 1) line(A, HALE, step === 1 ? t * 1.6 : 1, BAD, 2.5);
    if (step >= 2) line(B, HALE, step === 2 ? t * 1.4 : 1, BAD, 2.5);
    if (step >= 3) back.forEach(([, p], i) => line(HALE, p, step === 3 ? t * 2 - i * .4 : 1, BAD, 2.5));
    if (step >= 3) back.forEach(([n, p], i) => { g.globalAlpha = fade * (step === 3 ? ease(t * 2 - i * .4) : 1); dot(p, 9, BAD, n); });
    g.globalAlpha = 1;
    others.forEach(p => dot(p, 6, SOFT));
    dot(A, 10, shut ? SOFT : BAD, '198.51.100.24');
    if (step >= 2) dot(B, 10, shut ? SOFT : BAD, '203.0.113.80', true);
    dot(HALE, 13, shut ? GO : step ? BAD : SOFT, 'm.hale', true);
    if (t < 1) paint();
  };
  const paint = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const go = n => { step = n; t0 = performance.now(); from = yaw; to = still ? yaw : STEPS[n][1]; text.textContent = STEPS[n][0]; btns.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); paint(); };
  const stop = () => { clearInterval(playing); playing = 0; $('#play').textContent = 'Play the attack'; };
  btns.forEach((b, i) => b.onclick = () => { stop(); go(i); });
  $('#play').onclick = () => { if (playing) return stop(); map.scrollIntoView({ block: 'nearest' }); go(0); $('#play').textContent = 'Stop'; playing = setInterval(() => { go(step + 1); if (step === 4) stop(); }, 3200); };
  map.onpointerdown = e => { drag = [e.clientX, e.clientY, yaw, pitch]; from = to; map.setPointerCapture(e.pointerId); };
  map.onpointermove = e => { if (!drag) return; yaw = drag[2] + (e.clientX - drag[0]) / 140; pitch = Math.max(-.7, Math.min(1, drag[3] + (e.clientY - drag[1]) / 200)); paint(); };
  map.onpointerup = map.onpointercancel = () => { drag = null; from = to = yaw; };
  map.onkeydown = e => { const d = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (!d) return; e.preventDefault(); from = to = yaw += d[0]; pitch = Math.max(-.7, Math.min(1, pitch + d[1])); paint(); };
  if (reduce) {
    const p = document.createElement('p'), b = document.createElement('button');
    const name = () => { p.firstChild.data = still ? 'Your device has Reduce Motion on, so animations are calm. ' : 'Full 3D animation is on. '; b.textContent = still ? 'Turn on full 3D' : 'Go back to calm'; };
    b.type = 'button'; b.id = 'motion'; b.style.cssText = 'display:block;margin-top:10px;min-height:44px;padding:0 14px;border:1px solid var(--go);background:none;color:var(--go);font:14px var(--mono);cursor:pointer';
    b.onclick = () => { still = !still; try { localStorage.motion = still ? 'calm' : 'full'; } catch {} name(); stop(); go(0); };
    p.append('', b); name(); map.parentNode.before(p);
  }
  new ResizeObserver(paint).observe(map);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); go(0); } }, { threshold: .5 }).observe(map);
}
})();
