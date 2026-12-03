'use strict';
// WALROSS WALD – HorrorEventSystem: geskriptete Raum-Ereignisse (erstes Betreten) + zufällige Schrecken mit Abklingzeit:
// Schatten hinter Shoji, Flackern, Türknallen, Flüstern, Kichern, Klopfen, ferne Schritte, Atem im Nacken, Puppe hinter dir, kurzer Blick auf das Monster.
(function () {
  const K = KG, T = K.T, M = K.M;
  const H = { cd: 25, visited: {}, active: [] };
  K.Horror = H;

  const shadowTex = () => K.tex('shadowFig', 256, 160, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h); g.filter = 'blur(3px)'; g.fillStyle = 'rgba(0,0,0,0.92)';
    g.beginPath(); g.ellipse(120, 80, 62, 34, -0.15, 0, 7); g.fill(); // Rumpf
    for (const [x, y, r] of [[178, 52, 17], [196, 66, 14], [168, 36, 12], [188, 86, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } // vier Köpfe
    g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,0.92)';
    for (const [a, b, c, d] of [[150, 100, 172, 150], [100, 105, 82, 152], [70, 90, 40, 150], [160, 96, 205, 140]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + 10, (b + d) / 2 - 12, c, d); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(60, 70); g.quadraticCurveTo(20, 40, 8, 60); g.stroke(); // Schwanz
  });
  function behind(P, dist) { const a = P.yaw + K.rand(-0.6, 0.6); return { x: P.x + Math.sin(a) * dist, y: 1.4, z: P.z + Math.cos(a) * dist }; }
  function around(P, a0, a1) { const a = Math.random() * 6.28, r = K.rand(a0, a1); return { x: P.x + Math.cos(a) * r, y: K.rand(0.4, 2), z: P.z + Math.sin(a) * r }; }

  H.reset = (L) => { for (const a of H.active) a.end && a.end(); H.active = []; H.visited = {}; H.cd = K.rand(20, 35); H.L = L; };
  H.update = (dt, G) => {
    const P = G.player, L = H.L; if (!L) return;
    const room = K.Col.roomAt(P.x, P.z);
    if (room && !H.visited[room.name]) { H.visited[room.name] = 1; const s = (L.scripts || []).find((q) => q.room === room.name); if (s) setTimeout(() => { if (G.state === 'play') H.fire(s.ev, G); }, K.rand(700, 2200)); }
    H.cd -= dt;
    if (H.cd <= 0) {
      H.cd = K.rand(22, 45) * ({ leicht: 1.3, normal: 1, schwer: 0.85, albtraum: 0.7 }[G.diff] || 1);
      if (!P.hidden && G.brain.state !== 'chase') {
        const pool = ['flicker', 'slam', 'whisper', 'giggle', 'knock', 'steps', 'breath', 'shadow', 'doll', 'shadow', 'steps'];
        if (G.brain.active) pool.push('glimpse', 'glimpse');
        if (L.phone && G.flags.blackout) pool.push('phone');
        if (L.opt.moon) pool.push('thunder');
        H.fire(K.pick(pool), G);
      }
    }
    H.active = H.active.filter((a) => !a.update(dt));
  };

  H.fire = (ev, G) => {
    const P = G.player, S = K.Snd, L = H.L;
    switch (ev) {
      case 'flicker': K.Light.flickerArea(P.x, P.z, 10, K.rand(1.2, 3)); S.creak(around(P, 3, 6)); break;
      case 'slam': { let best = null, bd = 11; for (const d of K.Doors.list) { if (d.target < 0.5 || d.locked || d.secret) continue; const dx = d.cx - P.x, dz = d.cz - P.z, dd = Math.hypot(dx, dz); if (dd < 2 || dd > bd) continue; const fwd = -Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz; if (fwd > dd * 0.3) continue; best = d; bd = dd; } if (best) K.Doors.slam(best); else S.knock(around(P, 4, 8), 4); break; }
      case 'whisper': S.whisper(behind(P, 1.6)); break;
      case 'giggle': S.giggle(around(P, 3, 7)); break;
      case 'knock': { const d = K.Doors.nearest(P.x, P.z, 9); S.knock(d ? { x: d.cx, y: 1.2, z: d.cz } : around(P, 3, 6), 3 + Math.floor(Math.random() * 3)); break; }
      case 'drip': for (let i = 0; i < 5; i++) setTimeout(() => S.drip(around(P, 1, 4)), i * K.rand(300, 900)); break;
      case 'chime': S.chime(around(P, 4, 9)); break;
      case 'bell': S.bell(around(P, 6, 12)); break;
      case 'phone': if (L.phone) S.phone({ x: L.phone.x, y: 1.2, z: L.phone.z }); break;
      case 'musicbox': if (L.musicBox) S.musicBox({ x: L.musicBox.x, y: 1, z: L.musicBox.z }); break;
      case 'thunder': S.thunder(); { const h = K.Light.hemi, i0 = h.intensity; h.intensity = 2.5; setTimeout(() => (h.intensity = i0), 90); setTimeout(() => (h.intensity = 1.6), 180); setTimeout(() => (h.intensity = i0), 260); } break;
      case 'breath': S.mbreath(behind(P, 1.2), 1.3); K.Light.fx.fear = Math.max(K.Light.fx.fear, 0.6); break;
      case 'steps': { const a = Math.random() * 6.28, r = K.rand(9, 15); let x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; const dx = Math.cos(a + 1.57) * 0.6, dz = Math.sin(a + 1.57) * 0.6; for (let i = 0; i < 10; i++) setTimeout(() => { S.mstep({ x, y: 0.3, z }, i % 2 ? 'hand' : 'foot', 2.5); x += dx; z += dz; }, i * 330); break; }
      case 'shadow': H.shadow(G) || H.fire('steps', G); break;
      case 'doll': H.doll(G) || H.fire('giggle', G); break;
      case 'glimpse': H.glimpse(G) || H.fire('breath', G); break;
      case 'knockCloset': S.knock(around(P, 1, 2), 2); break;
    }
  };

  // Schatten, der über eine beleuchtete Shoji-Wand wandert
  H.shadow = (G) => {
    const P = G.player, L = H.L; if (!K.Light.power) return false;
    const lit = K.mats.shojiLit; if (!lit) return false;
    const cands = L.posts.filter((s) => s.mat === lit && s.end - s.start >= 3 && Math.abs((s.t === 'h' ? s.z : s.x) - (s.t === 'h' ? P.z : P.x)) < 6 && Math.abs((s.t === 'h' ? (s.start + s.end) / 2 : (s.start + s.end) / 2) - (s.t === 'h' ? P.x : P.z)) < 7);
    const ok = cands.filter((s) => (s.side < 0) === ((s.t === 'h' ? P.z : P.x) < (s.t === 'h' ? s.z : s.x)));
    if (!ok.length) return false;
    const s = K.pick(ok), off = s.side < 0 ? -0.075 : 0.075;
    const m = new T.Mesh(new T.PlaneGeometry(1.9, 1.2), new T.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
    K.scene.add(m); const dir = Math.random() < 0.5 ? 1 : -1; const a = dir > 0 ? s.start - 0.5 : s.end + 0.5, b = dir > 0 ? s.end + 0.5 : s.start - 0.5;
    if (s.t === 'h') { m.position.set(a, 0.75, s.z + off); m.rotation.y = s.side < 0 ? Math.PI : 0; } else { m.position.set(s.x + off, 0.75, a); m.rotation.y = s.side < 0 ? -Math.PI / 2 : Math.PI / 2; }
    m.scale.x = (dir > 0) === (s.side < 0) ? -1 : 1; if (s.t === 'v') m.scale.x *= -1;
    let t = 0; const dur = Math.abs(b - a) / 3.2;
    K.Snd.voice({ x: m.position.x, y: 1, z: m.position.z }, 'mutter', 0.5);
    H.active.push({ update: (dt) => { t += dt; const k = Math.min(1, t / dur), v = K.lerp(a, b, k); if (s.t === 'h') m.position.x = v; else m.position.z = v; m.position.y = 0.75 + Math.abs(Math.sin(t * 7)) * 0.05; m.material.opacity = Math.min(1, Math.min(t, dur - t) * 3) * 0.75; if (Math.floor(t * 3) !== Math.floor((t - dt) * 3)) K.Snd.mstep({ x: m.position.x, y: 0.3, z: m.position.z }, 'hand', 3); if (k >= 1) { K.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return true; } return false; }, end: () => K.scene.remove(m) });
    return true;
  };

  // Hina-Puppe erscheint hinter dir und verschwindet, wenn du sie ansiehst
  H.doll = (G) => {
    const P = G.player; let pos = null;
    for (let i = 0; i < 12 && !pos; i++) { const a = P.yaw + K.rand(-0.5, 0.5), r = K.rand(2.5, 4.5); const x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (K.Col.cellOk(Math.floor(x), Math.floor(z)) && K.Col.los(P.x, P.z, x, z, true)) pos = { x, z }; }
    if (!pos) return false;
    const g = K.grp(K.scene, pos.x, 0, pos.z, Math.atan2(P.x - pos.x, P.z - pos.z));
    K.mesh(g, new T.ConeGeometry(0.16, 0.42, 12), M.cloth(0x8a1a1a), 0, 0.21, 0); K.mesh(g, new T.SphereGeometry(0.09, 12, 10), new T.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.3 }), 0, 0.5, 0);
    K.mesh(g, new T.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, 1.5), M.black(), 0, 0.51, -0.01); for (const s of [-1, 1]) K.mesh(g, K.G.sph, M.black(), s * 0.03, 0.51, 0.08, 0.012);
    K.mesh(g, K.G.box, M.cloth(0xc0a040), 0, 0.3, 0, 0.34, 0.05, 0.1);
    let seen = 0, life = 0; K.Snd.giggle({ x: pos.x, y: 0.5, z: pos.z });
    H.active.push({ update: (dt) => { life += dt; const c = K.camera, v = new T.Vector3(pos.x - c.position.x, 0.5 - c.position.y, pos.z - c.position.z).normalize(), f = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion); if (v.dot(f) > 0.85) seen += dt; if (seen > 0.5 || life > 25) { K.scene.remove(g); if (seen > 0.5) { K.Light.flickerArea(pos.x, pos.z, 6, 0.4); K.Snd.giggle({ x: pos.x, y: 0.5, z: pos.z }); } return true; } return false; }, end: () => K.scene.remove(g) });
    return true;
  };

  // kurzer Blick auf das Monster am Ende eines Gangs (sieht dich nicht – noch nicht)
  H.glimpse = (G) => {
    const P = G.player, B = G.brain; if (!B.active || (B.state !== 'patrol' && B.state !== 'idle') || B.distToPlayer() < 18) return false;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let best = null;
    for (let d = 7; d <= 16; d++) { const x = P.x + fx * d, z = P.z + fz * d; if (!K.Col.los(P.x, P.z, x, z)) break; if (K.Col.cellOk(Math.floor(x), Math.floor(z))) best = { x, z, d }; }
    if (!best || best.d < 9) return false;
    B.x = best.x; B.z = best.z; B.path = []; B.yaw = Math.atan2(P.x - B.x, P.z - B.z); B.blindT = 1.8; B.setState('idle'); B.idleT = 1.6; B.place();
    K.Snd.sting(); K.Light.flickerArea(best.x, best.z, 6, 1.6);
    let t = 0; H.active.push({ update: (dt) => { t += dt; if (t > 1.6) { if (B.state === 'idle' || B.state === 'patrol') { const c = K.Col.randomCell((x, z) => Math.hypot(x - P.x, z - P.z) > 24); if (c) { B.x = c.x; B.z = c.z; B.path = []; B.place(); } } return true; } return false; } });
    return true;
  };
})();
