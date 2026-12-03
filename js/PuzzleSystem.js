'use strict';
// WALROSS WALD – PuzzleSystem: Sicherungskasten (2 Sicherungen + Hebelstellung), Steinlaternen in Rollbild-Reihenfolge, Rollbilder,
// Brunnen (Spiegel), Schrein (4 Gaben → letzte Ziffer), Zahlenschloss am Kellertor. Zustände liegen in Game.flags (Speicherstand).
(function () {
  const K = KG, T = K.T, M = K.M;
  const PZ = { lanternList: [] };
  K.Puzzle = PZ;
  const G = () => K.Game, F = () => K.Game.flags;
  const use = (L, mesh, label, fn, en) => K.Levels.usable(L, mesh, label, fn, en);

  // ---------- Sicherungskasten (Level 1) ----------
  PZ.fuseBox = (L, x, z, ry) => {
    const fb = K.Props.fuseBox(x, z, ry); PZ.fb = fb; const f = F(), pat = G().secret.pattern;
    if (!f.levers) f.levers = pat.map((b) => !b);
    fb.fuseM = [];
    for (let i = 0; i < 2; i++) { const hx = -0.15 + i * 0.3; K.mesh(fb.g, K.G.box, M.black(), hx, -0.24, 0.1, 0.2, 0.07, 0.03); const fm = K.mesh(fb.g, K.G.cyl, new T.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.4 }), hx, -0.24, 0.125, 0.022, 0.15, 0.022, 0, 0, Math.PI / 2); fm.visible = (f.fuses || 0) > i; fb.fuseM.push(fm); }
    const body = fb.g.children[0];
    use(L, body, () => { const n = f.fuses || 0; if (f.power) return 'Sicherungskasten – Strom läuft'; if (n < 2) return K.Inv.has('fuse') ? 'Sicherung einsetzen (' + n + '/2)' : 'Sicherungskasten – ' + (2 - n) + ' Sicherung(en) fehlen'; return 'Hebel nach Notiz stellen'; }, () => {
      if (f.power) return; const n = f.fuses || 0;
      if (n < 2 && K.Inv.has('fuse')) { K.Inv.remove('fuse'); f.fuses = n + 1; fb.fuseM[n].visible = true; K.Snd.click(); K.UI.toast('Sicherung eingesetzt (' + f.fuses + '/2)'); PZ.checkFuse(); }
      else if (n < 2) { K.Snd.fail(); K.UI.toast('Es fehlen noch Sicherungen.'); }
    });
    fb.sw.forEach((s, i) => { use(L, s.lev, () => 'Hebel ' + (i + 1) + ' umlegen (' + (f.levers[i] ? '▲' : '▼') + ')', () => {
      f.levers[i] = !f.levers[i]; PZ.levVis(); K.Snd.click(); if (K.AI) K.AI.hear(x, z, 9, 'lever'); PZ.checkFuse(); }, () => !f.power && (f.fuses || 0) >= 2); });
    PZ.levVis(); fb.led.material.color.setHex(f.power ? 0x20ff40 : 0x400000);
  };
  PZ.levVis = () => { const f = F(); PZ.fb.sw.forEach((s, i) => { s.lev.rotation.x = f.levers[i] ? -0.7 : 0.7; }); };
  PZ.checkFuse = () => {
    const f = F(), pat = G().secret.pattern; if (f.power || (f.fuses || 0) < 2) return;
    if (pat.every((b, i) => !!f.levers[i] === !!b)) { PZ.fb.led.material.color.setHex(0x20ff40); G().setPower(true); }
    else if (f.levers.every((b, i) => b !== undefined) && Math.random() < 0.2) { K.Light.flickerArea(K.camera.position.x, K.camera.position.z, 8, 0.4); K.Snd.fail(); }
  };

  // ---------- Steinlaternen (Level 2) ----------
  const SYM = ['Mond', 'Fisch', 'Blatt', 'Kranich'];
  PZ.lanterns = (L, list) => {
    PZ.lanternList = []; const f = F(); f.lstep = f.lstep || 0;
    for (const o of list) {
      const sl = K.Props.stoneLantern(o.x, o.z, o.sym);
      const fl = new T.MeshBasicMaterial({ color: 0x1a1208 }); sl.fire.material = fl; sl.fire2.material = fl;
      const a = { room: K.Col.roomAt(o.x, o.z) || L.plan.rooms[0], kind: 'candle', x: o.x, y: 1.3, z: o.z, broken: true, boost: 2.2, deco: true }; L.lights.push(a);
      const lt = { x: o.x, z: o.z, sym: o.sym, sl, fl, a, lit: false };
      const hb = K.Levels.hitbox(L, o.x, 0.9, o.z, 0.9, 1.8, 0.9);
      use(L, hb, () => (lt.lit ? 'Die Laterne brennt (' + SYM[o.sym] + ')' : K.Inv.has('matches') ? 'Entzünden 🔥 (' + SYM[o.sym] + ')' : 'Steinlaterne – Zeichen: ' + SYM[o.sym] + ' (Streichhölzer nötig)'), () => PZ.light(lt), () => !f.lanterns);
      PZ.lanternList.push(lt);
    }
    if (f.lanterns) for (const lt of PZ.lanternList) PZ.setLit(lt, true);
  };
  PZ.setLit = (lt, on) => { lt.lit = on; lt.a.broken = !on; lt.fl.color.setHex(on ? 0xffa040 : 0x1a1208); };
  PZ.light = (lt) => {
    const f = F(), order = G().secret.order; if (lt.lit || f.lanterns) return;
    if (!K.Inv.has('matches')) { K.Snd.fail(); K.UI.toast('Du brauchst etwas zum Anzünden.'); return; }
    K.Snd.flash(); PZ.setLit(lt, true);
    if (lt.sym === order[f.lstep]) {
      f.lstep++;
      if (f.lstep >= 4) { f.lanterns = true; K.Snd.chime({ x: lt.x, y: 2, z: lt.z }); setTimeout(() => K.Snd.bell({ x: 10, y: 2, z: 17 }), 900);
        const d = K.Doors.list.find((q) => q.lock === 'puzzle'); if (d) { K.Doors.unlock(d); K.Doors.set(d, true, 'puzzle'); }
        K.UI.toast('Alle vier Laternen brennen. Irgendwo im Westen gleitet eine Wand zur Seite …', 5); G().checkpoint(); }
    } else {
      f.lstep = 0; setTimeout(() => { for (const q of PZ.lanternList) PZ.setLit(q, false); K.Snd.fail(); K.Snd.whisper({ x: lt.x, y: 1.5, z: lt.z }); K.UI.toast('Ein kalter Windstoß – alle Flammen erlöschen zugleich.'); if (K.AI) K.AI.hear(lt.x, lt.z, 16, 'puzzle'); }, 700);
    }
  };
  PZ.scroll = (L, mesh, k) => {
    use(L, mesh, 'Rollbild ansehen', () => {
      const f = F(); f.scrolls = f.scrolls || []; if (!f.scrolls.includes(k)) f.scrolls.push(k);
      const img = mesh.material.map.image; K.Snd.paper();
      K.UI.readDoc({ title: 'Rollbild', text: 'Ein Zeichen, gemalt mit schwarzer Tusche: ' + SYM[G().secret.order[k]] + '.\nDarunter in Rot die Zahl ' + (k + 1) + '.\n\n(Rollbilder gefunden: ' + f.scrolls.length + '/4)', img });
    });
  };

  // ---------- Brunnen (Level 3) ----------
  PZ.well = (L, x, z) => {
    const f = F(); const gr = K.grp(L.group, x, 0.82, z); for (let i = -3; i <= 3; i++) { K.mesh(gr, K.G.box, M.rust(), i * 0.2, 0, 0, 0.04, 0.04, 1.5); K.mesh(gr, K.G.box, M.rust(), 0, 0.02, i * 0.2, 1.5, 0.04, 0.04); }
    K.mesh(gr, K.G.box, M.brass(), 0.7, 0.05, 0, 0.08, 0.1, 0.06); gr.visible = !f.mirror;
    const hb = K.Levels.hitbox(L, x, 0.6, z, 1.7, 1.2, 1.7);
    use(L, hb, () => (f.mirror ? 'Der alte Brunnen' : K.Inv.has('key_well') ? 'Gitter aufschließen und Spiegel heraufziehen' : 'Brunnen – das Gitter ist abgeschlossen'), () => {
      if (f.mirror) return; if (!K.Inv.has('key_well')) { K.Snd.locked(null); K.UI.toast('Unten glänzt etwas. Das Gitter ist abgeschlossen.'); return; }
      K.Inv.remove('key_well'); gr.visible = false; f.mirror = true; K.Snd.unlock(null); K.Snd.creak({ x, y: 1, z }); if (K.AI) K.AI.hear(x, z, 12, 'well');
      setTimeout(() => { K.Inv.add('mirror'); K.Snd.pick(); K.UI.toast('🪞 Bronzespiegel heraufgezogen. Er ist eiskalt.'); }, 1200);
    });
  };

  // ---------- Schrein (Level 3) ----------
  const GIFTS = ['bell', 'mirror', 'rice', 'incense'];
  PZ.shrine = (L, x, z) => {
    const f = F(); const g = K.grp(L.group, x, 0, z); PZ.shrineG = g;
    K.mesh(g, K.G.box, M.lacquer(), 0, 0.35, 0, 1.6, 0.06, 0.5); for (const s of [-0.7, 0.7]) K.mesh(g, K.G.box, M.black(), s, 0.16, 0, 0.06, 0.32, 0.4);
    K.Col.addBox(x - 0.8, z - 0.25, x + 0.8, z + 0.25, 0.4);
    const gm = []; GIFTS.forEach((id, i) => { const m = K.mesh(g, new T.OctahedronGeometry(0.07, 0), new T.MeshStandardMaterial({ color: [0xc8a040, 0xb0a080, 0xf0f0e8, 0x8a4a20][i], metalness: 0.5, roughness: 0.4 }), -0.55 + i * 0.37, 0.45, 0); m.visible = !!f.offered; gm.push(m); });
    const smoke = K.mesh(g, new T.CylinderGeometry(0.01, 0.06, 1.2, 8, 1, true), new T.MeshBasicMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0.12, depthWrite: false }), 0.56, 1.0, 0); smoke.visible = !!f.offered; PZ.smoke = smoke;
    const hb = K.Levels.hitbox(L, x, 0.5, z, 1.7, 1.0, 0.7);
    use(L, hb, () => { if (f.offered) return 'Im Rauch: die Ziffer ' + G().secret.code[2]; const n = GIFTS.filter((q) => K.Inv.has(q)).length; return n ? 'Gaben darbringen (' + n + '/4)' : 'Gabentisch (4 Gaben fehlen)'; }, () => {
      if (f.offered) { K.UI.readDoc(G().docs.ziffer3); return; }
      const miss = GIFTS.filter((q) => !K.Inv.has(q)); if (miss.length) { K.Snd.fail(); K.UI.toast('Es fehlen noch: ' + miss.map((q) => K.Inv.ICONS[q] + ' ' + K.Inv.NAMES[q]).join(', '), 4.5); return; }
      GIFTS.forEach((q) => K.Inv.remove(q)); gm.forEach((m) => (m.visible = true)); smoke.visible = true; f.offered = true;
      K.Snd.bell({ x, y: 1.5, z }); K.Inv.addDoc(G().docs.ziffer3); G().checkpoint(false);
      setTimeout(() => { K.UI.readDoc(G().docs.ziffer3); }, 900);
      setTimeout(() => G().event('enrage'), 2500);
    });
  };

  // ---------- Zahlenschloss ----------
  PZ.keypad = (d) => {
    K.UI.keypad((code) => {
      if (code === G().secret.code.join('')) { K.Snd.good(); K.Doors.unlock(d); K.Doors.set(d, true, 'player'); F().gateOpen = true; K.UI.toast('Das Tor schwingt auf. RAUS HIER!', 4); return true; }
      K.Snd.fail(); if (K.AI) K.AI.hear(d.cx, d.cz, 14, 'keypad'); return false;
    });
  };

  PZ.update = (dt, t) => { for (const lt of PZ.lanternList) if (lt.lit) { const k = 0.8 + Math.sin(t * 13 + lt.x) * 0.15 + Math.sin(t * 31) * 0.05; lt.fl.color.setRGB(1 * k, 0.6 * k, 0.22 * k); } if (PZ.smoke && PZ.smoke.visible) PZ.smoke.rotation.y += dt; };
  PZ.reset = () => { PZ.lanternList = []; PZ.fb = null; PZ.smoke = null; };
})();
