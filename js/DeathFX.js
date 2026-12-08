'use strict';
// WALROSS WALD – DeathFX: brutale Todesszenen (3 Varianten), Blut auf der „Linse“, Spritzer, Blutlache + bleibende Blutflecken pro Stockwerk.
(function () {
  const K = KG, T = THREE;
  const D = { dur: 4.7, v: 0 };
  K.Gore = D;
  let cv = null, cx = null, drips = [], parts = [], pool = null, ev = {}, base = null;
  const R = (a, b) => a + Math.random() * (b - a);
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const CAUSE = ['Es hat dich gepackt und zugebissen.', 'Es hat dich zu Boden gerissen.', 'Es hat dich durch den Flur geschleift.'];

  // ---------- Bildschirm-Blut ----------
  function canvas() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'gore';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:18;opacity:1;transition:opacity .6s';
    document.body.appendChild(cv); cx = cv.getContext('2d');
  }
  function size() { const s = 0.5, w = Math.max(320, Math.round(innerWidth * s)), h = Math.max(240, Math.round(innerHeight * s)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function blob(x, y, r, a) {
    const g = cx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(70,0,0,' + a + ')'); g.addColorStop(0.65, 'rgba(120,4,6,' + a * 0.92 + ')'); g.addColorStop(1, 'rgba(150,10,10,0)');
    cx.fillStyle = g; cx.beginPath();
    const n = 9; for (let i = 0; i <= n; i++) { const an = (i / n) * Math.PI * 2, rr = r * R(0.7, 1.05); const px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr; i ? cx.lineTo(px, py) : cx.moveTo(px, py); }
    cx.fill();
  }
  D.splat = (n, big, cy) => {
    canvas(); size(); const W = cv.width, H = cv.height, s = Math.min(W, H) / 400;
    for (let i = 0; i < n; i++) {
      const x = R(0.05, 0.95) * W, y = (cy !== undefined ? cy + R(-0.3, 0.3) : R(0.05, 0.9)) * H, r = R(10, 42) * s * (big || 1);
      blob(x, y, r, R(0.75, 0.95));
      const m = 4 + (Math.random() * 8 | 0); for (let j = 0; j < m; j++) { const an = R(0, 6.28), d = r * R(1.1, 2.6); cx.fillStyle = 'rgba(110,0,0,' + R(0.6, 0.95) + ')'; cx.beginPath(); cx.arc(x + Math.cos(an) * d, y + Math.sin(an) * d, r * R(0.04, 0.16), 0, 6.28); cx.fill(); }
      const k = 1 + (Math.random() * 3 | 0); for (let j = 0; j < k; j++) drips.push({ x: x + R(-0.6, 0.6) * r, y: y + r * 0.6, w: r * R(0.08, 0.2), v: R(25, 70) * s, left: R(60, 260) * s });
    }
  };
  function updDrips(dt) {
    if (!cx || !drips.length) return;
    for (const d of drips) { if (d.left <= 0) continue; const st = Math.min(d.left, d.v * dt); d.left -= st; d.v *= 0.995; d.w *= 0.9985;
      cx.fillStyle = 'rgba(105,0,0,.9)'; for (let y = 0; y < st; y += 1.5) { cx.beginPath(); cx.arc(d.x + Math.sin((d.y + y) * 0.05) * 0.4, d.y + y, d.w, 0, 6.28); cx.fill(); } d.y += st; }
    drips = drips.filter((d) => d.left > 0);
  }

  // ---------- 3D-Spritzer ----------
  let pGeo = null, pMat = null;
  D.spray = (from, dir, n, spd) => {
    if (!pGeo) { pGeo = new T.SphereGeometry(0.012, 5, 4); pMat = new T.MeshBasicMaterial({ color: 0x6a0004 }); }
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(pGeo, pMat); m.position.copy(from); const sc = R(0.6, 1.8); m.scale.set(sc, sc, sc);
      const v = dir.clone().multiplyScalar(R(0.5, 1) * (spd || 3)); v.x += R(-1.6, 1.6); v.y += R(-0.4, 2.4); v.z += R(-1.6, 1.6);
      K.scene.add(m); parts.push({ m, v, t: 0 });
    }
  };
  function updParts(dt) {
    for (const p of parts) { if (p.rest) continue; p.v.y -= 9.8 * dt; p.m.position.addScaledVector(p.v, dt); p.t += dt;
      if (p.m.position.y < 0.012) { p.m.position.y = 0.012; p.m.scale.set(p.m.scale.x * 2.2, 0.08, p.m.scale.z * 2.2); p.rest = true; } }
  }

  // ---------- Blutlache / bleibende Flecken ----------
  let decTex = null, decMat = null;
  function tex() {
    if (decTex) return;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const x = 128 + R(-60, 60) * (i ? 1 : 0), y = 128 + R(-60, 60) * (i ? 1 : 0), r = i ? R(8, 40) : 70; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(60,0,2,.95)'); gr.addColorStop(0.8, 'rgba(85,2,4,.9)'); gr.addColorStop(1, 'rgba(90,4,4,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(70,0,2,.9)'; g.beginPath(); g.arc(128 + R(-118, 118), 128 + R(-118, 118), R(1, 5), 0, 6.28); g.fill(); }
    decTex = new T.CanvasTexture(c);
    decMat = new T.MeshStandardMaterial({ map: decTex, transparent: true, depthWrite: false, roughness: 0.15, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  function decal(x, z, s, r, parent) {
    tex(); const m = new T.Mesh(new T.PlaneGeometry(1, 1), decMat); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 0.011, z); m.scale.set(s, s, 1); m.renderOrder = 2;
    (parent || K.scene).add(m); return m;
  }
  function remember(x, z, s) { const G = K.Game; if (!G) return; G.blood = G.blood || {}; const a = (G.blood[G.level] = G.blood[G.level] || []); a.push({ x, z, s, r: R(0, 6.28) }); if (a.length > 40) a.shift(); }
  D.restore = (n, L) => { const G = K.Game; const a = G && G.blood && G.blood[n]; if (!a) return; for (const b of a) decal(b.x, b.z, b.s, b.r, L.group); };

  // ---------- Ablauf ----------
  D.start = (G, P) => {
    canvas(); size(); cx.clearRect(0, 0, cv.width, cv.height); cv.style.opacity = '1'; drips = []; ev = {};
    D.v = Math.random() * 3 | 0; D.cause = CAUSE[D.v];
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    base = { x: P.x, z: P.z, fx, fz, mx: G.monster.position.x, mz: G.monster.position.z, roll: 0, trail: 0, max: 0 };
    for (const m of [2, 1.5, 1, 0.5]) { let ok = true; try { ok = K.Col.los(P.x, P.z, P.x + fx * (m + 1.9), P.z + fz * (m + 1.9), true) !== false; } catch (e) {} if (ok) { base.max = m; break; } }
    pool = null;
  };
  function once(k, t, at) { if (t >= at && !ev[k]) { ev[k] = 1; return true; } return false; }
  function startPool(x, z) { if (pool) return; const G = K.Game; pool = decal(x, z, 0.2, R(0, 6.28), G && G.L && G.L.group); pool.userData.tgt = R(1.6, 2.3); remember(x, z, pool.userData.tgt); }
  function hit(G, n, big, k) { const c = K.camera, dir = new T.Vector3(); c.getWorldDirection(dir); const hp = new T.Vector3(); (G.monster.R.head || G.monster).getWorldPosition(hp);
    D.splat(n, big); D.spray(hp.clone().lerp(c.position, 0.25), dir.multiplyScalar(-1), 26, 3); K.Snd.crunch && K.Snd.crunch(k || 1); K.Light.fx.hurt = 1; D.shake = 0.09; if (G.dLight) G.dLight.intensity = 14; }

  D.update = (G, dt, t) => {
    const c = K.camera, B = G.brain, b = base, P = G.player;
    D.shake = Math.max(0, (D.shake || 0) - dt * 0.18);
    let mode = t < 0.5 ? 'scream' : 'attack', cy = 1.45, back = 0, roll = 0, pitchUp = 0, drag = 0;
    if (D.v === 0) { // gepackt + Biss + fallen gelassen
      if (t > 0.5 && t < 1.5) { cy = 1.45 + ease((t - 0.5) / 0.5) * 0.3; back = -ease((t - 0.5) / 0.6) * 0.45; D.shake = Math.max(D.shake, 0.05); }
      if (once('b1', t, 1.1)) hit(G, 12, 1.6, 1.2);
      if (once('b2', t, 1.38)) hit(G, 6, 1, 0.8);
      if (t >= 1.5) { const f = Math.min(1, (t - 1.5) / 0.38); cy = 1.75 - (f * f) * 1.57; back = -0.45; roll = ease(f) * 1.35; if (once('land', t, 1.88)) { K.Snd.crunch && K.Snd.crunch(0.5); D.splat(3, 0.8, 0.85); startPool(c.position.x, c.position.z); D.shake = 0.07; K.Snd.ring && K.Snd.ring(); } }
    } else if (D.v === 1) { // zu Boden gerissen, Schläge von oben
      if (t > 0.35) { const f = Math.min(1, (t - 0.35) / 0.35); cy = 1.45 - (f * f) * 1.2; back = ease(f) * 0.55; pitchUp = ease(f); roll = ease(f) * 0.25; }
      if (once('land', t, 0.7)) { K.Snd.crunch && K.Snd.crunch(0.5); D.splat(3, 0.8); D.shake = 0.08; startPool(b.x - b.fx * 0.55, b.z - b.fz * 0.55); }
      [1.0, 1.42, 1.8, 2.2, 2.55].forEach((at, i) => { if (once('s' + i, t, at)) hit(G, 5 + i, 1 + i * 0.15, 0.8 + i * 0.1); });
      if (t > 0.6) { const f = ease((t - 0.6) / 0.5); G.monster.position.set(b.mx + (b.x - b.mx) * 0.7 * f, 0, b.mz + (b.z - b.mz) * 0.7 * f); }
      if (once('ring', t, 2.7)) K.Snd.ring && K.Snd.ring();
    } else { // zu Boden + geschleift (Blutspur)
      if (t > 0.4) { const f = Math.min(1, (t - 0.4) / 0.35); cy = 1.45 - (f * f) * 1.17; roll = ease(f) * 0.45; }
      if (once('b1', t, 0.8)) { hit(G, 9, 1.3, 1.1); startPool(b.x, b.z); }
      if (t > 0.9) { const pulls = [0.9, 1.5, 2.1, 2.7], i = pulls.filter((p) => t >= p).length - 1, f = Math.min(1, (t - pulls[i]) / 0.3); drag = Math.min(b.max, i * 0.5 + ease(f) * 0.5); if (once('p' + i, t, pulls[i])) { K.Snd.crunch && K.Snd.crunch(0.6); D.splat(3, 0.9, 0.9); D.shake = 0.06; } }
      if (drag - b.trail > 0.3 && G.L) { b.trail = drag; const x = b.x + b.fx * drag, z = b.z + b.fz * drag; decal(x, z, R(0.5, 0.9), R(0, 6.28), G.L && G.L.group); remember(x, z, 0.7); }
      if (once('ring', t, 3.0)) K.Snd.ring && K.Snd.ring();
    }
    // Ziehen: Monster läuft rückwärts in die ursprüngliche Blickrichtung des Spielers
    if (D.v === 2) G.monster.position.set(b.mx + b.fx * drag, 0, b.mz + b.fz * drag);
    B.anim.update(dt, { mode, speed: drag ? 1 : 0, look: c.position.clone() });
    const px = b.x + b.fx * (back + drag), pz = b.z + b.fz * (back + drag);
    c.position.set(px + R(-1, 1) * D.shake, cy + R(-1, 1) * D.shake, pz + R(-1, 1) * D.shake);
    const hp = new T.Vector3(); (G.monster.R.head || G.monster).getWorldPosition(hp);
    c.lookAt(hp.x, hp.y - 0.1 + pitchUp * 0.25, hp.z); c.rotateZ(roll + Math.sin(t * 40) * 0.02 * Math.max(0, 1 - t));
    if (G.dLight) { G.dLight.position.set(px + b.fx * 0.4, Math.max(0.6, cy + 0.3), pz + b.fz * 0.4); G.dLight.intensity += (5 - G.dLight.intensity) * Math.min(1, dt * 3); }
    if (pool) { const s = pool.scale.x, tg = pool.userData.tgt; const ns = s + (tg - s) * Math.min(1, dt * 0.7); pool.scale.set(ns, ns, 1); }
    [2.4, 3.1, 4.0].forEach((at, i) => { if (once('h' + i, t, at)) K.Snd.heart(0.9 - i * 0.3); });
    K.Light.fx.near = Math.max(0.4, 1 - t * 0.2);
    K.Light.fx.dark = Math.max(0, Math.min(1, (t - 3.3) / 1.3));
    updDrips(dt); updParts(dt);
  };
  D.clear = () => {
    if (cv) { cv.style.opacity = '0'; setTimeout(() => { if (cv && cv.style.opacity === '0') cx.clearRect(0, 0, cv.width, cv.height); }, 700); }
    drips = []; for (const p of parts) K.scene.remove(p.m); parts = []; pool = null;
  };
})();
