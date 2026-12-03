'use strict';
// WALROSS WALD – RoomBuilder: Grundriss (1-m-Raster) → zusammengefasste Geometrie (Böden, Wände, Shoji, Fusuma, Decken, Balken, Pfosten),
// Kanten-Blockierung für Kollision / Sicht / Navigation.
(function () {
  const K = KG, T = K.T;

  // Raumtypen: Boden, Wand, Deckenhöhe, Lichtart
  const RT = {
    corridor: { floor: 'woodFloor', wall: 'wall', h: 2.5, light: 'chochin', beams: true, jp: true },
    engawa: { floor: 'woodFloor', wall: 'wall', h: 2.5, light: 'chochin', beams: true, jp: true },
    tatami: { floor: 'tatami', wall: 'wall', h: 2.55, light: 'andon', jp: true },
    old: { floor: 'tatami', wall: 'wallOld', h: 2.55, light: 'andon', jp: true },
    hall: { floor: 'tatami', wall: 'wall', h: 3.1, light: 'pendant', jp: true },
    lobby: { floor: 'woodFloor', wall: 'wall', h: 3.4, light: 'pendant', jp: true },
    genkan: { floor: 'stoneFloor', wall: 'wall', h: 3.4, light: 'pendant', jp: true },
    office: { floor: 'woodFloor', wall: 'wall', h: 2.5, light: 'bulb', jp: true },
    kitchen: { floor: 'tile', wall: 'wallKitchen', h: 2.6, light: 'bulb' },
    bath: { floor: 'wetStone', wall: 'wallBath', h: 2.8, light: 'bulb' },
    storage: { floor: 'concrete', wall: 'wallConcrete', h: 2.5, light: 'bulb' },
    tech: { floor: 'concrete', wall: 'wallConcrete', h: 2.5, light: 'bulb' },
    stairs: { floor: 'woodFloor', wall: 'wallOld', h: 3.6, light: 'bulb', jp: true },
    garden: { floor: 'gravel', wall: 'wallOut', h: 0, light: 'none', outdoor: true },
    cellar: { floor: 'stoneFloor', wall: 'wallStone', h: 2.45, light: 'cage', ceil: 'concrete' },
    tunnel: { floor: 'wetStone', wall: 'wallStone', h: 2.3, light: 'cage', ceil: 'concrete' },
    shrine: { floor: 'woodFloor', wall: 'wallOld', h: 3.2, light: 'candle', jp: true }
  };
  K.RT = RT;

  // ---------- Grundriss ----------
  class LevelPlan {
    constructor(w, d) { this.w = w; this.d = d; this.cells = new Int16Array(w * d).fill(-1); this.rooms = []; this.doors = []; this.opens = new Map(); }
    room(type, name, x0, z0, x1, z1, opt = {}) { const r = Object.assign({ i: this.rooms.length, type, name, rects: [], lit: false }, RT[type], opt); r.def = RT[type]; this.rooms.push(r); this.rect(r, x0, z0, x1, z1); return r; }
    rect(r, x0, z0, x1, z1) { r.rects.push([x0, z0, x1, z1]); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (x >= 0 && z >= 0 && x < this.w && z < this.d) this.cells[z * this.w + x] = r.i; return r; }
    at(x, z) { if (x < 0 || z < 0 || x >= this.w || z >= this.d) return -1; return this.cells[z * this.w + x]; }
    // Kanten: 'h' (zwischen z-1 und z, ab x) / 'v' (zwischen x-1 und x, ab z)
    static edges(x, z, dir, w) { const out = []; for (let i = 0; i < (w || 1); i++) { if (dir === 'n') out.push(['h', x + i, z]); else if (dir === 's') out.push(['h', x + i, z + 1]); else if (dir === 'w') out.push(['v', x, z + i]); else out.push(['v', x + 1, z + i]); } return out; }
    door(x, z, dir, opt = {}) { const d = Object.assign({ x, z, dir, w: 1, type: 'shoji', lock: null, state: 'closed' }, opt); d.edges = LevelPlan.edges(x, z, dir, d.w); d.i = this.doors.length; this.doors.push(d); return d; }
    open(x, z, dir, len, opt = {}) { for (const e of LevelPlan.edges(x, z, dir, len)) this.opens.set(e.join(','), opt); }
  }
  K.LevelPlan = LevelPlan;

  // ---------- Geometrie-Sammler ----------
  class Batch {
    constructor() { this.m = new Map(); }
    get(mat) { let b = this.m.get(mat); if (!b) { b = { p: [], n: [], u: [] }; this.m.set(mat, b); } return b; }
    quad(mat, a, b, c, d, n, uv) { const B = this.get(mat); for (const v of [a, b, c, a, c, d]) B.p.push(v[0], v[1], v[2]); for (let i = 0; i < 6; i++) B.n.push(n[0], n[1], n[2]); const U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]]; for (const q of U) B.u.push(q[0], q[1]); }
    box(mat, x0, y0, z0, x1, y1, z1, us) { us = us || 1; const q = (a, b, c, d, n, w, h) => this.quad(mat, a, b, c, d, n, [[0, 0], [w * us, 0], [w * us, h * us], [0, h * us]]);
      q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], x1 - x0, y1 - y0); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], x1 - x0, y1 - y0);
      q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], z1 - z0, y1 - y0); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], z1 - z0, y1 - y0);
      q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], x1 - x0, z1 - z0); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], x1 - x0, z1 - z0); }
    build(par) { const out = []; for (const [mat, B] of this.m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.u, 2)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.castShadow = !mat.transparent; m.matrixAutoUpdate = false; m.updateMatrix(); par.add(m); out.push(m); } return out; }
  }
  K.Batch = Batch;

  // ---------- RoomBuilder ----------
  class RoomBuilder {
    constructor(scene, materials) { this.scene = scene; this.M = materials || K.M; }

    // Baut die ganze Hülle eines Grundrisses; createRoom() erledigt Boden/Decke/Licht pro Raum, Wände entstehen kantenweise
    build(plan) {
      const L = { plan, group: new T.Group(), batch: new Batch(), w: plan.w, d: plan.d, lights: [], posts: [], beams: [], roomsByI: plan.rooms };
      this.L = L; this.plan = plan;
      const W = plan.w, D = plan.d;
      L.hB = new Uint8Array(W * (D + 1)); L.vB = new Uint8Array((W + 1) * D); L.hD = new Int16Array(W * (D + 1)).fill(-1); L.vD = new Int16Array((W + 1) * D).fill(-1);
      const doorEdge = new Map(); for (const d of plan.doors) for (const e of d.edges) doorEdge.set(e.join(','), d);
      L.doorEdge = doorEdge;
      // Kanten klassifizieren
      for (let z = 0; z <= D; z++) for (let x = 0; x < W; x++) { const a = plan.at(x, z - 1), b = plan.at(x, z); const k = 'h,' + x + ',' + z; let v = 0; if (a !== b) { const op = plan.opens.get(k), dr = doorEdge.get(k); if (dr) { v = 2; L.hD[z * W + x] = dr.i; } else if (op) v = op.rail ? 3 : 0; else v = 1; } L.hB[z * W + x] = v; }
      for (let z = 0; z < D; z++) for (let x = 0; x <= W; x++) { const a = plan.at(x - 1, z), b = plan.at(x, z); const k = 'v,' + x + ',' + z; let v = 0; if (a !== b) { const op = plan.opens.get(k), dr = doorEdge.get(k); if (dr) { v = 2; L.vD[z * (W + 1) + x] = dr.i; } else if (op) v = op.rail ? 3 : 0; else v = 1; } L.vB[z * (W + 1) + x] = v; }
      for (const r of plan.rooms) this.createRoom(L.group, r);
      this.createWalls(L.group);
      this.createPosts(L.group);
      L.meshes = L.batch.build(L.group);
      return L;
    }

    createRoom(group, config) {
      const r = config; r.ceilY = r.h;
      this.createFloor(group, r); if (!r.outdoor) this.createCeiling(group, r);
      this.createDoors(group, r); this.createLighting(group, r);
      return group;
    }

    createFloor(group, r) {
      if (r.noFloor) return; const B = this.L.batch, mat = this.M[r.floorMat || r.floor]();
      const sc = r.floor === 'tatami' ? 1 / 1.8 : r.floor === 'woodFloor' ? 1 / 3 : r.floor === 'gravel' ? 1 / 2 : 1 / 2.5;
      for (const [x0, z0, x1, z1] of r.rects) B.quad(mat, [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [0, 1, 0], [[x0 * sc, -z1 * sc], [x1 * sc, -z1 * sc], [x1 * sc, -z0 * sc], [x0 * sc, -z0 * sc]]);
    }

    createCeiling(group, r) {
      const B = this.L.batch, mat = r.def.ceil ? this.M[r.def.ceil]() : this.M.ceil(), h = r.h;
      for (const [x0, z0, x1, z1] of r.rects) {
        B.quad(mat, [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, -1, 0], [[x0 / 2, z0 / 2], [x1 / 2, z0 / 2], [x1 / 2, z1 / 2], [x0 / 2, z1 / 2]]);
        if (r.beams || r.type === 'hall' || r.type === 'lobby') { const along = (x1 - x0) >= (z1 - z0); const len = along ? x1 - x0 : z1 - z0, step = r.type === 'corridor' || r.type === 'engawa' ? 1.8 : 2.2; for (let s = step / 2; s < len; s += step) { if (along) this.L.beams.push([x0 + s, h, z0, x0 + s, h, z1]); else this.L.beams.push([x0, h, z0 + s, x1, h, z0 + s]); } }
        if (r.def.ceil === 'concrete') { // Rohre an Kellerdecken
          const along = (x1 - x0) >= (z1 - z0); B.box(this.M.rust(), along ? x0 : x0 + 0.4, h - 0.22, along ? z0 + 0.35 : z0, along ? x1 : x0 + 0.55, h - 0.08, along ? z0 + 0.5 : z1, 0.5);
        }
      }
    }

    // Türen werden vom DoorSystem gebaut; hier nur Schwellen (Shikii)
    createDoors(group, r) {
      const B = this.L.batch, m = this.M.darkWood();
      for (const d of this.plan.doors) { if (d._sill) continue; d._sill = true; for (const [t, x, z] of d.edges) { if (t === 'h') B.box(m, x, 0, z - 0.06, x + 1, 0.025, z + 0.06, 1); else B.box(m, x - 0.06, 0, z, x + 0.06, 0.025, z + 1, 1); } }
    }

    // Lichtanker (das LightingSystem verteilt echte Lichter auf die nächsten Anker)
    createLighting(group, r) {
      const L = this.L; if (r.light === 'none') return;
      for (const [x0, z0, x1, z1] of r.rects) {
        const w = x1 - x0, d = z1 - z0;
        if (r.light === 'chochin') { const along = w >= d; const len = along ? w : d; for (let s = 2.5; s < len - 1; s += 5.5) L.lights.push({ room: r, kind: 'chochin', x: along ? x0 + s : x0 + w / 2, y: r.h - 0.55, z: along ? z0 + d / 2 : z0 + s }); }
        else if (r.light === 'pendant') { const nx = Math.max(1, Math.round(w / 6)), nz = Math.max(1, Math.round(d / 6)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) L.lights.push({ room: r, kind: 'pendant', x: x0 + (i + 0.5) * w / nx, y: r.h - 0.9, z: z0 + (k + 0.5) * d / nz }); }
        else if (r.light === 'andon') L.lights.push({ room: r, kind: 'andon', x: x0 + 0.7, y: 0.55, z: z0 + 0.7 });
        else if (r.light === 'candle') L.lights.push({ room: r, kind: 'candle', x: x0 + w / 2, y: 1.0, z: z0 + 1.0 });
        else { const n = Math.max(1, Math.round(Math.max(w, d) / 7)); for (let i = 0; i < n; i++) L.lights.push({ room: r, kind: r.light, x: w >= d ? x0 + (i + 0.5) * w / n : x0 + w / 2, y: r.h - 0.25, z: w >= d ? z0 + d / 2 : z0 + (i + 0.5) * d / n }); }
      }
    }

    // Wandflächen pro Kante, zusammengefasst zu Läufen gleicher Art
    faceMat(A, B, x, z) {
      const M = this.M; if (!A) return null;
      const ja = A.type === 'corridor' || A.type === 'engawa', jb = B && (B.type === 'tatami' || B.type === 'hall' || B.type === 'old');
      if (A.outdoor) return M.wallOut();
      if (ja && jb) return B.lit ? M.shojiLit() : M.shoji();
      if ((A.type === 'tatami' || A.type === 'old') && B && (B.type === 'corridor' || B.type === 'engawa')) return M.shoji();
      if ((A.type === 'tatami' || A.type === 'hall') && B && (B.type === 'tatami' || B.type === 'hall')) return M.fusuma((x * 7 + z * 13) % 4);
      return M[A.wall]();
    }
    createWalls() {
      const L = this.L, P = this.plan, B = L.batch, W = P.w, D = P.d, th = 0.06, R = P.rooms;
      const runs = new Map(); // Schlüssel: Art + Seite → Liste von Segmenten
      const add = (key, seg) => { let a = runs.get(key); if (!a) runs.set(key, (a = [])); a.push(seg); };
      const face = (t, x, z, v, A, Bm) => {
        const door = v === 2, rail = v === 3, open = v === 0;
        for (const [S, O, side] of [[A, Bm, -1], [Bm, A, 1]]) { if (!S) continue;
          const h = S.outdoor ? (O ? O.h + 0.35 : 3) : S.h; let y0 = 0;
          if (open) { if (!O) y0 = 0; else if (S.outdoor || O.outdoor) continue; else { if (O.h >= h - 0.01) continue; y0 = O.h; } }
          else if (door || rail) y0 = 2.05;
          if (y0 >= h) continue; const mat = this.faceMat(S, O, x, z);
          add([mat.uuid, t, t === 'h' ? z : x, side, y0, h].join('|'), { mat, x, z, side, y0, y1: h, t }); } };
      for (let z = 0; z <= D; z++) for (let x = 0; x < W; x++) { const ai = P.at(x, z - 1), bi = P.at(x, z); if (ai !== bi) face('h', x, z, L.hB[z * W + x], R[ai], R[bi]); }
      for (let z = 0; z < D; z++) for (let x = 0; x <= W; x++) { const ai = P.at(x - 1, z), bi = P.at(x, z); if (ai !== bi) face('v', x, z, L.vB[z * (W + 1) + x], R[ai], R[bi]); }
      // Segmente zu Läufen verbinden und als Quads ausgeben
      for (const [, segs] of runs) {
        segs.sort((a, b) => (a.t === 'h' ? a.x - b.x : a.z - b.z));
        let cur = null; const flush = () => { if (!cur) return; this.wallQuad(cur); cur = null; };
        for (const s of segs) { const p = s.t === 'h' ? s.x : s.z; if (cur && p === cur.end) cur.end++; else { flush(); cur = Object.assign({}, s, { start: p, end: p + 1 }); } }
        flush();
      }
      // Wandkronen (oben zwischen unterschiedlichen Deckenhöhen) & Dicke an Außenkanten
      void th;
    }
    wallQuad(s) {
      const B = this.L.batch, th = 0.06, y0 = s.y0, y1 = s.y1, M = s.mat;
      const isPanel = M === this.M.shoji() || M === this.M.shojiLit() || /fusuma/.test(this.matKey(M));
      const us = isPanel ? (M.map && M.map.image && M.map.image.width === 512 ? 1 / 1.8 : 1 / 0.9) : 1;
      const v0 = y0 / 2.5, v1 = y1 / 2.5;
      if (s.t === 'h') { const z = s.z + s.side * -th * -1 * -1; const zz = s.z + (s.side < 0 ? -th : th); const a = s.start, b = s.end;
        if (s.side < 0) B.quad(M, [b, y0, zz], [a, y0, zz], [a, y1, zz], [b, y1, zz], [0, 0, -1], [[0, v0], [(b - a) * us, v0], [(b - a) * us, v1], [0, v1]]);
        else B.quad(M, [a, y0, zz], [b, y0, zz], [b, y1, zz], [a, y1, zz], [0, 0, 1], [[0, v0], [(b - a) * us, v0], [(b - a) * us, v1], [0, v1]]); void z; }
      else { const xx = s.x + (s.side < 0 ? -th : th), a = s.start, b = s.end;
        if (s.side < 0) B.quad(M, [xx, y0, a], [xx, y0, b], [xx, y1, b], [xx, y1, a], [-1, 0, 0], [[0, v0], [(b - a) * us, v0], [(b - a) * us, v1], [0, v1]]);
        else B.quad(M, [xx, y0, b], [xx, y0, a], [xx, y1, a], [xx, y1, b], [1, 0, 0], [[0, v0], [(b - a) * us, v0], [(b - a) * us, v1], [0, v1]]); }
      this.L.posts.push(s);
    }
    matKey(M) { for (const k in K.mats) if (K.mats[k] === M) return k; return ''; }

    // Pfosten (Hashira) an Wandenden/Ecken + alle 2 m, Deckenbalken – instanziert
    createPosts(group) {
      const L = this.L, P = this.plan, pts = new Map();
      const jp = (s) => { const k = this.matKey(s.mat); return /wall$|wallOld|shoji|fusuma/.test(k); };
      for (const s of L.posts) { if (!jp(s)) continue; for (let p = s.start; p <= s.end; p++) { if (p !== s.start && p !== s.end && p % 2) continue; const x = s.t === 'h' ? p : s.x, z = s.t === 'h' ? s.z : p; const k = x + ',' + z; const h = s.y1; const o = pts.get(k); if (!o || o.h < h) pts.set(k, { x, z, h }); } }
      const pl = [...pts.values()]; L.postList = pl;
      if (pl.length) { const im = new T.InstancedMesh(new T.BoxGeometry(0.13, 1, 0.13), this.M.darkWood(), pl.length); const d = new T.Object3D(); pl.forEach((p, i) => { d.position.set(p.x, p.h / 2, p.z); d.scale.set(1, p.h, 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.castShadow = true; im.receiveShadow = true; group.add(im); }
      const bl = L.beams; if (bl.length) { const im = new T.InstancedMesh(new T.BoxGeometry(1, 0.16, 0.14), this.M.darkWood(), bl.length); const d = new T.Object3D(); bl.forEach((b, i) => { const [x0, y, z0, x1, , z1] = b; d.position.set((x0 + x1) / 2, y - 0.08, (z0 + z1) / 2); const len = Math.hypot(x1 - x0, z1 - z0); d.rotation.set(0, Math.atan2(-(z1 - z0), x1 - x0), 0); d.scale.set(len, 1, 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.receiveShadow = true; group.add(im); }
      void P;
    }
  }
  K.RoomBuilder = RoomBuilder;
})();
