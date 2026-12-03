'use strict';
// WALROSS WALD – DoorSystem: Shoji/Fusuma (Schiebetüren), Holz-/Metalltüren (Scharnier), Glas, Geheimwand, Gittertor.
// Zustände: zu / offen / verschlossen (Schlüssel, Strom, Siegel, Code, Rätsel). Kollision + Sicht über door.blocking / door.k.
(function () {
  const K = KG, T = K.T;
  const Doors = { list: [], group: null };
  K.Doors = Doors;
  const NOISE = { shoji: 3.5, fusuma: 3.5, glass: 5, wood: 7, metal: 11, secret: 9, gate: 12 };

  function panelMat(d) {
    const M = K.M; if (d.type === 'shoji') return d.lit ? M.shojiLit() : M.shoji(); if (d.type === 'fusuma') return M.fusuma(d.i % 4);
    if (d.type === 'metal') return M.rust(); if (d.type === 'secret') return d.wallMat || M.wallOld(); return M.darkWood();
  }
  Doors.build = (plan, L) => {
    if (Doors.group) Doors.group.parent && Doors.group.parent.remove(Doors.group);
    Doors.list = []; Doors.group = new T.Group(); L.group.add(Doors.group);
    for (const pd of plan.doors) {
      const d = Object.assign(pd, { k: pd.state === 'open' ? 1 : 0, target: pd.state === 'open' ? 1 : 0, locked: pd.state === 'locked' || !!pd.lock && pd.state !== 'open', blocking: pd.state !== 'open', mesh: [] });
      const e0 = d.edges[0], horiz = e0[0] === 'h'; const xs = d.edges.map((e) => e[1]), zs = d.edges.map((e) => e[2]);
      const a = horiz ? Math.min(...xs) : Math.min(...zs), b = (horiz ? Math.max(...xs) : Math.max(...zs)) + 1, fixed = horiz ? zs[0] : xs[0];
      d.horiz = horiz; d.a = a; d.b = b; d.fixed = fixed; d.cx = horiz ? (a + b) / 2 : fixed; d.cz = horiz ? fixed : (a + b) / 2; d.width = b - a;
      const g = K.grp(Doors.group, d.cx, 0, d.cz, horiz ? 0 : Math.PI / 2); d.g = g;
      const H = 2.02, Wd = d.width, mat = panelMat(d), th = 0.04;
      const mkPanel = (w, h, m, x, z) => { const p = new T.Group(); p.position.set(x, 0, z); g.add(p); const box = new T.Mesh(new T.BoxGeometry(w, h, th), m); box.position.y = h / 2; box.castShadow = true; box.receiveShadow = true; p.add(box);
        // UV: v = y / 2.5 wie die Wände
        const uv = box.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setY(i, uv.getY(i) * h / 2.5); uv.setX(i, uv.getX(i) * (m.map && m.map.image && m.map.image.width === 512 ? w / 1.8 : w / 0.9)); } uv.needsUpdate = true;
        box.userData.door = d; d.mesh.push(box); return p; };
      // Rahmen (Türpfosten)
      if (d.type !== 'secret') for (const s of [-1, 1]) { const f = K.mesh(g, K.G.box, K.M.darkWood(), s * Wd / 2, 1.03, 0, 0.12, 2.06, 0.16); f.castShadow = true; }
      if (d.type !== 'secret') K.mesh(g, K.G.box, K.M.darkWood(), 0, 2.08, 0, Wd + 0.12, 0.1, 0.16);
      if (d.type === 'shoji' || d.type === 'fusuma' || d.type === 'glass') {
        const n = Wd >= 2 ? 2 : 1, pw = Wd / n + 0.04;
        d.panels = [];
        for (let i = 0; i < n; i++) {
          const z = (i % 2 ? 1 : -1) * 0.025; let m = mat;
          if (d.type === 'glass') { const p = new T.Group(); g.add(p); const fr = K.M.darkWood(); for (const [x, y, w, h] of [[0, 0.04, pw, 0.08], [0, 2.0, pw, 0.06], [-pw / 2 + 0.03, 1.02, 0.06, 2.0], [pw / 2 - 0.03, 1.02, 0.06, 2.0], [0, 0.9, pw, 0.05]]) { const bx = K.mesh(p, K.G.box, fr, x, y, 0, w, h, 0.05); bx.userData.door = d; d.mesh.push(bx); } const gl = K.mesh(p, K.G.box, new T.MeshStandardMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3, depthWrite: false }), 0, 1.02, 0, pw - 0.08, 1.9, 0.01); gl.userData.door = d; d.mesh.push(gl); p.position.set(n === 1 ? 0 : (i ? 1 : -1) * Wd / 4, 0, z); d.panels.push({ g: p, x0: p.position.x, dir: n === 1 ? 1 : (i ? 1 : -1), w: pw }); continue; }
          const p = mkPanel(pw, H - 0.02, m, n === 1 ? 0 : (i ? 1 : -1) * Wd / 4, z); d.panels.push({ g: p, x0: p.position.x, dir: n === 1 ? 1 : (i ? 1 : -1), w: pw });
          if (d.type === 'fusuma') for (const s of [-1, 1]) K.mesh(p, K.G.cyl, K.M.brass(), 0, 0.95, s * 0.022, 0.035, 0.01, 0.035, Math.PI / 2, 0, 0);
        }
      } else if (d.type === 'secret') {
        // Wandstück, das zur Seite gleitet (sieht aus wie Wand/Tokonoma)
        const p = mkPanel(Wd, 2.5, mat, 0, 0); d.panels = [{ g: p, x0: 0, dir: 1, w: Wd }]; d.secret = true;
      } else {
        // Scharniertür
        const piv = new T.Group(); piv.position.set(-Wd / 2 + 0.06, 0, 0); g.add(piv); d.pivot = piv;
        const p = new T.Mesh(new T.BoxGeometry(Wd - 0.12, H, d.type === 'gate' ? 0.04 : 0.05), d.type === 'gate' ? new T.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.7, roughness: 0.5, transparent: true, opacity: 0.0 }) : mat); p.position.set((Wd - 0.12) / 2, H / 2, 0); p.castShadow = true; p.userData.door = d; piv.add(p); d.mesh.push(p);
        if (d.type === 'gate') { for (let x = 0.08; x < Wd - 0.14; x += 0.14) { const bar = K.mesh(piv, K.G.cyl, K.M.rust(), x, H / 2, 0, 0.018, H, 0.018); bar.userData.door = d; d.mesh.push(bar); } for (const y of [0.1, 1.0, 1.95]) K.mesh(piv, K.G.box, K.M.rust(), (Wd - 0.12) / 2, y, 0, Wd - 0.12, 0.05, 0.05); }
        else { const knob = K.mesh(piv, K.G.sph, K.M.brass(), Wd - 0.28, 1.0, 0.05, 0.035); knob.userData.door = d; K.mesh(piv, K.G.sph, K.M.brass(), Wd - 0.28, 1.0, -0.05, 0.035); }
        if (d.type === 'wood' || d.type === 'metal') for (let i = 0; i < 2; i++) K.mesh(piv, K.G.box, K.M.black(), (Wd - 0.12) / 2, 0.5 + i * 0.9, 0.03, Wd - 0.3, 0.6, 0.01);
      }
      // Siegel / Schloss sichtbar
      if (d.lock === 'seal') { d.seal = new T.Group(); g.add(d.seal); for (const s of [-1, 1]) { const tex = K.tex('sealtex', 64, 256, (q, w, h) => { q.fillStyle = '#e8dcb8'; q.fillRect(0, 0, w, h); q.fillStyle = '#a01010'; q.font = 'bold 40px serif'; q.textAlign = 'center'; ['封', '禁', '印'].forEach((c, i) => q.fillText(c, w / 2, 60 + i * 70)); q.strokeStyle = '#a01010'; q.lineWidth = 3; q.strokeRect(4, 4, w - 8, h - 8); }); const strip = K.mesh(d.seal, K.G.plane, new T.MeshStandardMaterial({ map: tex, roughness: 0.9, side: T.DoubleSide }), 0, 1.1, s * 0.07, 0.25, 1.0); strip.rotation.z = s * 0.6; strip.rotation.y = s > 0 ? 0 : Math.PI; } }
      if (d.lock && d.lock !== 'seal' && d.lock !== 'puzzle' && d.type !== 'secret') { const lk = K.mesh(g, K.G.box, K.M.brass(), Wd / 2 - 0.25, 1.05, 0.07, 0.09, 0.12, 0.04); d.lockMesh = lk; const lk2 = K.mesh(g, K.G.box, K.M.brass(), Wd / 2 - 0.25, 1.05, -0.07, 0.09, 0.12, 0.04); d.lockMesh2 = lk2; }
      Doors.list.push(d);
    }
  };
  Doors.set = (d, open, who) => {
    if (!d || d.locked) return false; const t = open ? 1 : 0; if (d.target === t) return true; d.target = t;
    if (K.Snd) K.Snd.door(d, open);
    if (K.AI && who !== 'monster') K.AI.hear(d.cx, d.cz, NOISE[d.type] || 6, 'door');
    return true;
  };
  Doors.unlock = (d) => { d.locked = false; d.lock = null; if (d.lockMesh) { d.lockMesh.visible = false; d.lockMesh2.visible = false; } if (d.seal) d.seal.visible = false; if (K.Snd) K.Snd.unlock(d); };
  Doors.slam = (d) => { if (!d || d.locked || d.target === 0) return; d.target = 0; d.slam = true; if (K.Snd) K.Snd.slam(d); };
  Doors.update = (dt) => {
    for (const d of Doors.list) {
      const sp = d.slam ? 7 : d.type === 'shoji' || d.type === 'fusuma' ? 3.2 : d.secret ? 0.5 : 2.4;
      if (d.k !== d.target) { d.k += Math.sign(d.target - d.k) * Math.min(Math.abs(d.target - d.k), dt * sp); if (d.k === d.target) d.slam = false; }
      d.blocking = d.k < 0.85; const e = K.smooth(d.k);
      if (d.panels) for (const p of d.panels) p.g.position.x = p.x0 + p.dir * e * (p.w - 0.05) * (d.secret ? 1.0 : 0.96);
      if (d.pivot) d.pivot.rotation.y = -e * 1.75 * (d.swing || 1);
    }
  };
  Doors.nearest = (x, z, r) => { let best = null, bd = r || 1.6; for (const d of Doors.list) { const dd = Math.hypot(d.cx - x, d.cz - z); if (dd < bd) { bd = dd; best = d; } } return best; };
})();
