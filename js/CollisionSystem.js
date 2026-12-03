'use strict';
// WALROSS WALD – CollisionSystem: Kreis-gegen-Kanten/Kisten-Kollision, Sichtlinie (DDA im Raster), Navigation (A* auf 1-m-Zellen).
(function () {
  const K = KG;
  class CollisionSystem {
    constructor() { this.L = null; this.boxes = []; this.hash = new Map(); }
    setLevel(L) {
      this.L = L; this.W = L.w; this.D = L.d; this.boxes = []; this.hash = new Map();
      this.navBlock = new Uint8Array(L.w * L.d);
    }
    // Möbel-Kollider (AABB). block: blockiert Bewegung; nav: Zelle für Monster-Navigation sperren
    addBox(x0, z0, x1, z1, y1, opt = {}) {
      const b = Object.assign({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y1: y1 || 1, on: true }, opt);
      this.boxes.push(b);
      for (let z = Math.floor(b.z0); z <= Math.floor(b.z1); z++) for (let x = Math.floor(b.x0); x <= Math.floor(b.x1); x++) { const k = z * 4096 + x; let a = this.hash.get(k); if (!a) this.hash.set(k, (a = [])); a.push(b); }
      if (b.nav !== false && b.y1 > 0.45) for (let z = Math.floor(b.z0); z <= Math.floor(b.z1); z++) for (let x = Math.floor(b.x0); x <= Math.floor(b.x1); x++) { if (x < 0 || z < 0 || x >= this.W || z >= this.D) continue; const cx = x + 0.5, cz = z + 0.5; if (cx > b.x0 - 0.2 && cx < b.x1 + 0.2 && cz > b.z0 - 0.2 && cz < b.z1 + 0.2) this.navBlock[z * this.W + x] = 1; }
      return b;
    }
    // Kantenwerte: 0 frei, 1 Wand, 2 Tür, 3 Geländer
    hVal(x, z) { if (x < 0 || x >= this.W || z < 0 || z > this.D) return 1; return this.L.hB[z * this.W + x]; }
    vVal(x, z) { if (z < 0 || z >= this.D || x < 0 || x > this.W) return 1; return this.L.vB[z * (this.W + 1) + x]; }
    doorH(x, z) { const i = this.L.hD[z * this.W + x]; return i >= 0 ? K.Doors.list[i] : null; }
    doorV(x, z) { const i = this.L.vD[z * (this.W + 1) + x]; return i >= 0 ? K.Doors.list[i] : null; }
    moveBlockH(x, z) { const v = this.hVal(x, z); if (v === 1 || v === 3) return true; if (v === 2) { const d = this.doorH(x, z); return !d || d.blocking; } return false; }
    moveBlockV(x, z) { const v = this.vVal(x, z); if (v === 1 || v === 3) return true; if (v === 2) { const d = this.doorV(x, z); return !d || d.blocking; } return false; }
    sightBlockH(x, z) { const v = this.hVal(x, z); if (v === 1) return true; if (v === 2) { const d = this.doorH(x, z); return !d || d.k < 0.45; } return false; }
    sightBlockV(x, z) { const v = this.vVal(x, z); if (v === 1) return true; if (v === 2) { const d = this.doorV(x, z); return !d || d.k < 0.45; } return false; }

    // Kreis gegen Wandkanten + Kisten (2 Durchgänge)
    collide(p, r, opt = {}) {
      const th = 0.07;
      for (let pass = 0; pass < 2; pass++) {
        const x0 = Math.floor(p.x - r - 1), x1 = Math.floor(p.x + r + 1), z0 = Math.floor(p.z - r - 1), z1 = Math.floor(p.z + r + 1);
        for (let z = z0; z <= z1 + 1; z++) for (let x = x0; x <= x1; x++) if (this.moveBlockH(x, z)) this.pushSeg(p, r + th, x, z, x + 1, z);
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1 + 1; x++) if (this.moveBlockV(x, z)) this.pushSeg(p, r + th, x, z, x, z + 1);
        const seen = new Set();
        for (let z = Math.floor(p.z - r) - 1; z <= Math.floor(p.z + r) + 1; z++) for (let x = Math.floor(p.x - r) - 1; x <= Math.floor(p.x + r) + 1; x++) { const a = this.hash.get(z * 4096 + x); if (!a) continue; for (const b of a) { if (seen.has(b) || !b.on || b.y1 < (opt.stepH || 0.3) || (opt.monster && b.ghost)) continue; seen.add(b); this.pushBox(p, r, b); } }
      }
      return p;
    }
    pushSeg(p, r, ax, az, bx, bz) {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; let t = ((p.x - ax) * dx + (p.z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = ax + dx * t, cz = az + dz * t, ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez);
      if (d < r) { if (d < 1e-5) { if (dx === 0) p.x += r; else p.z += r; return; } p.x = cx + ex / d * r; p.z = cz + ez / d * r; }
    }
    pushBox(p, r, b) {
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez);
      if (d < r) { if (d < 1e-5) { const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bo = b.z1 - p.z, m = Math.min(l, rr, t, bo); if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r; return; } p.x = cx + ex / d * r; p.z = cz + ez / d * r; }
    }

    // Sichtlinie durch das Raster (Wände, geschlossene Türen blockieren)
    los(ax, az, bx, bz, move) {
      let x = Math.floor(ax), z = Math.floor(az); const tx = Math.floor(bx), tz = Math.floor(bz);
      const dx = bx - ax, dz = bz - az, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
      const tDx = dx !== 0 ? Math.abs(1 / dx) : 1e9, tDz = dz !== 0 ? Math.abs(1 / dz) : 1e9;
      let tMx = dx !== 0 ? (sx > 0 ? (x + 1 - ax) : (ax - x)) * tDx : 1e9, tMz = dz !== 0 ? (sz > 0 ? (z + 1 - az) : (az - z)) * tDz : 1e9;
      for (let guard = 0; guard < 400; guard++) {
        if (x === tx && z === tz) return true;
        if (tMx < tMz) { const ex = sx > 0 ? x + 1 : x; if (move ? this.moveBlockV(ex, z) : this.sightBlockV(ex, z)) return false; x += sx; tMx += tDx; }
        else { const ez = sz > 0 ? z + 1 : z; if (move ? this.moveBlockH(x, ez) : this.sightBlockH(x, ez)) return false; z += sz; tMz += tDz; }
        if (move && this.navBlock[z * this.W + x]) return false;
        if (tMx > 1 && tMz > 1) return true;
      }
      return true;
    }

    cellOk(x, z) { return x >= 0 && z >= 0 && x < this.W && z < this.D && this.L.plan.cells[z * this.W + x] >= 0 && !this.navBlock[z * this.W + x]; }
    // Darf das Monster von Zelle a nach b (Nachbarn)? Türen: verschlossen = nein, sonst ja (es öffnet sie)
    stepOk(x, z, nx, nz, ignoreDoors) {
      const ed = (t, ex, ez) => { const v = t === 'h' ? this.hVal(ex, ez) : this.vVal(ex, ez); if (v === 1 || v === 3) return false; if (v === 2) { const d = t === 'h' ? this.doorH(ex, ez) : this.doorV(ex, ez); return !!d && (ignoreDoors || !d.locked); } return true; };
      if (nx === x) return ed('h', x, Math.max(z, nz));
      if (nz === z) return ed('v', Math.max(x, nx), z);
      return this.stepOk(x, z, nx, z, ignoreDoors) && this.stepOk(nx, z, nx, nz, ignoreDoors) && this.stepOk(x, z, x, nz, ignoreDoors) && this.stepOk(x, nz, nx, nz, ignoreDoors) && this.cellOk(nx, z) && this.cellOk(x, nz);
    }
    // A* mit Binärheap; liefert Weltpunkte (Zellmitten), geglättet
    path(ax, az, bx, bz) {
      const W = this.W, D = this.D, sx = Math.floor(ax), sz = Math.floor(az); let gx = Math.floor(bx), gz = Math.floor(bz);
      if (!this.cellOk(gx, gz)) { const n = this.nearestOk(gx, gz); if (!n) return []; gx = n[0]; gz = n[1]; }
      const start = sz * W + sx, goal = gz * W + gx; if (start === goal) return [{ x: bx, z: bz }];
      const g = new Float32Array(W * D).fill(1e9), came = new Int32Array(W * D).fill(-1), closed = new Uint8Array(W * D);
      const heap = []; const push = (i, f) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top[1]; };
      g[start] = 0; push(start, 0); let found = false, it = 0;
      while (heap.length && it++ < 40000) { const c = pop(); if (c === goal) { found = true; break; } if (closed[c]) continue; closed[c] = 1; const cx = c % W, cz = (c / W) | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz; if (!this.cellOk(nx, nz) && !(nx === gx && nz === gz)) continue; if (!this.stepOk(cx, cz, nx, nz)) continue; const ni = nz * W + nx; const ng = g[c] + (dx && dz ? 1.414 : 1); if (ng < g[ni]) { g[ni] = ng; came[ni] = c; push(ni, ng + Math.hypot(nx - gx, nz - gz)); } } }
      if (!found) return [];
      const cells = []; for (let c = goal; c !== -1 && c !== start; c = came[c]) cells.unshift(c);
      const pts = cells.map((c) => ({ x: (c % W) + 0.5, z: ((c / W) | 0) + 0.5 })); if (pts.length) { if (Math.floor(bx) === gx && Math.floor(bz) === gz) pts[pts.length - 1] = { x: bx, z: bz }; }
      return pts;
    }
    nearestOk(x, z) { for (let r = 1; r < 6; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (this.cellOk(x + dx, z + dz)) return [x + dx, z + dz]; return null; }
    randomCell(filter) { for (let i = 0; i < 400; i++) { const x = Math.floor(Math.random() * this.W), z = Math.floor(Math.random() * this.D); if (this.cellOk(x, z) && (!filter || filter(x + 0.5, z + 0.5))) return { x: x + 0.5, z: z + 0.5 }; } return null; }
    // Treppen: Bodenhöhe an (x, z) und Fortschritt auf der Rampe
    stairAt(x, z) { const R = this.L && this.L.ramps; if (!R) return null; for (const r of R) { const [x0, z0, x1, z1] = r.rect; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const d = (x - r.ex) * r.dx + (z - r.ez) * r.dz; const t = Math.max(0, Math.min(1, (d - 0.2) / r.run)); return { r, t, y: r.sign * r.rise * t }; } return null; }
    groundAt(x, z) { const s = this.stairAt(x, z); return s ? s.y : 0; }
    roomAt(x, z) { const i = this.L.plan.at(Math.floor(x), Math.floor(z)); return i >= 0 ? this.L.plan.rooms[i] : null; }
  }
  K.Col = new CollisionSystem();
})();
