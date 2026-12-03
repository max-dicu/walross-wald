'use strict';
// WALROSS WALD – SaveSystem: Checkpoints in localStorage ('walrosswald-v1'): Ebene, Position, Inventar, Taschenlampe, Rätsel-Flags,
// aufgehobene Gegenstände, Türzustände (aufgeschlossen/offen). Ebenen sind gesät → gleiche Welt nach dem Laden.
(function () {
  const K = KG, KEY = 'walrosswald-v1';
  try { localStorage.removeItem('kageyama-v1'); } catch (e) { /* alter Grundriss – passt nicht mehr */ }
  const S = {};
  K.Save = S;
  S.has = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  S.read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  S.write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* voll/privat */ } };
  S.clear = () => { try { localStorage.removeItem(KEY); } catch (e) { /* egal */ } };
  // Zustand eines Stockwerks (aufgehobene Dinge, Türen)
  S.floor = (L) => ({ taken: L.inter.filter((p) => p.taken).map((p) => p.id), doors: K.Doors.list.map((d) => (d.locked ? 0 : 1) | (d.target > 0.5 ? 2 : 0)) });
  S.snapshot = (G, cp) => {
    const P = G.player, L = G.L, world = JSON.parse(JSON.stringify(G.world || {}));
    world[G.level] = S.floor(L);
    return {
      v: 2, diff: G.diff, seed: G.seed, level: G.level, time: Math.round(G.playTime), deaths: G.deaths, date: Date.now(),
      cp: cp || { x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(2) },
      inv: K.Inv.save(), flash: { has: K.Flash.has, battery: +K.Flash.battery.toFixed(3) },
      flags: JSON.parse(JSON.stringify(G.flags)), world
    };
  };
  // Zustand auf frisch gebaute Ebene anwenden
  S.restore = (s, L) => {
    const taken = new Set(s.taken || []);
    for (const p of L.inter) if (taken.has(p.id)) { p.taken = true; p.g.visible = false; }
    (s.doors || []).forEach((c, i) => { const d = K.Doors.list[i]; if (!d) return;
      if ((c & 1) && d.locked) { d.locked = false; d.lock = null; if (d.lockMesh) { d.lockMesh.visible = false; d.lockMesh2.visible = false; } if (d.seal) d.seal.visible = false; }
      if (c & 2) { d.k = d.target = 1; d.blocking = false; } });
  };
})();
