// Motion for dokhaneh ("Why two homes" band): each release is copied byte-for-byte to two homes whose sha256 digests must match; hover a home to inspect its digest, click to take one home down and watch the other keep serving the verified copy.
(() => {
  const sec = document.querySelector('section.band'); // the hero already has its own canvas (fx.js), so this lives in the band below it
  if (!sec) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  sec.style.position = 'relative';
  sec.style.isolation = 'isolate';
  sec.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, cs = null, rtl = false;
  const color = (name, fb) => cs.getPropertyValue(name).trim() || fb;
  const X = f => (rtl ? 1 - f : f) * w;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = sec.clientWidth; h = sec.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    frame();
  }

  // --- subject-specific state and drawing ---
  const homes = [{ name: 'github', fy: 0.28, d: '', v: 0, down: 0, flash: 0 }, { name: 'arvancloud', fy: 0.72, d: '', v: 0, down: 0, flash: 0 }];
  const copies = [];
  let tick = 0, ver = 0;
  const hex = () => Array.from({ length: 16 }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('');
  const geo = i => ({ sx: X(0.62), sy: h * 0.5, hx: X(0.9), hy: h * homes[i].fy });
  const bez = (a, b, c, q) => (1 - q) * (1 - q) * a + 2 * (1 - q) * q * b + q * q * c;

  function step() {
    if (tick++ % 170 === 0) { ver++; const d = hex(); copies.push({ i: 0, p: 0, d, v: ver }, { i: 1, p: 0, d, v: ver }); }
    for (let k = copies.length - 1; k >= 0; k--) {
      const c = copies[k], hm = homes[c.i];
      if (c.dead) { if (++c.dead > 30) copies.splice(k, 1); continue; }
      c.p += 0.007;
      if (hm.down && c.p > 0.6) c.dead = 1; // an unreachable home never receives this copy
      else if (c.p >= 1) { hm.d = c.d; hm.v = c.v; hm.flash = 30; copies.splice(k, 1); }
    }
    for (const hm of homes) { if (hm.down) hm.down--; if (hm.flash) hm.flash--; }
  }

  function draw() {
    const line = color('--tq2', '#c2603c'), pkg = color('--gold', '#d9a23a'), ok = color('--ok', '#13895c'), bad = color('--terra', '#c4553a'), ink = color('--band-fg', '#0b1230');
    const s = Math.max(12, Math.min(h * 0.06, 22)), g = geo(0);
    ctx.font = '10px ui-monospace, Menlo, Consolas, monospace'; ctx.textAlign = 'center'; ctx.direction = 'ltr'; ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.24; ctx.fillStyle = pkg; ctx.fillRect(g.sx - s * 0.6, g.sy - s * 0.6, s * 1.2, s * 1.2);
    ctx.globalAlpha = 0.3; ctx.fillStyle = ink; ctx.fillText('release v1.' + ver, g.sx, g.sy + s + 4);
    homes.forEach((hm, i) => {
      const { sx, sy, hx, hy } = geo(i), cx = (sx + hx) / 2, hot = pointer.inside && Math.hypot(pointer.x - hx, pointer.y - hy) < 110;
      ctx.globalAlpha = 0.18; ctx.strokeStyle = hm.down ? bad : line; ctx.setLineDash(hm.down ? [4, 5] : []);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, hy, hx, hy); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = hot ? 0.42 : 0.22 + hm.flash / 120; ctx.fillStyle = hm.down ? bad : line;
      ctx.beginPath(); ctx.moveTo(hx - s, hy); ctx.lineTo(hx, hy - s); ctx.lineTo(hx + s, hy); ctx.lineTo(hx + s * 0.75, hy);
      ctx.lineTo(hx + s * 0.75, hy + s * 0.9); ctx.lineTo(hx - s * 0.75, hy + s * 0.9); ctx.lineTo(hx - s * 0.75, hy); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = hot ? 0.6 : 0.3; ctx.fillStyle = hm.down ? bad : ink;
      ctx.fillText(hm.down ? hm.name + ' ✖ down' : hm.name, hx, hy - s - 6);
      const tx = Math.min(Math.max(hx, 110), w - 110); // keep the long hover text inside the section
      ctx.fillText(hot ? 'sha256:' + hm.d + ' v1.' + hm.v : hm.d.slice(0, 8), hot ? tx : hx, hy + s + 12);
    });
    for (const c of copies) {
      const { sx, sy, hx, hy } = geo(c.i), q = Math.min(c.p, 1), cx = (sx + hx) / 2;
      ctx.globalAlpha = c.dead ? 0.45 * (1 - c.dead / 30) : 0.34; ctx.fillStyle = c.dead ? bad : pkg;
      ctx.fillRect(bez(sx, cx, hx, q) - 4, bez(sy, hy, hy, q) - 4 + (c.dead || 0), 8, 8);
    }
    const [a, b] = homes, match = a.d && a.d === b.d && !a.down && !b.down;
    ctx.globalAlpha = 0.34; ctx.fillStyle = match ? ok : bad;
    ctx.fillText(match ? '= same sha256' : a.down || b.down ? 'fallback → ' + (a.down ? b : a).name + ' ✓' : 'stale copy', X(0.9), h * 0.5 + 4);
  }

  function frame() {
    cs = getComputedStyle(document.documentElement); rtl = getComputedStyle(sec).direction === 'rtl';
    ctx.clearRect(0, 0, w, h); draw(); ctx.globalAlpha = 1;
  }
  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    step(); frame();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const at = e => { const r = sec.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };

  sec.addEventListener('pointermove', e => { at(e); pointer.inside = true; });
  sec.addEventListener('pointerleave', () => { pointer.inside = false; });
  sec.addEventListener('pointerdown', e => {
    at(e); homes[pointer.y < h * 0.5 ? 0 : 1].down = 260;
    if (reduced.matches) { for (let i = 0; i < 120; i++) step(); frame(); }
  });
  new ResizeObserver(resize).observe(sec);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(sec);
  new MutationObserver(() => { if (reduced.matches) frame(); }).observe(document.documentElement, { attributes: true }); // theme / dir toggles
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { frame(); start(); });
  for (let i = 0; i < 250; i++) step(); // warm up: homes already match and the next release is in flight
  resize(); start();
})();
