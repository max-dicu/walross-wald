'use strict';
// KAGEYAMA – LevelManager: drei Ebenen des Ryokan (Erdgeschoss, Gästeflügel, Keller). Grundrisse → RoomBuilder → Türen → Einrichtung → Lichter.
// Einrichtung über einen Belegungsraster (Türen bleiben frei), Wandplätze für Schränke/Tokonoma/Regale, gesäte Zufallsverteilung (Speicherstände bleiben gültig).
(function () {
  const K = KG, T = K.T, M = K.M, P = K.Props;
  const LV = { names: ['Erdgeschoss – Empfang', 'Gästeflügel – Dachgarten', 'Keller – Der Schrein'], count: 3 };
  K.Levels = LV;
  const RY = { n: 0, w: Math.PI / 2, s: Math.PI, e: Math.PI * 1.5 };

  // ---------- Dokumente (deutsch, mit Spielgeheimnissen) ----------
  LV.docs = (G) => {
    const S = G.secret, need = G.need.ofuda, arrow = (b) => (b ? '▲ oben' : '▼ unten');
    const D = {
      hausordnung: { title: 'Hausordnung des Ryokan Kageyama', text: 'Willkommen im Ryokan Kageyama (影山旅館), dem „Gasthaus am Schattenberg“.\n\n1. Schuhe bleiben im Genkan.\n2. Das Onsen ist bis 23 Uhr geöffnet.\n3. Nach Mitternacht bitte nicht mehr durch die Flure laufen. Die Wände sind aus Papier.\n\n(Darunter, mit Bleistift gekritzelt:)\n„Es hört alles. Wenn du es auf dem Holz klatschen hörst – peta, peta – dann versteck dich im Wandschrank und halt den Atem an.“' },
      gaestebuch: { title: 'Gästebuch – letzte Seite', text: 'Zi. 104 – Ruslan: „Schönes Haus. Wo bekommt man hier nachts noch was zu essen?“\nZi. 105 – Richard: „Der Kiosk hat zu. In meinem Laden hätte es das nicht gegeben.“\nZi. 106 – Viktor: „Die Flure waren staubig. Ich habe gefegt. Gern geschehen.“\nZi. 107 – Daniel: „Kein Riesenrad, keine Achterbahn. Langweilig. Aber das Essen war gut.“\n\nIn roter Tinte, sauber geschrieben:\n„Vier Gäste. Eine Nacht. Der Berg hat Hunger. – Die Okami“' },
      notiz_strom: { title: 'Notiz an den Hausmeister', text: 'Wenn der Strom wieder ausfällt:\n\n1. Den Technikraum aufschließen (Schlüssel hängt in der Küche).\n2. ZWEI neue Sicherungen einsetzen. Eine liegt in der Vorratskammer, eine hat der Bademeister im Onsen.\n3. Die vier Hebel so stellen (von links nach rechts):\n\n   ' + S.pattern.map((b, i) => (i + 1) + ': ' + arrow(b)).join('\n   ') + '\n\nSonst fliegt alles sofort wieder raus. Und mach leise. Es mag den Lärm der Hebel nicht.' },
      ofuda: { title: 'Brief des Priesters', text: 'Verehrte Okami,\n\nwie gewünscht habe ich das Treppenhaus versiegelt. Das Ding, das Sie „unseren Gast“ nennen, darf nicht nach oben in den Gästeflügel.\n\nSollte jemand das Siegel brechen wollen, braucht er ' + need + ' Ofuda (Schutzsiegel). Ich habe sie im ganzen Erdgeschoss versteckt – in Zimmern, Schränken, Küchen.\n\nUnd bitte: Lassen Sie nachts das Licht brennen. Im Dunkeln sieht es besser als wir.' },
      tagebuch107: { title: 'Tagebuch (Zimmer 107)', text: '23:40 – Das Licht flackert schon wieder. Jemand läuft auf dem Flur. Barfuß? Es klingt wie nasse Hände auf Holz.\n\n00:15 – Die Schiebetür stand einen Spalt offen. Ich habe sie zugemacht. Ich weiß, dass ich sie zugemacht hatte.\n\n00:52 – Es hat VIER Stimmen. Eine lacht, eine schimpft über Dreck, eine fragt nach Essen, eine summt eine Kirmesmelodie.\n\n01:10 – Ich gehe in den Wandschrank. Es geht vorbei, wenn man still ist. Meistens.' },
      kueche: { title: 'Zettel am Kühlschrank', text: 'Personal: Der Lagerschlüssel für die Vorratskammer hängt NICHT mehr in der Küche. Ich habe ihn in die Wäschekammer gebracht (Regal links), weil immer jemand nachts an den Reis geht.\n\nDer Technikschlüssel hängt am Haken neben dem Herd.' },
      laternen: { title: 'Notiz der Gärtnerin', text: 'Die vier Steinlaternen im Dachgarten müssen in der richtigen Reihenfolge entzündet werden, sonst gehen sie alle wieder aus.\n\nDie Okami hat die Reihenfolge auf vier Rollbilder gemalt und sie in den Gästezimmern aufgehängt: Jedes zeigt ein Zeichen (Mond, Fisch, Blatt, Kranich) und darunter eine Zahl.\n\nStreichhölzer liegen in der Wäschekammer.' },
      okami: { title: 'Tagebuch der Okami', text: 'Mein Mann hat den Berg betrogen. Der Berg nimmt sich jedes Jahr, was ihm zusteht.\n\nIn diesem Jahr kamen vier Gäste. Laute, seltsame Männer. Ich habe sie in einer Nacht zu einem gemacht – einen Körper, vier Köpfe voller Wut. Der Hausmeister mit dem Besen. Der Kaufmann. Der Mann aus dem Freizeitpark. Und der Hungrige.\n\nEs kriecht auf Händen und Füßen. Man hört es, bevor man es sieht: peta… peta… peta…\n\nDen Schlüssel zur Dienstbotentreppe habe ich hinter der Wand im Speisesaal versteckt. Dort, wo die Laternen ihn hinführen.' },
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
    C.mark = (x0, z0, x1, z1) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (x >= 0 && z >= 0 && x < W && z < D) occ[z * W + x] = 1; };
    C.areaFree = (x0, z0, x1, z1, ri) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (!C.free(x, z) || (ri !== undefined && plan.at(x, z) !== ri)) return false; return true; };
    C.take = (x0, z0, x1, z1, ri) => { if (!C.areaFree(x0, z0, x1, z1, ri)) return false; C.mark(x0, z0, x1, z1); return true; };
    C.wall = (t, x, z) => (t === 'h' ? L.hB[z * W + x] : L.vB[z * (W + 1) + x]) === 1;
    for (const d of plan.doors) for (const [t, x, z] of d.edges) { if (t === 'h') C.mark(x, z - 1, x + 1, z + 1); else C.mark(x - 1, z, x + 1, z + 1); }
    C.shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // Wandplatz: len Zellen entlang einer Wand, dep Zellen tief, alles frei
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
    // Sammelobjekte mit stabiler ID
    C.pk = (x, y, z, kind, item, extra) => { const p = P.pickup(x, y, z, kind, item); p.id = L.inter.length - 1; if (extra) Object.assign(p, extra); return p; };
    C.doc = (r, id, y) => { const c = r.x !== undefined ? r : C.cell(r); if (!c) return null; return C.pk(c.x, y || 0, c.z, 'doc', 'doc', { doc: G.docs[id], label: 'Lesen: ' + G.docs[id].title }); };
    C.item = (r, kind, item, extra) => { const c = C.cell(r); if (!c) return null; return C.pk(c.x + K.lerp(-0.2, 0.2, rng()), 0, c.z + K.lerp(-0.2, 0.2, rng()), kind, item, extra); };
    return C;
  }

  // typische Zimmer
  function tatamiRoom(C, r, o = {}) {
    const rng = C.rng;
    const s1 = C.slot(r, 2, 1); if (s1) { const [x, z] = s1.at(0.43); P.closet(x, z, s1.ry, C.L); }
    if (o.closets > 1) { const s = C.slot(r, 2, 1); if (s) { const [x, z] = s.at(0.43); P.closet(x, z, s.ry, C.L); } }
    if (rng() < 0.75 || o.toko) { const s2 = C.slot(r, 2, 1); if (s2) { const [x, z] = s2.at(0.45); P.tokonoma(x, z, s2.ry, o.scroll !== undefined ? o.scroll : Math.floor(rng() * 4)); r.toko = s2; } }
    const [cx, cz] = C.center(r);
    if (rng() < 0.45) { if (C.take(Math.floor(cx - 0.6), Math.floor(cz - 1), Math.ceil(cx + 0.6), Math.ceil(cz + 1), r.i)) P.futon(cx, cz, rng() < 0.5 ? 0 : Math.PI / 2, rng() < 0.4); }
    else if (C.take(Math.floor(cx - 1), Math.floor(cz - 1), Math.ceil(cx + 1), Math.ceil(cz + 1), r.i)) { P.lowTable(cx, cz, 0, rng() < 0.5); const cols = [0x5a1c22, 0x2a3a5a, 0x4a3a1a]; for (const [dx, dz] of [[-0.75, 0], [0.75, 0]]) P.cushion(cx + dx, cz + dz, cols[Math.floor(rng() * 3)]); }
    if (rng() < 0.3) { const c = C.cell(r); if (c) P.vase(c.x, 0, c.z, rng() < 0.5); }
    if (o.blood && rng() < 0.5) { const c = C.cell(r, false); if (c) P.bloodPool(c.x, c.z, 0.3 + rng() * 0.3); }
  }
  function storeRoom(C, r, n, o = {}) { for (let i = 0; i < n; i++) { const s = C.slot(r, 2, 1); if (s) { const [x, z] = s.at(0.27); P.shelf(x, z, s.ry, 2); } } const k = o.crates === undefined ? 2 : o.crates; for (let i = 0; i < k; i++) { const c = C.cell(r); if (c) { if (C.rng() < 0.6) P.crate(c.x, c.z, 0.3 + C.rng() * 0.12); else P.barrel(c.x, c.z); } } }
  function lockers(C, r, n) { for (let i = 0; i < n; i++) { const s = C.slot(r, 1, 1); if (s) { const [x, z] = s.at(0.3); P.locker(x, z, s.ry); } } }

  // Lichtanker bekommen sichtbare Lampen
  function lampify(C) {
    const L = C.L, rng = C.rng;
    for (const a of L.lights) { if (a.deco) continue;
      if (a.kind === 'andon') { // nicht vor Türen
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

  // ---------- gemeinsamer Aufbau ----------
  function assemble(G, plan, decorate, opt) {
    const L = new K.RoomBuilder(K.scene).build(plan);
    K.scene.add(L.group); L.opt = opt; L.inter = []; L.hides = []; L.decals = []; L.lampMeshes = []; L.events = []; L.uses = [];
    K.Col.setLevel(L); K.Doors.build(plan, L);
    const rng = K.srng(G.seed * 31 + opt.n * 977 + 5);
    P.begin(L); const C = ctx(plan, L, rng, G); C.flick = opt.flick; L.C = C;
    decorate(C, L, plan);
    lampify(C);
    P.end();
    L.rooms = plan.rooms; L.byName = {}; for (const r of plan.rooms) L.byName[r.name] = r;
    return L;
  }
  // benutzbares Objekt
  LV.usable = (L, mesh, label, use, enabled) => { const it = { label, use, enabled }; mesh.traverse ? mesh.traverse((m) => { if (m.isMesh) m.userData.inter = it; }) : (mesh.userData.inter = it); L.uses.push(it); return it; };
  LV.hitbox = (L, x, y, z, w, h, d) => { const m = K.mesh(L.group, K.G.box, new T.MeshBasicMaterial({ visible: false }), x, y, z, w, h, d); return m; };
  function litLantern(C, x, z) { const sl = P.stoneLantern(x, z); const fm = new T.MeshBasicMaterial({ color: 0xffa040 }); sl.fire.material = fm; sl.fire2.material = fm; C.L.lights.push({ room: K.Col.roomAt(x, z), kind: 'candle', x, y: 1.3, z, boost: 1.4, deco: true }); C.mark(Math.floor(x) - 1, Math.floor(z) - 1, Math.floor(x) + 1, Math.floor(z) + 1); }
  function litRooms(plan, rng, p, always) { for (const r of plan.rooms) r.lit = always.includes(r.type) || rng() < p; }

  // =====================================================================
  // LEVEL 1 – ERDGESCHOSS / EMPFANG
  // =====================================================================
  function level1(G) {
    const p = new K.LevelPlan(64, 50);
    const ring = p.room('corridor', 'Flur', 8, 10, 56, 12); p.rect(ring, 8, 30, 56, 32); p.rect(ring, 8, 12, 10, 30); p.rect(ring, 54, 12, 56, 30);
    const eng = p.room('engawa', 'Engawa', 22, 12, 42, 14); p.rect(eng, 22, 28, 42, 30); p.rect(eng, 22, 14, 24, 28); p.rect(eng, 40, 14, 42, 28);
    const garden = p.room('garden', 'Innenhof', 24, 14, 40, 28);
    const hall = p.room('hall', 'Speisesaal', 10, 12, 22, 22);
    const kitchen = p.room('kitchen', 'Küche', 10, 22, 18, 30);
    const pantry = p.room('storage', 'Vorratskammer', 18, 22, 22, 30);
    const onsen = p.room('bath', 'Onsen', 42, 12, 54, 22);
    const staff = p.room('office', 'Personalraum', 42, 22, 48, 30);
    const tech = p.room('tech', 'Technikraum', 48, 22, 54, 30);
    const lobby = p.room('lobby', 'Empfangshalle', 24, 32, 40, 42);
    const genkan = p.room('genkan', 'Genkan', 27, 42, 37, 48);
    const office = p.room('office', 'Rezeption', 40, 34, 46, 40);
    const luggage = p.room('storage', 'Gepäckraum', 18, 32, 24, 38);
    const g101 = p.room('tatami', 'Zimmer 101', 8, 32, 13, 38), g102 = p.room('tatami', 'Zimmer 102', 13, 32, 18, 38);
    const g103 = p.room('tatami', 'Zimmer 103', 46, 32, 51, 38), g104 = p.room('tatami', 'Zimmer 104', 51, 32, 56, 38);
    const g105 = p.room('tatami', 'Zimmer 105', 8, 4, 14, 10), g106 = p.room('tatami', 'Zimmer 106', 14, 4, 20, 10), g107 = p.room('old', 'Zimmer 107', 20, 4, 26, 10);
    const stV = p.room('stairs', 'Treppenvorraum', 26, 6, 34, 10), stW = p.room('stairs', 'Treppenhaus', 26, 0, 34, 6);
    const g108 = p.room('tatami', 'Zimmer 108', 34, 4, 40, 10), g109 = p.room('tatami', 'Zimmer 109', 40, 4, 46, 10);
    const linen = p.room('storage', 'Wäschekammer', 46, 4, 50, 10), g110 = p.room('old', 'Zimmer 110', 50, 4, 56, 10);
    const wA = p.room('old', 'Altes Zimmer', 2, 12, 8, 20), wB = p.room('tatami', 'Zimmer 111', 2, 20, 8, 30);
    const eA = p.room('tatami', 'Zimmer 112', 56, 12, 62, 20), eB = p.room('storage', 'Wäscherei', 56, 20, 62, 30);
    void stV;
    // Türen
    p.door(31, 47, 's', { w: 2, type: 'wood', lock: 'barred', lockName: 'von außen verrammelt' });
    p.open(27, 42, 'n', 10); p.open(29, 32, 'n', 6);
    p.door(39, 36, 'e', { type: 'wood' }); p.door(24, 35, 'w', { type: 'wood' });
    p.door(10, 31, 's'); p.door(15, 31, 's'); p.door(48, 31, 's'); p.door(53, 31, 's', { type: 'fusuma' });
    p.door(11, 10, 'n'); p.door(17, 10, 'n'); p.door(23, 10, 'n', { type: 'fusuma' });
    p.door(29, 10, 'n', { w: 2, type: 'wood', lock: 'seal', lockName: 'Bannsiegel' });
    p.door(29, 6, 'n', { w: 2, type: 'gate', lock: 'power' });
    p.door(37, 10, 'n'); p.door(43, 10, 'n'); p.door(48, 10, 'n', { type: 'wood' }); p.door(53, 10, 'n', { type: 'fusuma' });
    p.door(8, 15, 'w', { type: 'fusuma' }); p.door(8, 25, 'w');
    p.door(55, 15, 'e'); p.door(55, 25, 'e', { type: 'wood' });
    p.door(10, 16, 'w', { w: 2, type: 'fusuma' }); p.door(22, 19, 'w', { w: 2 });
    p.door(15, 22, 'n', { type: 'wood' }); p.door(17, 30, 'n', { type: 'wood' });
    p.door(18, 26, 'w', { type: 'wood', lock: 'key_storage', lockName: 'Vorratskammer' });
    p.door(31, 12, 'n', { w: 2 }); p.door(31, 30, 'n', { w: 2 });
    p.door(54, 16, 'w', { type: 'wood' }); p.door(42, 17, 'w', { w: 2, type: 'glass' });
    p.door(45, 30, 'n', { type: 'wood' });
    p.door(54, 26, 'w', { type: 'metal', lock: 'key_tech', lockName: 'Technikraum' });
    p.open(24, 14, 'n', 16); p.open(24, 27, 's', 16); p.open(24, 14, 'w', 14); p.open(39, 14, 'e', 14);
    const rng = K.srng(G.seed + 11); litRooms(p, rng, 0.55, ['corridor', 'engawa', 'lobby', 'genkan', 'office', 'kitchen', 'bath']);

    return assemble(G, p, (C, L) => {
      const r = C.rng;
      // Genkan: Schuhregale, Stufe, Schirmständer
      P.shoeShelf(28.3, 45, Math.PI / 2, 4); C.mark(27, 43, 29, 47); P.shoeShelf(35.7, 45, Math.PI * 1.5, 4); C.mark(35, 43, 37, 47);
      P.B.box(M.darkWood(), 27, 0, 42, 37, 0.18, 42.35);
      for (let i = 0; i < 3; i++) P.B.box(M.stone(), 31 + i * 0.7 - 0.2, 0, 46.3, 31 + i * 0.7 + 0.25, 0.04, 46.8);
      // Empfangshalle: Theke, Sofas, Byobu, Vasen, Rollbild
      P.counter(37, 37, Math.PI * 1.5, 4); C.mark(36, 35, 39, 39);
      const phone = K.grp(L.group, 37, 1.06, 36); K.mesh(phone, K.G.box, M.black(), 0, 0.05, 0, 0.22, 0.1, 0.18); K.mesh(phone, K.G.box, M.black(), 0, 0.12, 0, 0.24, 0.04, 0.06); L.phone = { x: 37, z: 36 };
      C.doc({ x: 37.1, z: 37.6 }, 'gaestebuch', 1.07);
      P.byobu(27, 40.8, 0); C.mark(25, 40, 29, 42);
      for (const [x, z] of [[26, 34], [26, 38]]) { P.B.box(M.cloth(0x3a1a1a), x - 0.8, 0, z - 0.4, x + 0.8, 0.42, z + 0.4); P.B.box(M.cloth(0x3a1a1a), x - 0.8, 0.42, z - 0.4, x - 0.6, 0.85, z + 0.4); K.Col.addBox(x - 0.8, z - 0.4, x + 0.8, z + 0.4, 0.85); C.mark(x - 1, z - 1, x + 1, z + 1); }
      P.lowTable(27.2, 36, Math.PI / 2); C.mark(26, 35, 29, 37);
      P.vase(24.5, 0, 32.5, true); P.vase(39.5, 0, 41.5, true);
      P.scroll(32, 1.6, 41.93, Math.PI, 3);
      C.doc({ x: 27.2, z: 35.8 }, 'hausordnung', 0.36);
      // Rezeption (Büro): Schreibtisch, Regal, Taschenlampe
      P.counter(43, 35, 0, 3); C.mark(41, 34, 46, 36);
      const sh = C.slot(office, 2, 1, { side: ['e', 's'] }); if (sh) { const [x, z] = sh.at(0.27); P.shelf(x, z, sh.ry, 2); }
      C.pk(43.2, 1.07, 35.1, 'flash', 'flash', { onTake: () => G.event('blackout') });
      C.pk(42.4, 1.07, 35.0, 'battery', 'battery');
      // Speisesaal: lange Tische, Kissen, Tokonoma
      for (const z of [15, 19]) { P.B.box(M.lacquer(), 12, 0.3, z - 0.45, 20, 0.36, z + 0.45); K.Col.addBox(12, z - 0.45, 20, z + 0.45, 0.36); for (let x = 12.6; x < 20; x += 1.2) { P.cushion(x, z - 0.95, 0x5a1c22); P.cushion(x, z + 0.95, 0x5a1c22); } C.mark(12, z - 1, 20, z + 2); }
      const tk = C.slot(hall, 2, 1, { side: ['n'] }); if (tk) { const [x, z] = tk.at(0.45); P.tokonoma(x, z, tk.ry, 1); }
      // Küche: Zeilen, Herd, Regal, Technikschlüssel
      P.kitchenRow(13.5, 29.6, Math.PI, 5); C.mark(10, 29, 16, 30);
      P.stove(10.5, 25.5, Math.PI / 2); C.mark(10, 24, 11, 27);
      P.kitchenRow(17.6, 24.5, Math.PI * 1.5, 3); C.mark(17, 23, 18, 26);
      C.pk(10.6, 0.81, 25.5, 'key', 'key_tech', { label: 'Aufheben: Technikschlüssel' });
      C.doc({ x: 13.2, z: 29.55 }, 'kueche', 0.9);
      const kc = C.slot(kitchen, 1, 1); if (kc) { const [x, z] = kc.at(0.3); P.locker(x, z, kc.ry); }
      // Vorratskammer
      storeRoom(C, pantry, 2, { crates: 2 });
      C.item(pantry, 'fuse', 'fuse');
      // Onsen: Becken, Hocker, Eimer
      P.tub(48, 16.5, 8, 5); C.mark(44, 14, 52, 19);
      for (let i = 0; i < 4; i++) P.stool(43 + i * 0.9, 20.8);
      C.mark(42, 20, 47, 22);
      C.pk(52.6, 0, 20.6, 'fuse', 'fuse');
      // Personalraum: Spinde, Tisch, Notiz
      lockers(C, staff, 3); P.lowTable(45, 26, 0, true); C.mark(44, 25, 47, 28);
      C.doc({ x: 45.2, z: 26 }, 'notiz_strom', 0.36);
      // Technikraum: Sicherungskasten + Regale
      storeRoom(C, tech, 1, { crates: 1 });
      K.Puzzle.fuseBox(L, 48.12, 25, Math.PI / 2);
      C.mark(48, 24, 50, 27);
      // Gepäckraum: Koffer, Spinde
      lockers(C, luggage, 2); storeRoom(C, luggage, 0, { crates: 4 });
      // Wäschekammer + Wäscherei
      storeRoom(C, linen, 2, { crates: 0 }); C.item(linen, 'key', 'key_storage', { label: 'Aufheben: Lagerschlüssel' });
      storeRoom(C, eB, 1, { crates: 3 }); lockers(C, eB, 1);
      // Innenhof: Teich, Kiefern, Steine, Laternen
      P.pond(32, 21, 5, 3.4); C.mark(29, 19, 35, 23);
      for (const [x, z, s] of [[26, 16, 1.1], [38, 26, 1], [27, 26, 0.9], [37, 16.5, 1.2]]) { P.pine(x, z, s); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      for (const [x, z] of [[29, 17], [35, 25]]) litLantern(C, x, z);
      for (let i = 0; i < 6; i++) P.rock(25 + r() * 14, 15 + r() * 12, 0.15 + r() * 0.15);
      // Gästezimmer
      for (const g of [g101, g102, g103, g104, g105, g106, g108, g109, eA, wB]) tatamiRoom(C, g, { blood: true });
      tatamiRoom(C, g107, { closets: 2 }); C.doc(g107, 'tagebuch107', 0);
      tatamiRoom(C, g110, { toko: true, scroll: 3 }); P.decalWall(53, 1.4, 4.08, 0, 'hand', 0.3);
      tatamiRoom(C, wA, { blood: true }); P.dollStand(5, 12.4, 0);
      C.doc(wB, 'ofuda', 0);
      // Treppenhaus: Treppe nach oben + Ausgang
      const stF = P.stairs(30, 5.7, 0, true, 2.4); void stF; K.Col.addBox(28.7, 1.5, 31.3, 5.1, 2);
      const hb = LV.hitbox(L, 30, 0.6, 5.0, 2.2, 1.2, 0.6); LV.usable(L, hb, 'Hinaufsteigen ▲', () => G.nextLevel());
      // Spuren & Dekor
      P.footprints(30, 31, 12, 31, 18); P.footprints(9, 28, 9, 14, 14);
      P.decalWall(21.93, 1.2, 19.5, -Math.PI / 2, 'hand'); P.decalWall(43, 1.5, 11.95, Math.PI, 'hand', 0.26);
      for (const [x, z] of [[44, 31], [20, 11], [9.5, 20]]) P.bloodPool(x, z, 0.25 + r() * 0.3);
      // Ofuda + Batterien verteilen
      const pool = C.shuffle([g101, g102, g103, g104, g105, g106, g108, g109, g110, wA, wB, eA, eB, hall, luggage, linen, g107, staff]);
      for (let i = 0; i < G.need.ofuda + G.need.extra; i++) C.item(pool[i % pool.length], 'ofuda', 'ofuda');
      for (let i = 0; i < G.need.batt; i++) C.item(pool[(i * 3 + 5) % pool.length], 'battery', 'battery');
      // Startpunkt / Monster
      L.start = { x: 32, z: 45.6, yaw: 0 }; L.monsterStart = { x: 31, z: 11 };
      L.scripts = [{ room: 'Zimmer 107', ev: 'knock' }, { room: 'Altes Zimmer', ev: 'giggle' }, { room: 'Onsen', ev: 'drip' }, { room: 'Innenhof', ev: 'chime' }, { room: 'Speisesaal', ev: 'shadow' }];
    }, { n: 0, moon: true, amb: 'hotel', flick: 0.08 });
  }

  // =====================================================================
  // LEVEL 2 – GÄSTEFLÜGEL / DACHGARTEN
  // =====================================================================
  function level2(G) {
    const p = new K.LevelPlan(56, 46);
    const ring = p.room('corridor', 'Flur', 6, 6, 50, 8); p.rect(ring, 6, 36, 50, 38); p.rect(ring, 6, 8, 8, 36); p.rect(ring, 48, 8, 50, 36); p.rect(ring, 26, 32, 30, 36);
    const eng = p.room('engawa', 'Engawa', 16, 12, 40, 14); p.rect(eng, 16, 30, 40, 32); p.rect(eng, 16, 14, 18, 30); p.rect(eng, 38, 14, 40, 30);
    const court = p.room('garden', 'Dachgarten', 18, 14, 38, 30);
    const n1 = p.room('tatami', 'Zimmer 201', 16, 8, 22, 12), n2 = p.room('tatami', 'Zimmer 202', 22, 8, 28, 12), n3 = p.room('tatami', 'Zimmer 203', 28, 8, 34, 12), n4 = p.room('tatami', 'Zimmer 204', 34, 8, 40, 12);
    const linen = p.room('storage', 'Wäschekammer', 8, 8, 16, 12); p.rect(linen, 12, 12, 16, 16);
    const secret = p.room('old', 'Verborgene Kammer', 8, 12, 12, 16);
    const hall = p.room('hall', 'Kaiseki-Saal', 8, 16, 16, 26);
    const dolls = p.room('old', 'Puppenzimmer', 8, 26, 16, 36);
    const okami = p.room('old', 'Zimmer der Okami', 40, 8, 48, 16);
    const e5 = p.room('tatami', 'Zimmer 205', 40, 16, 48, 22), e6 = p.room('tatami', 'Zimmer 206', 40, 22, 48, 28), e7 = p.room('tatami', 'Zimmer 207', 40, 28, 48, 36);
    const s8 = p.room('tatami', 'Zimmer 208', 16, 32, 26, 36), s9 = p.room('tatami', 'Zimmer 209', 30, 32, 40, 36);
    const o10 = p.room('tatami', 'Zimmer 210', 6, 0, 14, 6), o11 = p.room('tatami', 'Zimmer 211', 14, 0, 22, 6), o12 = p.room('old', 'Zimmer 212', 22, 0, 30, 6), o13 = p.room('tatami', 'Zimmer 213', 30, 0, 38, 6);
    const bath = p.room('bath', 'Familienbad', 38, 0, 46, 6);
    const arr = p.room('stairs', 'Treppenhaus', 24, 38, 32, 44);
    const serv = p.room('stairs', 'Dienstbotentreppe', 50, 8, 54, 16, { noFloor: true });
    // Türen
    p.door(18, 12, 'n'); p.door(24, 12, 'n'); p.door(30, 12, 'n', { type: 'fusuma' }); p.door(36, 12, 'n');
    p.open(18, 14, 'n', 20); p.open(18, 29, 's', 20); p.open(18, 14, 'w', 16); p.open(37, 14, 'e', 16);
    p.door(27, 31, 's', { w: 2 });
    p.door(7, 20, 'e', { w: 2, type: 'fusuma' }); p.door(16, 22, 'w', { w: 2 });
    p.door(9, 16, 'n', { w: 2, type: 'secret', lock: 'puzzle', wallMat: K.M.wall() });
    p.door(10, 7, 's', { type: 'wood' });
    p.door(7, 30, 'e', { type: 'fusuma' }); p.door(16, 28, 'w');
    p.door(47, 11, 'e', { type: 'wood' }); p.door(40, 14, 'w');
    p.door(40, 18, 'w'); p.door(40, 24, 'w', { type: 'fusuma' }); p.door(40, 29, 'w');
    p.door(26, 34, 'w'); p.door(29, 34, 'e');
    p.door(10, 6, 'n'); p.door(18, 6, 'n'); p.door(26, 6, 'n', { type: 'fusuma' }); p.door(34, 6, 'n'); p.door(42, 6, 'n', { type: 'glass' });
    p.door(27, 38, 'n', { w: 2, type: 'wood' });
    p.door(49, 13, 'e', { type: 'wood', lock: 'key_okami', lockName: 'Dienstbotentreppe' });
    const rng = K.srng(G.seed + 22); litRooms(p, rng, 0.5, ['corridor', 'engawa', 'stairs', 'hall']);
    serv.lit = true;
    return assemble(G, p, (C, L) => {
      const r = C.rng, S = G.secret;
      // Dachgarten: Teich, Kiefern, 4 Symbol-Laternen
      P.pond(28, 22, 5, 3.6); C.mark(25, 20, 31, 24);
      for (const [x, z, s] of [[20, 16, 1.1], [36, 28, 1], [24.5, 27.5, 0.8], [33, 15.5, 1.1]]) { P.pine(x, z, s); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      for (let i = 0; i < 8; i++) P.rock(19 + r() * 18, 15 + r() * 14, 0.12 + r() * 0.15);
      const lpos = [[21.5, 19], [34.5, 19], [21.5, 26], [34.5, 26]];
      const syms = C.shuffle([0, 1, 2, 3]);
      K.Puzzle.lanterns(L, lpos.map(([x, z], i) => ({ x, z, sym: syms[i] })));
      for (const [x, z] of lpos) C.mark(Math.floor(x) - 1, Math.floor(z) - 1, Math.floor(x) + 1, Math.floor(z) + 1);
      P.torii(28, 29.3, 0, 0.9);
      // Gästezimmer (4 davon tragen die Rollbilder mit Symbol + Zahl)
      const guest = [n1, n2, n3, n4, e5, e6, e7, s8, s9, o10, o11, o13];
      const scrollRooms = C.shuffle(guest.slice()).slice(0, 4);
      for (const g of guest) tatamiRoom(C, g, { blood: true });
      scrollRooms.forEach((g, k) => { const s = C.slot(g, 1, 1) || C.slot(g, 1, 1, {}); let x, z, ry; if (s) { [x, z] = s.at(0.035); ry = s.ry; } else { const c = C.center(g); x = c[0]; z = g.rects[0][1] + 0.035; ry = 0; } const m = P.scroll(x, 1.45, z, ry, 0, P.symbolTex(S.order[k], k)); K.Puzzle.scroll(L, m, k); });
      tatamiRoom(C, o12, { closets: 2 });
      // Wäschekammer: Streichhölzer
      storeRoom(C, linen, 3, { crates: 1 }); C.item(linen, 'matches', 'matches');
      C.doc(linen, 'laternen', 0);
      // Kaiseki-Saal: Tische, Tokonoma (neben der Geheimwand)
      for (const z of [20, 23.5]) { P.B.box(M.lacquer(), 10, 0.3, z - 0.4, 14.5, 0.36, z + 0.4); K.Col.addBox(10, z - 0.4, 14.5, z + 0.4, 0.36); for (let x = 10.5; x < 14.5; x += 1.1) { P.cushion(x, z - 0.85, 0x2a3a5a); P.cushion(x, z + 0.85, 0x2a3a5a); } C.mark(9, z - 1, 15, z + 2); }
      P.tokonoma(13, 16.45, 0, 2); C.mark(12, 16, 14, 17);
      C.mark(9, 16, 11, 18);
      // Verborgene Kammer: Schlüssel der Okami
      P.candle(9.0, 0, 13.0); P.candle(11.1, 0, 15.2); C.mark(8, 12, 12, 16);
      C.pk(10, 0, 13.6, 'key', 'key_okami', { label: 'Aufheben: Schlüssel der Okami' });
      P.decalWall(10, 1.3, 12.07, 0, 'hand', 0.35); P.decalWall(8.07, 1.6, 14, Math.PI / 2, 'hand', 0.3);
      // Puppenzimmer: Hina-Treppe, Spieluhr
      P.dollStand(12, 26.4, 0); C.mark(10, 26, 14, 28);
      tatamiRoom(C, dolls, {}); C.doc(dolls, 'puppen', 0);
      L.musicBox = { x: 12, z: 27 };
      // Okami: Tagebuch, Schrank, Spiegel
      tatamiRoom(C, okami, { closets: 1, toko: true, scroll: 3 }); C.doc(okami, 'okami', 0);
      // Familienbad
      P.tub(42, 3, 4, 3); C.mark(40, 1, 44, 5);
      // Dienstbotentreppe
      P.B.box(M.woodFloor(), 50, -0.02, 12, 54, 0, 16, 1 / 3);
      P.stairs(52, 12, 0, false, 2.2); P.B.box(M.black(), 50, -4, 8, 50.9, 0, 12); P.B.box(M.black(), 53.1, -4, 8, 54, 0, 12); P.B.box(M.black(), 50, -4.2, 7.6, 54, -4, 12); K.Col.addBox(50, 8, 54, 11.9, 2, { nav: true });
      const hb = LV.hitbox(L, 52, 0.4, 12.2, 2.4, 0.8, 0.5); LV.usable(L, hb, 'Hinabsteigen ▼', () => G.nextLevel());
      C.mark(50, 8, 54, 16);
      // Ankunft
      P.stairs(28, 40.0, Math.PI, true, 2.2); K.Col.addBox(26.7, 39.8, 29.3, 44, 2); C.mark(26, 39, 30, 44);
      // Spuren
      P.footprints(7, 34, 7, 10, 20); P.footprints(30, 7, 46, 7, 16);
      for (const [x, z] of [[17, 22], [39, 20], [28, 37]]) P.bloodPool(x, z, 0.3 + r() * 0.3);
      P.decalWall(15.93, 1.3, 25, -Math.PI / 2, 'hand');
      const pool = C.shuffle(guest.concat([o12, okami, linen, dolls]));
      for (let i = 0; i < G.need.batt; i++) C.item(pool[i % pool.length], 'battery', 'battery');
      L.start = { x: 28, z: 39.2, yaw: 0 }; L.monsterStart = { x: 7, z: 9 };
      L.scripts = [{ room: 'Puppenzimmer', ev: 'musicbox' }, { room: 'Dachgarten', ev: 'chime' }, { room: 'Zimmer 212', ev: 'knock' }, { room: 'Kaiseki-Saal', ev: 'shadow' }, { room: 'Zimmer der Okami', ev: 'whisper' }];
    }, { n: 1, moon: true, amb: 'garden', flick: 0.12 });
  }

  // =====================================================================
  // LEVEL 3 – KELLER / SCHREIN
  // =====================================================================
  function level3(G) {
    const p = new K.LevelPlan(52, 46);
    const tun = p.room('tunnel', 'Gang', 24, 6, 26, 32); p.rect(tun, 6, 14, 46, 16); p.rect(tun, 6, 30, 46, 32); p.rect(tun, 6, 16, 8, 30); p.rect(tun, 44, 16, 46, 30); p.rect(tun, 24, 32, 26, 40);
    const arr = p.room('cellar', 'Treppenschacht', 22, 0, 28, 6);
    const sake = p.room('cellar', 'Sakekeller', 10, 4, 20, 14);
    const store = p.room('storage', 'Lager', 28, 4, 40, 14);
    const well = p.room('cellar', 'Brunnenraum', 8, 16, 24, 30);
    const shrine = p.room('shrine', 'Schrein', 26, 16, 44, 30);
    const boiler = p.room('tech', 'Heizraum', 8, 32, 22, 40);
    const cells = p.room('cellar', 'Zellen', 28, 32, 44, 40);
    const exit = p.room('tunnel', 'Ausgang', 22, 40, 28, 46);
    const ahnen = p.room('shrine', 'Ahnenkammer', 0, 16, 6, 30);
    const water = p.room('cellar', 'Wasserspeicher', 46, 16, 52, 30);
    p.open(24, 5, 's', 2); p.open(24, 40, 'n', 2);
    p.door(14, 13, 's', { type: 'wood' }); p.door(33, 13, 's', { type: 'wood', lock: 'key_storage', lockName: 'Lager' });
    p.door(8, 22, 'w', { type: 'wood' }); p.door(26, 22, 'w', { w: 2, type: 'wood' }); p.door(43, 22, 'e', { type: 'wood' });
    p.door(14, 32, 'n', { type: 'metal' }); p.door(33, 32, 'n', { type: 'gate' });
    p.door(24, 45, 's', { w: 2, type: 'gate', lock: 'code' });
    p.door(6, 22, 'w', { type: 'wood' }); p.door(45, 22, 'e', { type: 'metal' });
    const rng = K.srng(G.seed + 33); litRooms(p, rng, 0.45, ['tunnel', 'shrine']);
    return assemble(G, p, (C, L) => {
      const r = C.rng;
      // Ankunft: Treppe nach oben (zu)
      P.stairs(25, 5.0, 0, true, 2.2); K.Col.addBox(23.8, 0.8, 26.2, 4.6, 2); C.mark(23, 0, 27, 6); void arr;
      LV.usable(L, LV.hitbox(L, 25, 0.6, 4.4, 2.2, 1.2, 0.5), 'Nach oben', () => K.UI.toast('Hinter dir ist die Treppe eingestürzt. Es gibt nur noch einen Weg: hinaus.'));
      // Sakekeller: Fässer, Glocke, Code-Brief
      for (let x = 11; x < 19; x += 1.1) for (const z of [5, 6.1]) { P.barrel(x, z); C.mark(Math.floor(x), Math.floor(z), Math.floor(x) + 1, Math.floor(z) + 1); }
      for (let z = 8; z < 12; z += 1.1) { P.barrel(11, z); C.mark(10, Math.floor(z), 12, Math.floor(z) + 1); }
      C.item(sake, 'other', 'bell', { label: 'Aufheben: Tempelglocke' }); C.doc(sake, 'code1', 0);
      // Lager
      storeRoom(C, store, 4, { crates: 5 }); C.item(store, 'other', 'rice', { label: 'Aufheben: Reisschale' });
      // Brunnenraum: Brunnen (Spiegel, Gitter)
      P.well(16, 23); C.mark(14, 21, 19, 26); K.Puzzle.well(L, 16, 23);
      storeRoom(C, well, 1, { crates: 2 }); C.doc(well, 'brunnen', 0);
      // Schrein: Altar, Torii, Kerzen, Gabentisch
      const sf = P.shrine(35, 17.2, 0); void sf; C.mark(33, 16, 38, 19); P.torii(35, 22.5, 0, 1.15); C.mark(33, 22, 38, 23);
      K.Puzzle.shrine(L, 35, 18.6);
      for (const [x, z] of [[29, 18], [41, 18], [29, 28], [41, 28]]) litLantern(C, x, z);
      C.doc(shrine, 'schrein', 0);
      // Heizraum: Kessel, Rohre, Spinde, Lagerschlüssel
      const kessel = K.grp(L.group, 11, 0, 35.5); K.mesh(kessel, new T.CylinderGeometry(1, 1, 2.2, 18), M.rust(), 0, 1.1, 0); K.mesh(kessel, K.G.cyl, M.rust(), 0, 2.3, 0, 0.18, 0.6, 0.18); K.Col.addBox(10, 34.5, 12, 36.5, 2.2); C.mark(9, 34, 13, 38);
      lockers(C, boiler, 3); C.item(boiler, 'key', 'key_storage', { label: 'Aufheben: Lagerschlüssel' });
      // Zellen: Gitter, Räucherwerk, Kratzspuren
      for (const x of [32, 36, 40]) { for (let z = 35; z < 40; z += 0.16) P.B.box(M.rust(), x - 0.02, 0, z, x + 0.02, 2.3, z + 0.04); K.Col.addBox(x - 0.05, 35, x + 0.05, 40, 2.3); C.mark(x - 1, 35, x, 40); }
      lockers(C, cells, 2); C.item(cells, 'other', 'incense', { label: 'Aufheben: Räucherstäbchen' });
      const cdoc = C.doc({ x: 30, z: 38.5 }, 'code2', 0); void cdoc; P.decalWall(28.07, 1.4, 37.5, Math.PI / 2, 'hand', 0.3);
      // Ahnenkammer: Gedenktafeln, Brunnenschlüssel
      for (let z = 17; z < 29; z += 1.5) { P.B.box(M.darkWood(), 0.1, 0, z, 0.5, 1.2, z + 0.9); P.B.box(M.lacquer(), 0.1, 1.2, z + 0.15, 0.4, 1.6, z + 0.75); }
      K.Col.addBox(0, 16, 0.6, 30, 1.6); C.mark(0, 16, 1, 30);
      C.item(ahnen, 'key', 'key_well', { label: 'Aufheben: Brunnenschlüssel' });
      // Wasserspeicher
      P.tub(49, 23, 4, 8); C.mark(47, 19, 51, 27);
      // Ausgang
      P.B.box(M.stone(), 22.2, 0, 44.6, 27.8, 0.05, 45.95);
      // Spuren
      P.footprints(25, 8, 25, 30, 26); P.footprints(8, 31, 44, 31, 30);
      for (const [x, z] of [[25, 20], [15, 15], [38, 31], [7, 24]]) P.bloodPool(x, z, 0.3 + r() * 0.4);
      const pool = C.shuffle([sake, store, well, boiler, cells, ahnen, water, shrine]);
      for (let i = 0; i < G.need.batt; i++) C.item(pool[i % pool.length], 'battery', 'battery');
      L.start = { x: 25, z: 7.5, yaw: Math.PI }; L.monsterStart = { x: 25, z: 38 };
      L.scripts = [{ room: 'Brunnenraum', ev: 'whisper' }, { room: 'Zellen', ev: 'knock' }, { room: 'Wasserspeicher', ev: 'drip' }, { room: 'Ahnenkammer', ev: 'bell' }];
    }, { n: 2, moon: false, amb: 'cellar', flick: 0.22 });
  }

  LV.build = (n, G) => [level1, level2, level3][n](G);
  // Ziele (für Tracker); f = Flags, I = Inventar
  LV.objectives = (n, G) => {
    const f = G.flags, I = K.Inv, need = G.need.ofuda;
    if (n === 0) {
      if (!K.Flash.has) return [{ t: 'Erkunde den Empfang – finde eine Lichtquelle' }];
      const o = [];
      if (!f.power) { o.push({ t: 'Stelle den Strom wieder her' }); o.push({ t: 'Technikschlüssel', s: 1, d: I.has('key_tech') || f.u_key_tech }); o.push({ t: 'Sicherungen ' + Math.min(2, (f.fuses || 0) + I.count('fuse')) + '/2', s: 1, d: (f.fuses || 0) >= 2 }); if (f.read_notiz_strom) o.push({ t: 'Hebel laut Notiz stellen', s: 1 }); }
      if (!f.seal) o.push({ t: 'Sammle Ofuda: ' + Math.min(need, I.count('ofuda')) + '/' + need, d: I.count('ofuda') >= need });
      if (!f.seal) o.push({ t: 'Brich das Siegel am Treppenhaus' }); else if (!f.power) o.push({ t: 'Das Gittertor braucht Strom' }); else o.push({ t: 'Steig die Treppe hinauf' });
      return o;
    }
    if (n === 1) {
      const o = [];
      if (!f.lanterns) { o.push({ t: 'Entzünde die vier Steinlaternen im Dachgarten' }); o.push({ t: 'Streichhölzer', s: 1, d: I.has('matches') }); o.push({ t: 'Rollbilder ' + (f.scrolls || []).length + '/4', s: 1, d: (f.scrolls || []).length >= 4 }); }
      else if (!I.has('key_okami') && !f.u_key_okami) o.push({ t: 'Etwas hat sich im Kaiseki-Saal geöffnet' });
      else o.push({ t: 'Nimm die Dienstbotentreppe nach unten (Osten)' });
      return o;
    }
    const gifts = ['bell', 'mirror', 'rice', 'incense'], have = gifts.filter((g) => I.has(g)).length;
    if (!f.offered) return [{ t: 'Bring dem Schrein vier Gaben: ' + have + '/4' }, { t: '🔔 Glocke  🪞 Spiegel  🍚 Reis  🪔 Räucherwerk', s: 1 }];
    return [{ t: 'Öffne das Kellertor im Süden (Code)' }, { t: 'LAUF!', s: 1 }];
  };
})();
