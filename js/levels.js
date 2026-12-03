'use strict';
// WALROSS WALD – LevelManager: drei Stockwerke des Gasthauses (Erdgeschoss, Gästeflügel, Keller), verbunden durch begehbare Treppen.
// Grundrisse → RoomBuilder → Türen → Einrichtung (Belegungsraster, Wandplätze, viele Verstecke) → Lichter. Gesät → Speicherstände bleiben gültig.
(function () {
  const K = KG, T = K.T, M = K.M, P = K.Props;
  const LV = { names: ['Erdgeschoss – Empfang', 'Obergeschoss – Gästeflügel', 'Keller – Der Schrein'], count: 3 };
  K.Levels = LV;
  const RY = { n: 0, w: Math.PI / 2, s: Math.PI, e: Math.PI * 1.5 };

  // ---------- Dokumente ----------
  LV.docs = (G) => {
    const S = G.secret, need = G.need.ofuda, arrow = (b) => (b ? '▲ oben' : '▼ unten');
    const D = {
      hausordnung: { title: 'Hausordnung des Gasthauses im Walross-Wald', text: 'Willkommen im Gasthaus im Walross-Wald (海象の森旅館).\n\n1. Schuhe bleiben im Genkan.\n2. Das Onsen ist bis 23 Uhr geöffnet.\n3. Nach Mitternacht bitte nicht mehr durch die Flure laufen. Die Wände sind aus Papier.\n\n(Darunter, mit Bleistift gekritzelt:)\n„Es hört alles. Wenn du es auf dem Holz klatschen hörst – peta, peta – dann versteck dich im Wandschrank und halt den Atem an.“' },
      gaestebuch: { title: 'Gästebuch – letzte Seite', text: 'Zi. 104 – Ruslan: „Schönes Haus. Wo bekommt man hier nachts noch was zu essen?“\nZi. 105 – Richard: „Der Kiosk hat zu. In meinem Laden hätte es das nicht gegeben.“\nZi. 106 – Viktor: „Die Flure waren staubig. Ich habe gefegt. Gern geschehen.“\nZi. 107 – Daniel: „Kein Riesenrad, keine Achterbahn. Langweilig. Aber das Essen war gut.“\n\nIn roter Tinte, sauber geschrieben:\n„Vier Gäste. Eine Nacht. Der Wald hat Hunger. – Die Okami“' },
      notiz_strom: { title: 'Notiz an den Hausmeister', text: 'Wenn der Strom wieder ausfällt:\n\n1. Den Technikraum aufschließen (Schlüssel liegt in der Küche).\n2. ZWEI neue Sicherungen einsetzen. Eine liegt in der Vorratskammer, eine hat der Bademeister im Onsen.\n3. Die vier Hebel so stellen (von links nach rechts):\n\n   ' + S.pattern.map((b, i) => (i + 1) + ': ' + arrow(b)).join('\n   ') + '\n\nSonst fliegt alles sofort wieder raus. Und mach leise. Es mag den Lärm der Hebel nicht.' },
      ofuda: { title: 'Brief des Priesters', text: 'Verehrte Okami,\n\nwie gewünscht habe ich die Treppe nach oben versiegelt. Das Ding, das Sie „unseren Gast“ nennen, darf nicht in den Gästeflügel.\n\nSollte jemand das Siegel brechen wollen, braucht er ' + need + ' Ofuda (Schutzsiegel). Ich habe sie im ganzen Erdgeschoss versteckt – in Zimmern, Schränken, Küchen.\n\nUnd bitte: Lassen Sie nachts das Licht brennen. Im Dunkeln sieht es besser als wir.' },
      tagebuch107: { title: 'Tagebuch (Zimmer 107)', text: '23:40 – Das Licht flackert schon wieder. Jemand läuft auf dem Flur. Barfuß? Es klingt wie nasse Hände auf Holz.\n\n00:15 – Die Schiebetür stand einen Spalt offen. Ich habe sie zugemacht. Ich weiß, dass ich sie zugemacht hatte.\n\n00:52 – Es hat VIER Stimmen. Eine lacht, eine schimpft über Dreck, eine fragt nach Essen, eine summt eine Kirmesmelodie.\n\n01:10 – Ich gehe in den Wandschrank. Es geht vorbei, wenn man still ist. Meistens.\n\n01:30 – Es kann Treppen steigen. Oben ist man NICHT sicher.' },
      kueche: { title: 'Zettel am Kühlschrank', text: 'Personal: Der Lagerschlüssel für die Vorratskammer hängt NICHT mehr in der Küche. Ich habe ihn in die Wäschekammer gebracht, weil immer jemand nachts an den Reis geht.\n\nDer Technikschlüssel liegt auf dem Herd.' },
      laternen: { title: 'Notiz der Gärtnerin', text: 'Die vier Steinlaternen im Dachgarten müssen in der richtigen Reihenfolge entzündet werden, sonst gehen sie alle wieder aus.\n\nDie Okami hat die Reihenfolge auf vier Rollbilder gemalt und sie in den Gästezimmern aufgehängt: Jedes zeigt ein Zeichen (Mond, Fisch, Blatt, Kranich) und darunter eine Zahl.\n\nStreichhölzer liegen in der Wäschekammer.' },
      okami: { title: 'Tagebuch der Okami', text: 'Mein Mann hat den Wald betrogen. Der Wald nimmt sich jedes Jahr, was ihm zusteht.\n\nIn diesem Jahr kamen vier Gäste. Laute, seltsame Männer. Ich habe sie in einer Nacht zu einem gemacht – einen Körper, vier Köpfe voller Wut. Der Hausmeister mit dem Besen. Der Kaufmann. Der Mann aus dem Freizeitpark. Und der Hungrige.\n\nEs kriecht auf Händen und Füßen. Man hört es, bevor man es sieht: peta… peta… peta…\n\nDen Schlüssel zur Dienstbotentreppe (sie führt hinab in den Keller) habe ich hinter der Wand im Speisesaal versteckt. Dort, wo die Laternen ihn hinführen.' },
      puppen: { title: 'Zettel im Puppenzimmer', text: 'Die Hina-Puppen gehören der Tochter der Okami. Niemand weiß, wo die Tochter ist.\n\nWenn die Spieluhr spielt, nicht umdrehen. Die Puppen bewegen sich nur, wenn man nicht hinsieht.' },
      code1: { title: 'Brief des Brauers', text: 'Ich habe das Kellertor mit einem Zahlenschloss gesichert. Drei Ziffern. Die erste ist die Zahl der Fässer, die mein Vater hier gelagert hat:\n\n  ' + S.code[0] + '\n\nDie zweite steht an der Wand der Zellen. Die dritte zeigt nur der Schrein – wenn man ihm gibt, was er verlangt.' },
      code2: { title: 'In die Wand geritzt', text: 'Kratzspuren im Holz, darunter eine einzelne Ziffer, immer wieder nachgezogen:\n\n  ' + S.code[1] + '  ' + S.code[1] + '  ' + S.code[1] + '\n\n„Es ist die zweite. Merk sie dir. Ich komme hier nicht mehr raus.“' },
      schrein: { title: 'Gebetstafel', text: 'Vier Gaben will der Schrein:\n\n🔔 die Tempelglocke\n🪞 den Bronzespiegel\n🍚 die Reisschale\n🪔 das Räucherwerk\n\nWer sie darbringt, dem zeigt der Schrein das letzte Zeichen. Doch die Gaben wecken den Gast. Dann lauf.' },
      brunnen: { title: 'Notiz des Hausmeisters', text: 'Den Spiegel der Okami habe ich in den alten Brunnen gehängt, damit er nicht mehr in die Zimmer schaut.\n\nDas Gitter ist abgeschlossen. Der Schlüssel liegt in der Ahnenkammer im Westen.\n\nLagerschlüssel: im Heizraum.' }
    };
    for (const k in D) D[k].id = k;
    return D;
  };

  // ---------- Einrichtungs-Hilfe ----------
  function ctx(plan, L, rng, G) {
    const W = plan.w, D = plan.d, occ = new Uint8Array(W * D);
    const C = { plan, L, rng, occ, W, D, G };
    C.free = (x, z) => x >= 0 && z >= 0 && x < W && z < D && !occ[z * W + x];
    C.mark = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z < z1; z++) for (let x = Math.floor(x0); x < x1; x++) if (x >= 0 && z >= 0 && x < W && z < D) occ[z * W + x] = 1; };
    C.areaFree = (x0, z0, x1, z1, ri) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (!C.free(x, z) || (ri !== undefined && plan.at(x, z) !== ri)) return false; return true; };
    C.take = (x0, z0, x1, z1, ri) => { if (!C.areaFree(x0, z0, x1, z1, ri)) return false; C.mark(x0, z0, x1, z1); return true; };
    C.wall = (t, x, z) => (t === 'h' ? L.hB[z * W + x] : L.vB[z * (W + 1) + x]) === 1;
    for (const d of plan.doors) for (const [t, x, z] of d.edges) { if (t === 'h') C.mark(x, z - 1, x + 1, z + 1); else C.mark(x - 1, z, x + 1, z + 1); }
    for (const k of plan.opens.keys()) { const [t, xs, zs] = k.split(','); const x = +xs, z = +zs; if (t === 'h') C.mark(x, z - 1, x + 1, z + 1); else C.mark(x - 1, z, x + 1, z + 1); }
    C.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // Wandplatz: len Zellen entlang einer Wand, dep Zellen tief
    C.slot = (r, len, dep, opt = {}) => {
      const cands = [];
      for (const [x0, z0, x1, z1] of r.rects) {
        for (let x = x0; x + len <= x1; x++) { cands.push({ side: 'n', x, z: z0 }); cands.push({ side: 's', x, z: z1 }); }
        for (let z = z0; z + len <= z1; z++) { cands.push({ side: 'w', x: x0, z }); cands.push({ side: 'e', x: x1, z }); }
      }
      C.shuffle(cands);
      for (const c of cands) {
        if (opt.side && !opt.side.includes(c.side)) continue;
        let ok = true; const cells = [];
        for (let i = 0; i < len && ok; i++) for (let k = 0; k < dep && ok; k++) {
          let cx, cz;
          if (c.side === 'n' || c.side === 's') { const ex = c.x + i; if (!C.wall('h', ex, c.z)) ok = false; cx = ex; cz = c.side === 'n' ? c.z + k : c.z - 1 - k; }
          else { const ez = c.z + i; if (!C.wall('v', c.x, ez)) ok = false; cz = ez; cx = c.side === 'w' ? c.x + k : c.x - 1 - k; }
          if (!C.free(cx, cz) || plan.at(cx, cz) !== r.i) ok = false; cells.push([cx, cz]);
        }
        if (!ok) continue;
        for (const [cx, cz] of cells) occ[cz * W + cx] = 1;
        const mid = c.side === 'n' || c.side === 's' ? c.x + len / 2 : c.z + len / 2;
        return { side: c.side, ry: RY[c.side], at: (dd) => (c.side === 'n' ? [mid, c.z + dd] : c.side === 's' ? [mid, c.z - dd] : c.side === 'w' ? [c.x + dd, mid] : [c.x - dd, mid]) };
      }
      return null;
    };
    C.cell = (r, mark) => { const cs = []; for (const [x0, z0, x1, z1] of r.rects) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (C.free(x, z)) cs.push([x, z]); if (!cs.length) return null; const c = cs[Math.floor(rng() * cs.length)]; if (mark !== false) C.mark(c[0], c[1], c[0] + 1, c[1] + 1); return { x: c[0] + 0.5, z: c[1] + 0.5 }; };
    C.center = (r) => { const [x0, z0, x1, z1] = r.rects[0]; return [(x0 + x1) / 2, (z0 + z1) / 2]; };
    C.pk = (x, y, z, kind, item, extra) => { const p = P.pickup(x, y, z, kind, item); p.id = L.inter.length - 1; if (extra) Object.assign(p, extra); return p; };
    C.doc = (r, id, y) => { const c = r.x !== undefined ? r : C.cell(r); if (!c) return null; return C.pk(c.x, y || 0, c.z, 'doc', 'doc', { doc: G.docs[id], label: 'Lesen: ' + G.docs[id].title }); };
    C.item = (r, kind, item, extra) => { const c = C.cell(r); if (!c) return null; return C.pk(c.x + K.lerp(-0.2, 0.2, rng()), 0, c.z + K.lerp(-0.2, 0.2, rng()), kind, item, extra); };
    return C;
  }

  // Zimmer: zwei Wandschränke (Verstecke), Tokonoma, Tisch oder Futon
  function tatamiRoom(C, r, o = {}) {
    const rng = C.rng;
    for (let i = 0; i < (o.closets || 2); i++) { const s = C.slot(r, 2, 1); if (s) { const [x, z] = s.at(0.43); P.closet(x, z, s.ry, C.L); } }
    if (rng() < 0.8 || o.toko) { const s2 = C.slot(r, 2, 1); if (s2) { const [x, z] = s2.at(0.45); P.tokonoma(x, z, s2.ry, o.scroll !== undefined ? o.scroll : Math.floor(rng() * 4)); } }
    const [cx, cz] = C.center(r);
    if (rng() < 0.45) { if (C.take(Math.floor(cx - 0.6), Math.floor(cz - 1), Math.ceil(cx + 0.6), Math.ceil(cz + 1), r.i)) P.futon(cx, cz, rng() < 0.5 ? 0 : Math.PI / 2, rng() < 0.4); }
    else if (C.take(Math.floor(cx - 1), Math.floor(cz - 1), Math.ceil(cx + 1), Math.ceil(cz + 1), r.i)) { P.lowTable(cx, cz, 0, rng() < 0.5); const cols = [0x5a1c22, 0x2a3a5a, 0x4a3a1a]; for (const [dx, dz] of [[-0.75, 0], [0.75, 0]]) P.cushion(cx + dx, cz + dz, cols[Math.floor(rng() * 3)]); }
    if (rng() < 0.5) { const s = C.slot(r, 3, 1); if (s) { const [x, z] = s.at(0.3); P.byobu(x, z, s.ry); } }
    if (rng() < 0.4) { const c = C.cell(r); if (c) P.vase(c.x, 0, c.z, rng() < 0.5); }
    if (o.blood && rng() < 0.5) { const c = C.cell(r, false); if (c) P.bloodPool(c.x, c.z, 0.3 + rng() * 0.3); }
  }
  function storeRoom(C, r, n, o = {}) { for (let i = 0; i < n; i++) { const s = C.slot(r, 2, 1); if (s) { const [x, z] = s.at(0.27); P.shelf(x, z, s.ry, 2); } } const k = o.crates === undefined ? 2 : o.crates; for (let i = 0; i < k; i++) { const c = C.cell(r); if (c) { if (C.rng() < 0.6) P.crate(c.x, c.z, 0.3 + C.rng() * 0.12); else P.barrel(c.x, c.z); } } }
  function lockers(C, r, n) { for (let i = 0; i < n; i++) { const s = C.slot(r, 1, 1); if (s) { const [x, z] = s.at(0.3); P.locker(x, z, s.ry); } } }
  function hallClosets(C, r, n) { for (let i = 0; i < n; i++) { const s = C.slot(r, 2, 1); if (s) { const [x, z] = s.at(0.43); P.closet(x, z, s.ry, C.L); } } }

  // Lichtanker bekommen sichtbare Lampen
  function lampify(C) {
    const L = C.L, rng = C.rng;
    for (const a of L.lights) { if (a.deco) continue;
      if (a.kind === 'andon') {
        const [x0, z0, x1, z1] = a.room.rects[0]; const opts = [[x0 + 0.7, z0 + 0.7], [x1 - 0.7, z0 + 0.7], [x0 + 0.7, z1 - 0.7], [x1 - 0.7, z1 - 0.7]];
        for (const [x, z] of opts) if (C.free(Math.floor(x), Math.floor(z))) { a.x = x; a.z = z; break; }
        C.mark(Math.floor(a.x), Math.floor(a.z), Math.floor(a.x) + 1, Math.floor(a.z) + 1);
        P.andon(a.x, a.z, true); a.battery = true;
      } else if (a.kind === 'chochin') { a.red = rng() < 0.18; P.chochin(a.x, a.y, a.z, a.red, true); }
      else if (a.kind === 'pendant') P.pendant(a.x, a.y, a.z, true);
      else if (a.kind === 'candle') { if (C.free(Math.floor(a.x), Math.floor(a.z))) { P.B.box(M.darkWood(), a.x - 0.12, 0, a.z - 0.12, a.x + 0.12, 0.98, a.z + 0.12); K.Col.addBox(a.x - 0.12, a.z - 0.12, a.x + 0.12, a.z + 0.12, 1); C.mark(Math.floor(a.x), Math.floor(a.z), Math.floor(a.x) + 1, Math.floor(a.z) + 1); P.candle(a.x, 0.98, a.z); } else { P.candle(a.x, 2.0, a.z); } a.y = 1.2; }
      else P.bulb(a.x, a.y, a.z, true);
      const lm = L.lampMeshes[L.lampMeshes.length - 1]; a.mesh = lm.m; a.onMat = lm.m.material; a.offMat = a.kind === 'candle' ? M.black() : M.lanternOff();
      a.baseFlicker = a.flicker = rng() < (C.flick || 0.1);
    }
  }
  function litLantern(C, x, z) { const sl = P.stoneLantern(x, z); const fm = new T.MeshBasicMaterial({ color: 0xffa040 }); sl.fire.material = fm; sl.fire2.material = fm; C.L.lights.push({ room: K.Col.roomAt(x, z), kind: 'candle', x, y: 1.3, z, boost: 1.4, deco: true }); C.mark(Math.floor(x) - 1, Math.floor(z) - 1, Math.floor(x) + 1, Math.floor(z) + 1); }

  // ---------- Begehbare Treppe ----------
  // room: schmaler Treppenraum; dir: Laufrichtung vom Eingang weg; up: hoch/runter; oben/unten angekommen → anderes Stockwerk
  function stairway(C, o) {
    const L = C.L, r = o.room, [x0, z0, x1, z1] = r.rects[0];
    const run = o.run || 6, rise = 3.2, n = 16, sh = rise / n, sd = run / n, sign = o.up ? 1 : -1;
    let ex, ez, dx, dz, w, len, ry;
    if (o.dir === 'n') { ex = (x0 + x1) / 2; ez = z1; dx = 0; dz = -1; w = x1 - x0; len = z1 - z0; ry = 0; }
    else if (o.dir === 's') { ex = (x0 + x1) / 2; ez = z0; dx = 0; dz = 1; w = x1 - x0; len = z1 - z0; ry = Math.PI; }
    else if (o.dir === 'e') { ex = x0; ez = (z0 + z1) / 2; dx = 1; dz = 0; w = z1 - z0; len = x1 - x0; ry = Math.PI * 1.5; }
    else { ex = x1; ez = (z0 + z1) / 2; dx = -1; dz = 0; w = z1 - z0; len = x1 - x0; ry = Math.PI / 2; }
    const F = P.frame(ex, ez, ry), hw = w / 2, wood = M.darkWood(), wall = M.wallOld();
    if (o.up) {
      for (let i = 0; i < n; i++) { F.box(wood, -hw, 0, -(0.2 + (i + 1) * sd), hw, (i + 1) * sh, -(0.2 + i * sd)); F.box(M.lightWood(), -hw, (i + 1) * sh - 0.02, -(0.2 + (i + 1) * sd) - 0.02, hw, (i + 1) * sh + 0.005, -(0.2 + (i + 1) * sd) + 0.04); }
      F.box(wood, -hw, 0, -len, hw, rise, -(0.2 + run));
      F.box(M.black(), -0.85, rise, -len, 0.85, rise + 2.15, -len + 0.04);
    } else {
      F.box(wood, -hw, -0.06, -0.2, hw, 0, 0);
      for (let i = 0; i < n; i++) { F.box(wood, -hw, -(rise + 0.3), -(0.2 + (i + 1) * sd), hw, -(i + 1) * sh, -(0.2 + i * sd)); F.box(M.lightWood(), -hw, -(i + 1) * sh - 0.02, -(0.2 + i * sd) - 0.04, hw, -(i + 1) * sh + 0.005, -(0.2 + i * sd) + 0.02); }
      F.box(wood, -hw, -(rise + 0.3), -len, hw, -rise, -(0.2 + run));
      for (const s of [-1, 1]) F.box(wall, s < 0 ? -hw - 0.1 : hw, -(rise + 0.4), -len, s < 0 ? -hw : hw + 0.1, 0, 0);
      F.box(wall, -hw, -(rise + 0.4), -len - 0.1, hw, 0, -len);
      F.box(M.black(), -0.85, -rise, -len + 0.001, 0.85, -rise + 2.15, -len + 0.04);
    }
    // Handläufe (schräg) + Pfosten
    const g = F.grp(), ang = Math.atan2(rise, run), Lr = Math.hypot(run, rise);
    for (const s of [-1, 1]) {
      K.mesh(g, K.G.box, wood, s * (hw - 0.07), sign * rise / 2 + 0.9, -(0.2 + run / 2), 0.06, 0.07, Lr, sign * ang, 0, 0);
      for (let i = 0; i <= n; i += 4) K.mesh(g, K.G.box, wood, s * (hw - 0.07), sign * i * sh + 0.45, -(0.2 + i * sd), 0.05, 0.9, 0.05);
    }
    C.mark(x0, z0, x1, z1);
    const ramp = { ex, ez, dx, dz, run, rise, sign, rect: [x0, z0, x1, z1] };
    L.ramps.push(ramp);
    L.stairs.push({ id: o.id, to: o.to, toId: o.toId, up: !!o.up, ramp, inner: { x: ex + dx * 1.2, z: ez + dz * 1.2 }, arrive: { x: ex - dx * 1.4, z: ez - dz * 1.4, yaw: Math.atan2(dx, dz) } });
  }

  // ---------- gemeinsamer Aufbau ----------
  function assemble(G, plan, decorate, opt) {
    const L = new K.RoomBuilder(K.scene).build(plan);
    K.scene.add(L.group); L.opt = opt; L.inter = []; L.hides = []; L.decals = []; L.lampMeshes = []; L.events = []; L.uses = []; L.ramps = []; L.stairs = [];
    K.Col.setLevel(L); K.Doors.build(plan, L);
    const rng = K.srng(G.seed * 31 + opt.n * 977 + 5);
    P.begin(L); const C = ctx(plan, L, rng, G); C.flick = opt.flick; L.C = C;
    decorate(C, L, plan);
    lampify(C);
    P.end();
    L.rooms = plan.rooms; L.byName = {}; for (const r of plan.rooms) L.byName[r.name] = r;
    return L;
  }
  LV.usable = (L, mesh, label, use, enabled) => { const it = { label, use, enabled }; mesh.traverse ? mesh.traverse((m) => { if (m.isMesh) m.userData.inter = it; }) : (mesh.userData.inter = it); L.uses.push(it); return it; };
  LV.hitbox = (L, x, y, z, w, h, d) => K.mesh(L.group, K.G.box, new T.MeshBasicMaterial({ visible: false }), x, y, z, w, h, d);
  function litRooms(plan, rng, p, always) { for (const r of plan.rooms) r.lit = always.includes(r.type) || rng() < p; }
  function spread(C, rooms, kind, item, n) { const pool = C.shuffle(rooms.slice()); for (let i = 0; i < n; i++) C.item(pool[i % pool.length], kind, item); }

  // =====================================================================
  // EBENE 1 – ERDGESCHOSS / EMPFANG
  // =====================================================================
  function level1(G) {
    const p = new K.LevelPlan(80, 64);
    const ring = p.room('corridor', 'Flur', 12, 14, 72, 17); p.rect(ring, 12, 41, 72, 44); p.rect(ring, 12, 17, 15, 41); p.rect(ring, 69, 17, 72, 41);
    const eng = p.room('engawa', 'Engawa', 31, 17, 53, 19); p.rect(eng, 31, 39, 53, 41); p.rect(eng, 31, 19, 33, 39); p.rect(eng, 51, 19, 53, 39);
    p.room('garden', 'Innenhof', 33, 19, 51, 39);
    const hall = p.room('hall', 'Speisesaal', 15, 17, 31, 29);
    const kitchen = p.room('kitchen', 'Küche', 15, 29, 25, 41);
    const pantry = p.room('storage', 'Vorratskammer', 25, 29, 31, 41);
    const onsen = p.room('bath', 'Onsen', 53, 17, 69, 29);
    const staff = p.room('office', 'Personalraum', 53, 29, 61, 41);
    const tech = p.room('tech', 'Technikraum', 61, 29, 69, 41);
    const g101 = p.room('tatami', 'Zimmer 101', 12, 44, 19, 52), g102 = p.room('tatami', 'Zimmer 102', 19, 44, 26, 52);
    const luggage = p.room('storage', 'Gepäckraum', 26, 44, 32, 52);
    p.room('lobby', 'Empfangshalle', 32, 44, 52, 57);
    const office = p.room('office', 'Rezeption', 52, 46, 60, 54);
    const g103 = p.room('tatami', 'Zimmer 103', 60, 44, 66, 52), g104 = p.room('tatami', 'Zimmer 104', 66, 44, 72, 52);
    p.room('genkan', 'Genkan', 36, 57, 48, 64);
    const g105 = p.room('tatami', 'Zimmer 105', 12, 5, 20, 14), g106 = p.room('tatami', 'Zimmer 106', 20, 5, 28, 14), g107 = p.room('old', 'Zimmer 107', 28, 5, 34, 14);
    const foyer = p.room('stairs', 'Treppenvorraum', 34, 8, 44, 14);
    const stW = p.room('stairs', 'Treppe nach oben', 38, 0, 41, 8, { h: 6.6 });
    const g108 = p.room('tatami', 'Zimmer 108', 44, 5, 52, 14), g109 = p.room('tatami', 'Zimmer 109', 52, 5, 60, 14);
    const linen = p.room('storage', 'Wäschekammer', 60, 5, 64, 14), g110 = p.room('old', 'Zimmer 110', 64, 5, 72, 14);
    const wA = p.room('old', 'Altes Zimmer', 4, 17, 12, 27), g111 = p.room('tatami', 'Zimmer 111', 4, 27, 12, 34), g112 = p.room('tatami', 'Zimmer 112', 4, 34, 12, 41);
    const g113 = p.room('tatami', 'Zimmer 113', 72, 17, 80, 27), laundry = p.room('storage', 'Wäscherei', 72, 27, 80, 41);
    // Türen
    p.door(41, 63, 's', { w: 2, type: 'wood', lock: 'barred', lockName: 'von außen verrammelt' });
    p.open(36, 57, 'n', 12); p.open(39, 44, 'n', 6);
    p.door(52, 50, 'w', { type: 'wood' }); p.door(32, 48, 'w', { type: 'wood' });
    p.door(15, 43, 's'); p.door(22, 43, 's'); p.door(63, 43, 's'); p.door(69, 43, 's', { type: 'fusuma' });
    p.door(16, 14, 'n'); p.door(24, 14, 'n'); p.door(31, 14, 'n', { type: 'fusuma' });
    p.door(38, 14, 'n', { w: 2, type: 'wood', lock: 'seal', lockName: 'Bannsiegel' });
    p.door(38, 8, 'n', { w: 2, type: 'gate', lock: 'power' });
    p.door(48, 14, 'n'); p.door(56, 14, 'n'); p.door(62, 14, 'n', { type: 'wood' }); p.door(68, 14, 'n', { type: 'fusuma' });
    p.door(12, 21, 'w', { type: 'fusuma' }); p.door(12, 30, 'w'); p.door(12, 37, 'w');
    p.door(71, 21, 'e'); p.door(71, 33, 'e', { type: 'wood' });
    p.door(15, 22, 'w', { w: 2, type: 'fusuma' }); p.door(31, 24, 'w', { w: 2 });
    p.door(20, 29, 'n', { type: 'wood' }); p.door(23, 41, 'n', { type: 'wood' });
    p.door(25, 35, 'w', { type: 'wood', lock: 'key_storage', lockName: 'Vorratskammer' });
    p.door(41, 17, 'n', { w: 2 }); p.door(41, 41, 'n', { w: 2 });
    p.door(69, 22, 'w', { type: 'wood' }); p.door(53, 25, 'w', { w: 2, type: 'glass' });
    p.door(57, 41, 'n', { type: 'wood' });
    p.door(69, 35, 'w', { type: 'metal', lock: 'key_tech', lockName: 'Technikraum' });
    p.open(33, 19, 'n', 18); p.open(33, 38, 's', 18); p.open(33, 19, 'w', 20); p.open(50, 19, 'e', 20);
    const rng = K.srng(G.seed + 11); litRooms(p, rng, 0.55, ['corridor', 'engawa', 'lobby', 'genkan', 'office', 'kitchen', 'bath']);
    stW.lit = true;

    return assemble(G, p, (C, L) => {
      const r = C.rng;
      stairway(C, { room: stW, dir: 'n', up: true, id: 'up', to: 1, toId: 'down' });
      // Genkan
      P.shoeShelf(36.3, 60.5, Math.PI / 2, 5); C.mark(36, 58, 37, 63); P.shoeShelf(47.7, 60.5, Math.PI * 1.5, 5); C.mark(47, 58, 48, 63);
      P.B.box(M.darkWood(), 36, 0, 57, 48, 0.18, 57.35);
      for (let i = 0; i < 3; i++) P.B.box(M.stone(), 41 + i * 0.7 - 0.2, 0, 62.3, 41 + i * 0.7 + 0.25, 0.04, 62.8);
      // Empfangshalle
      P.counter(49.5, 50, Math.PI * 1.5, 5); C.mark(49, 47, 50, 53);
      const phone = K.grp(L.group, 49.5, 1.06, 48.3); K.mesh(phone, K.G.box, M.black(), 0, 0.05, 0, 0.18, 0.1, 0.22); K.mesh(phone, K.G.box, M.black(), 0, 0.12, 0, 0.06, 0.04, 0.24); L.phone = { x: 49.5, z: 48.3 };
      C.doc({ x: 49.6, z: 51.6 }, 'gaestebuch', 1.07);
      for (const [x, z] of [[35, 48], [35, 53]]) { P.B.box(M.cloth(0x3a1a1a), x - 0.8, 0, z - 0.45, x + 0.8, 0.42, z + 0.45); P.B.box(M.cloth(0x3a1a1a), x - 0.8, 0.42, z - 0.45, x - 0.6, 0.85, z + 0.45); K.Col.addBox(x - 0.8, z - 0.45, x + 0.8, z + 0.45, 0.85); C.mark(x - 1, z - 1, x + 1, z + 1); }
      P.lowTable(37, 50.5, Math.PI / 2); C.mark(36, 49, 38, 52); C.doc({ x: 37, z: 50.3 }, 'hausordnung', 0.36);
      P.byobu(34, 55.6, 0); C.mark(32, 55, 36, 57);
      P.vase(32.5, 0, 44.6, true); P.vase(51.5, 0, 56.5, true); P.scroll(35, 1.6, 44.07, 0, 3);
      // Rezeption
      P.counter(56, 47, 0, 4); C.mark(54, 46, 58, 48);
      C.pk(56.3, 1.07, 47, 'flash', 'flash', { onTake: () => G.event('blackout') }); C.pk(55.2, 1.07, 47.05, 'battery', 'battery');
      const sh = C.slot(office, 2, 1, { side: ['e', 's'] }); if (sh) { const [x, z] = sh.at(0.27); P.shelf(x, z, sh.ry, 2); }
      lockers(C, office, 1);
      // Speisesaal
      for (const z of [21, 25]) { P.B.box(M.lacquer(), 18, 0.3, z - 0.45, 29, 0.36, z + 0.45); K.Col.addBox(18, z - 0.45, 29, z + 0.45, 0.36); for (let x = 18.6; x < 29; x += 1.2) { P.cushion(x, z - 0.95, 0x5a1c22); P.cushion(x, z + 0.95, 0x5a1c22); } C.mark(18, z - 1, 29, z + 2); }
      const tk = C.slot(hall, 2, 1, { side: ['n'] }); if (tk) { const [x, z] = tk.at(0.45); P.tokonoma(x, z, tk.ry, 1); }
      hallClosets(C, hall, 2);
      // Küche
      P.kitchenRow(19, 40.6, Math.PI, 6); C.mark(16, 40, 22, 41);
      P.stove(15.5, 34, Math.PI / 2); C.mark(15, 33, 16, 35);
      P.kitchenRow(24.6, 31.5, Math.PI * 1.5, 3); C.mark(24, 30, 25, 33);
      P.B.box(M.midWood(), 18.5, 0, 33, 21.5, 0.85, 35); K.Col.addBox(18.5, 33, 21.5, 35, 0.85); C.mark(18, 33, 22, 35);
      C.pk(15.55, 0.81, 34, 'key', 'key_tech', { label: 'Aufheben: Technikschlüssel' });
      C.doc({ x: 19, z: 40.6 }, 'kueche', 0.9);
      lockers(C, kitchen, 2);
      // Vorratskammer
      storeRoom(C, pantry, 3, { crates: 3 }); C.item(pantry, 'fuse', 'fuse');
      // Onsen
      P.tub(61, 22, 10, 6); C.mark(56, 19, 66, 25);
      for (let i = 0; i < 5; i++) P.stool(54.5 + i * 0.9, 27.6);
      C.mark(54, 27, 59, 29); lockers(C, onsen, 3);
      C.pk(67.5, 0, 27.6, 'fuse', 'fuse');
      // Personalraum
      lockers(C, staff, 4); P.lowTable(57, 35, 0, true); C.mark(56, 34, 59, 37); C.doc({ x: 57.2, z: 35 }, 'notiz_strom', 0.36);
      // Technikraum
      K.Puzzle.fuseBox(L, 61.12, 33, Math.PI / 2); C.mark(61, 32, 63, 35);
      storeRoom(C, tech, 2, { crates: 2 });
      // Gepäckraum, Wäsche
      lockers(C, luggage, 3); storeRoom(C, luggage, 0, { crates: 4 });
      storeRoom(C, linen, 2, { crates: 0 }); C.item(linen, 'key', 'key_storage', { label: 'Aufheben: Lagerschlüssel' });
      storeRoom(C, laundry, 2, { crates: 3 }); lockers(C, laundry, 2);
      // Innenhof
      P.pond(42, 29, 6, 4); C.mark(38, 26, 46, 32);
      for (const [x, z, s] of [[35, 21, 1.1], [49, 37, 1], [35.5, 36.5, 0.9], [48.5, 21.5, 1.2]]) { P.pine(x, z, s); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      for (const [x, z] of [[38, 22], [46, 36]]) litLantern(C, x, z);
      for (let i = 0; i < 8; i++) P.rock(34 + r() * 16, 20 + r() * 18, 0.15 + r() * 0.15);
      // Gästezimmer + Flurschränke
      for (const g of [g101, g102, g103, g104, g105, g106, g108, g109, g111, g112, g113]) tatamiRoom(C, g, { blood: true });
      tatamiRoom(C, g107, { closets: 3 }); C.doc(g107, 'tagebuch107', 0);
      tatamiRoom(C, g110, { toko: true, scroll: 3 }); P.decalWall(68, 1.4, 5.07, 0, 'hand', 0.3);
      tatamiRoom(C, wA, { blood: true }); P.dollStand(8, 17.4, 0);
      C.doc(g112, 'ofuda', 0);
      hallClosets(C, ring, 8); hallClosets(C, foyer, 1);
      // Spuren
      P.footprints(40, 42.5, 16, 42.5, 22); P.footprints(13.5, 40, 13.5, 18, 18);
      P.decalWall(30.93, 1.2, 26.5, -Math.PI / 2, 'hand'); P.decalWall(57, 1.5, 16.93, Math.PI, 'hand', 0.26);
      for (const [x, z] of [[58, 42], [26, 15.5], [13.5, 27]]) P.bloodPool(x, z, 0.25 + r() * 0.3);
      // Ofuda + Batterien
      spread(C, [g101, g102, g103, g104, g105, g106, g108, g109, g110, g111, g112, g113, wA, laundry, hall, luggage, linen, g107, staff], 'ofuda', 'ofuda', G.need.ofuda + G.need.extra);
      spread(C, [g101, g104, g106, g109, g111, g113, laundry, staff, kitchen], 'battery', 'battery', G.need.batt);
      L.start = { x: 42, z: 61.5, yaw: 0 }; L.monsterStart = { x: 41, z: 15.5 };
      L.scripts = [{ room: 'Zimmer 107', ev: 'knock' }, { room: 'Altes Zimmer', ev: 'giggle' }, { room: 'Onsen', ev: 'drip' }, { room: 'Innenhof', ev: 'chime' }, { room: 'Speisesaal', ev: 'shadow' }, { room: 'Treppenvorraum', ev: 'steps' }];
    }, { n: 0, moon: true, amb: 'hotel', flick: 0.08 });
  }

  // =====================================================================
  // EBENE 2 – OBERGESCHOSS / GÄSTEFLÜGEL
  // =====================================================================
  function level2(G) {
    const p = new K.LevelPlan(76, 58);
    const ring = p.room('corridor', 'Flur', 10, 8, 66, 11); p.rect(ring, 10, 45, 66, 48); p.rect(ring, 10, 11, 13, 45); p.rect(ring, 63, 11, 66, 45); p.rect(ring, 36, 40, 40, 45);
    const eng = p.room('engawa', 'Engawa', 24, 16, 52, 18); p.rect(eng, 24, 38, 52, 40); p.rect(eng, 24, 18, 26, 38); p.rect(eng, 50, 18, 52, 38);
    p.room('garden', 'Dachgarten', 26, 18, 50, 38);
    const n1 = p.room('tatami', 'Zimmer 201', 24, 11, 31, 16), n2 = p.room('tatami', 'Zimmer 202', 31, 11, 38, 16), n3 = p.room('tatami', 'Zimmer 203', 38, 11, 45, 16), n4 = p.room('tatami', 'Zimmer 204', 45, 11, 52, 16);
    const linen = p.room('storage', 'Wäschekammer', 13, 11, 24, 16); p.rect(linen, 18, 16, 24, 21);
    p.room('old', 'Verborgene Kammer', 13, 16, 18, 21);
    const hall = p.room('hall', 'Speisesaal', 13, 21, 24, 33);
    const dolls = p.room('old', 'Puppenzimmer', 13, 33, 24, 45);
    const okami = p.room('old', 'Zimmer der Okami', 52, 11, 63, 20);
    const e5 = p.room('tatami', 'Zimmer 205', 52, 20, 63, 27), e6 = p.room('tatami', 'Zimmer 206', 52, 27, 63, 34), e7 = p.room('tatami', 'Zimmer 207', 52, 34, 63, 45);
    const s8 = p.room('tatami', 'Zimmer 208', 24, 40, 36, 45), s9 = p.room('tatami', 'Zimmer 209', 40, 40, 52, 45);
    const o10 = p.room('tatami', 'Zimmer 210', 10, 2, 19, 8), o11 = p.room('tatami', 'Zimmer 211', 19, 2, 28, 8), o12 = p.room('old', 'Zimmer 212', 28, 2, 37, 8), o13 = p.room('tatami', 'Zimmer 213', 37, 2, 46, 8);
    const bath = p.room('bath', 'Familienbad', 46, 2, 56, 8), o14 = p.room('tatami', 'Zimmer 214', 56, 2, 66, 8);
    const down = p.room('stairs', 'Treppe nach unten', 36, 48, 39, 56, { noFloor: true });
    const serv = p.room('stairs', 'Dienstbotentreppe', 66, 20, 74, 23, { noFloor: true });
    // Türen
    p.door(27, 15, 's'); p.door(34, 15, 's'); p.door(41, 15, 's', { type: 'fusuma' }); p.door(48, 15, 's');
    p.open(26, 18, 'n', 24); p.open(26, 37, 's', 24); p.open(26, 18, 'w', 20); p.open(49, 18, 'e', 20);
    p.door(37, 39, 's', { w: 2 });
    p.door(13, 26, 'w', { w: 2, type: 'fusuma' }); p.door(24, 27, 'w', { w: 2 });
    p.door(14, 21, 'n', { w: 2, type: 'secret', lock: 'puzzle', wallMat: K.M.wall() });
    p.door(16, 11, 'n', { type: 'wood' });
    p.door(13, 38, 'w', { type: 'fusuma' }); p.door(24, 35, 'w');
    p.door(63, 15, 'w', { type: 'wood' }); p.door(52, 18, 'w');
    p.door(52, 23, 'w'); p.door(52, 30, 'w', { type: 'fusuma' }); p.door(52, 36, 'w');
    p.door(36, 42, 'w'); p.door(40, 42, 'w');
    p.door(14, 8, 'n'); p.door(23, 8, 'n'); p.door(32, 8, 'n', { type: 'fusuma' }); p.door(41, 8, 'n'); p.door(50, 8, 'n', { type: 'glass' }); p.door(60, 8, 'n');
    p.open(36, 48, 'n', 3);
    p.door(66, 21, 'w', { w: 2, type: 'fusuma', lock: 'key_okami', lockName: 'Dienstbotentreppe' });
    const rng = K.srng(G.seed + 22); litRooms(p, rng, 0.5, ['corridor', 'engawa', 'stairs', 'hall']);
    return assemble(G, p, (C, L) => {
      const r = C.rng, S = G.secret;
      stairway(C, { room: down, dir: 's', up: false, id: 'down', to: 0, toId: 'up' });
      stairway(C, { room: serv, dir: 'e', up: false, id: 'serv', to: 2, toId: 'up3' });
      // Dachgarten mit Symbol-Laternen
      P.pond(38, 28, 6, 4); C.mark(35, 26, 41, 30);
      for (const [x, z, s] of [[28, 20, 1.1], [48, 36, 1], [33, 35.5, 0.8], [44, 20.5, 1.1]]) { P.pine(x, z, s); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      for (let i = 0; i < 10; i++) P.rock(27 + r() * 22, 19 + r() * 18, 0.12 + r() * 0.15);
      const lpos = [[30.5, 22.5], [45.5, 22.5], [30.5, 33.5], [45.5, 33.5]], syms = C.shuffle([0, 1, 2, 3]);
      K.Puzzle.lanterns(L, lpos.map(([x, z], i) => ({ x, z, sym: syms[i] })));
      for (const [x, z] of lpos) C.mark(Math.floor(x) - 1, Math.floor(z) - 1, Math.floor(x) + 1, Math.floor(z) + 1);
      P.torii(38, 37.3, 0, 0.9);
      // Gästezimmer (4 mit Rollbildern)
      const guest = [n1, n2, n3, n4, e5, e6, e7, s8, s9, o10, o11, o13, o14];
      const scrollRooms = C.shuffle(guest.slice()).slice(0, 4);
      for (const g of guest) tatamiRoom(C, g, { blood: true });
      scrollRooms.forEach((g, k) => { const s = C.slot(g, 1, 1); let x, z, ry; if (s) { [x, z] = s.at(0.035); ry = s.ry; } else { const c = C.center(g); x = c[0]; z = g.rects[0][1] + 0.035; ry = 0; } const m = P.scroll(x, 1.45, z, ry, 0, P.symbolTex(S.order[k], k)); K.Puzzle.scroll(L, m, k); });
      tatamiRoom(C, o12, { closets: 3 });
      // Wäschekammer
      storeRoom(C, linen, 3, { crates: 1 }); lockers(C, linen, 2); C.item(linen, 'matches', 'matches'); C.doc(linen, 'laternen', 0);
      // Speisesaal + Geheimwand
      C.mark(14, 21, 16, 23);
      for (const z of [26, 29.5]) { P.B.box(M.lacquer(), 15, 0.3, z - 0.4, 22, 0.36, z + 0.4); K.Col.addBox(15, z - 0.4, 22, z + 0.4, 0.36); for (let x = 15.5; x < 22; x += 1.1) { P.cushion(x, z - 0.85, 0x2a3a5a); P.cushion(x, z + 0.85, 0x2a3a5a); } C.mark(15, z - 1, 22, z + 2); }
      P.tokonoma(20, 21.45, 0, 2); C.mark(19, 21, 21, 22);
      hallClosets(C, hall, 1);
      P.candle(14.0, 0, 17.0); P.candle(17.1, 0, 20.2);
      C.pk(15.5, 0, 18.3, 'key', 'key_okami', { label: 'Aufheben: Schlüssel der Okami' });
      P.decalWall(15.5, 1.3, 16.07, 0, 'hand', 0.35); P.decalWall(13.07, 1.6, 18.5, Math.PI / 2, 'hand', 0.3);
      // Puppenzimmer
      P.dollStand(18.5, 33.4, 0); C.mark(17, 33, 20, 35);
      tatamiRoom(C, dolls, {}); C.doc(dolls, 'puppen', 0); L.musicBox = { x: 18.5, z: 34 };
      // Okami
      tatamiRoom(C, okami, { closets: 2, toko: true, scroll: 3 }); C.doc(okami, 'okami', 0);
      // Familienbad
      P.tub(51, 4.5, 6, 3); C.mark(48, 3, 54, 6); lockers(C, bath, 2);
      hallClosets(C, ring, 9);
      // Spuren
      P.footprints(11.5, 44, 11.5, 12, 26); P.footprints(30, 9.5, 60, 9.5, 24);
      for (const [x, z] of [[25, 30], [51, 25], [38, 46.5]]) P.bloodPool(x, z, 0.3 + r() * 0.3);
      P.decalWall(23.93, 1.3, 31, -Math.PI / 2, 'hand');
      spread(C, guest.concat([o12, okami, linen, dolls]), 'battery', 'battery', G.need.batt);
      L.monsterStart = { x: 11.5, z: 9.5 };
      L.scripts = [{ room: 'Puppenzimmer', ev: 'musicbox' }, { room: 'Dachgarten', ev: 'chime' }, { room: 'Zimmer 212', ev: 'knock' }, { room: 'Speisesaal', ev: 'shadow' }, { room: 'Zimmer der Okami', ev: 'whisper' }];
    }, { n: 1, moon: true, amb: 'garden', flick: 0.12 });
  }

  // =====================================================================
  // EBENE 3 – KELLER / SCHREIN
  // =====================================================================
  function level3(G) {
    const p = new K.LevelPlan(64, 56);
    const tun = p.room('tunnel', 'Gang', 30, 9, 33, 40); p.rect(tun, 8, 18, 56, 21); p.rect(tun, 8, 37, 56, 40); p.rect(tun, 8, 21, 11, 37); p.rect(tun, 53, 21, 56, 37); p.rect(tun, 30, 40, 33, 47);
    const up = p.room('stairs', 'Treppe nach oben', 30, 0, 33, 9, { h: 6.6, wall: 'wallStone' });
    const sake = p.room('cellar', 'Sakekeller', 12, 6, 26, 18);
    const store = p.room('storage', 'Lager', 36, 6, 52, 18);
    const well = p.room('cellar', 'Brunnenraum', 11, 21, 30, 37);
    const shrine = p.room('shrine', 'Schrein', 33, 21, 53, 37);
    const boiler = p.room('tech', 'Heizraum', 10, 40, 26, 50);
    const cells = p.room('cellar', 'Zellen', 36, 40, 54, 50);
    p.room('tunnel', 'Ausgang', 28, 47, 35, 56);
    const ahnen = p.room('shrine', 'Ahnenkammer', 0, 21, 8, 37);
    const water = p.room('cellar', 'Wasserspeicher', 56, 21, 64, 37);
    p.open(30, 9, 'n', 3); p.open(30, 47, 'n', 3);
    p.door(18, 17, 's', { type: 'wood' }); p.door(43, 17, 's', { type: 'wood', lock: 'key_storage', lockName: 'Lager' });
    p.door(11, 28, 'w', { type: 'wood' }); p.door(29, 30, 'e', { type: 'wood' });
    p.door(33, 28, 'w', { w: 2, type: 'wood' }); p.door(53, 28, 'w', { type: 'wood' });
    p.door(18, 40, 'n', { type: 'metal' }); p.door(42, 40, 'n', { type: 'gate' });
    p.door(30, 55, 's', { w: 3, type: 'gate', lock: 'code' });
    p.door(8, 28, 'w', { type: 'wood' }); p.door(55, 28, 'e', { type: 'metal' });
    const rng = K.srng(G.seed + 33); litRooms(p, rng, 0.45, ['tunnel', 'shrine', 'stairs']);
    return assemble(G, p, (C, L) => {
      const r = C.rng;
      stairway(C, { room: up, dir: 'n', up: true, id: 'up3', to: 1, toId: 'serv' });
      // Sakekeller
      for (let x = 13; x < 25; x += 1.1) for (const z of [7, 8.1]) { P.barrel(x, z); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      for (let x = 17; x < 23; x += 1.1) for (const z of [11.5, 12.6]) { P.barrel(x, z); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      lockers(C, sake, 2); C.item(sake, 'other', 'bell', { label: 'Aufheben: Tempelglocke' }); C.doc(sake, 'code1', 0);
      // Lager
      storeRoom(C, store, 5, { crates: 6 }); lockers(C, store, 2); C.item(store, 'other', 'rice', { label: 'Aufheben: Reisschale' });
      // Brunnenraum
      P.well(20, 29); C.mark(18, 27, 23, 32); K.Puzzle.well(L, 20, 29);
      storeRoom(C, well, 2, { crates: 3 }); lockers(C, well, 2); C.doc(well, 'brunnen', 0);
      // Schrein
      P.shrine(43, 22.2, 0); C.mark(41, 21, 46, 24); P.torii(43, 28, 0, 1.15); C.mark(41, 27, 46, 29);
      K.Puzzle.shrine(L, 43, 23.6);
      for (const [x, z] of [[36, 23], [50, 23], [36, 35], [50, 35]]) litLantern(C, x, z);
      C.doc(shrine, 'schrein', 0); hallClosets(C, shrine, 2);
      // Heizraum
      const kessel = K.grp(L.group, 14, 0, 45); K.mesh(kessel, new T.CylinderGeometry(1.2, 1.2, 2.2, 18), M.rust(), 0, 1.1, 0); K.mesh(kessel, K.G.cyl, M.rust(), 0, 2.3, 0, 0.18, 0.6, 0.18); K.Col.addBox(12.8, 43.8, 15.2, 46.2, 2.2); C.mark(12, 43, 16, 47);
      lockers(C, boiler, 4); C.item(boiler, 'key', 'key_storage', { label: 'Aufheben: Lagerschlüssel' });
      // Zellen
      for (const x of [40, 44, 48]) { for (let z = 44; z < 50; z += 0.16) P.B.box(M.rust(), x - 0.02, 0, z, x + 0.02, 2.3, z + 0.04); K.Col.addBox(x - 0.05, 44, x + 0.05, 50, 2.3); C.mark(x - 1, 44, x, 50); }
      lockers(C, cells, 3); C.item(cells, 'other', 'incense', { label: 'Aufheben: Räucherstäbchen' });
      C.doc({ x: 38, z: 48.5 }, 'code2', 0); P.decalWall(36.07, 1.4, 47.5, Math.PI / 2, 'hand', 0.3);
      // Ahnenkammer
      for (let z = 22; z < 36; z += 1.5) { P.B.box(M.darkWood(), 0.1, 0, z, 0.5, 1.2, z + 0.9); P.B.box(M.lacquer(), 0.1, 1.2, z + 0.15, 0.4, 1.6, z + 0.75); }
      K.Col.addBox(0, 21, 0.6, 37, 1.6); C.mark(0, 21, 1, 37); hallClosets(C, ahnen, 1);
      C.item(ahnen, 'key', 'key_well', { label: 'Aufheben: Brunnenschlüssel' });
      // Wasserspeicher
      P.tub(60, 29, 5, 10); C.mark(57, 24, 63, 34); lockers(C, water, 2);
      // Ausgang
      P.B.box(M.stone(), 28.2, 0, 54.6, 34.8, 0.05, 55.95);
      // Spuren
      P.footprints(31.5, 11, 31.5, 38, 30); P.footprints(9.5, 38.5, 54, 38.5, 36);
      for (const [x, z] of [[31, 25], [20, 19.5], [45, 38.5], [9.5, 30]]) P.bloodPool(x, z, 0.3 + r() * 0.4);
      spread(C, [sake, store, well, boiler, cells, ahnen, water, shrine], 'battery', 'battery', G.need.batt);
      L.monsterStart = { x: 31.5, z: 45 };
      L.scripts = [{ room: 'Brunnenraum', ev: 'whisper' }, { room: 'Zellen', ev: 'knock' }, { room: 'Wasserspeicher', ev: 'drip' }, { room: 'Ahnenkammer', ev: 'bell' }];
    }, { n: 2, moon: false, amb: 'cellar', flick: 0.22 });
  }

  LV.build = (n, G) => { const L = [level1, level2, level3][n](G); if (!L.start) L.start = L.stairs[0].arrive; return L; };
  // Ziele (Tracker)
  LV.objectives = (n, G) => {
    const f = G.flags, I = K.Inv, need = G.need.ofuda;
    if (n === 0) {
      if (!K.Flash.has) return [{ t: 'Erkunde den Empfang – finde eine Lichtquelle' }];
      if (f.visited1 && f.seal && f.power) return [{ t: 'Der Weg geht oben weiter – nimm die Treppe' }];
      const o = [];
      if (!f.power) { o.push({ t: 'Stelle den Strom wieder her' }); o.push({ t: 'Technikschlüssel', s: 1, d: I.has('key_tech') || f.u_key_tech }); o.push({ t: 'Sicherungen ' + Math.min(2, (f.fuses || 0) + I.count('fuse')) + '/2', s: 1, d: (f.fuses || 0) >= 2 }); if (f.read_notiz_strom) o.push({ t: 'Hebel laut Notiz stellen', s: 1 }); }
      if (!f.seal) o.push({ t: 'Sammle Ofuda: ' + Math.min(need, I.count('ofuda')) + '/' + need, d: I.count('ofuda') >= need });
      if (!f.seal) o.push({ t: 'Brich das Siegel an der Treppe' }); else if (!f.power) o.push({ t: 'Das Gittertor braucht Strom' }); else o.push({ t: 'Geh die Treppe hinauf' });
      return o;
    }
    if (n === 1) {
      const o = [];
      if (!f.lanterns) { o.push({ t: 'Entzünde die vier Steinlaternen im Dachgarten' }); o.push({ t: 'Streichhölzer', s: 1, d: I.has('matches') }); o.push({ t: 'Rollbilder ' + (f.scrolls || []).length + '/4', s: 1, d: (f.scrolls || []).length >= 4 }); }
      else if (!I.has('key_okami') && !f.u_key_okami) o.push({ t: 'Etwas hat sich im Speisesaal geöffnet' });
      else o.push({ t: 'Nimm die Dienstbotentreppe hinab (Osten)' });
      return o;
    }
    const gifts = ['bell', 'mirror', 'rice', 'incense'], have = gifts.filter((g) => I.has(g)).length;
    if (!f.offered) return [{ t: 'Bring dem Schrein vier Gaben: ' + have + '/4' }, { t: '🔔 Glocke  🪞 Spiegel  🍚 Reis  🪔 Räucherwerk', s: 1 }];
    return [{ t: 'Öffne das Kellertor im Süden (Code)' }, { t: 'LAUF!', s: 1 }];
  };
})();
