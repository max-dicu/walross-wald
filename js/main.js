'use strict';
// WALROSS WALD – Hauptprogramm: Spielzustand, Stockwerke laden/wechseln (Treppen), Spielschleife, Eingabe, Tod/Respawn, Sieg, Menü-Hintergrund.
(function () {
  const K = KG, T = K.T;
  K.time = 0;
  K.settings = Object.assign({ vol: 0.8, music: 0.6, sens: 1, fov: 72, quality: K.isTouch ? 'medium' : 'high', grain: true }, (() => { try { return JSON.parse(localStorage.getItem('walrosswald-settings') || localStorage.getItem('kageyama-settings') || '{}'); } catch (e) { return {}; } })());
  const G = { state: 'boot', level: 0, diff: 'normal', flags: {}, deaths: 0, playTime: 0, paused: null, need: { ofuda: 4, extra: 1, batt: 4 } };
  K.Game = G;

  G.init = () => {
    K.Light.init(); K.scene.add(K.camera); K.Flash.init();
    G.player = new K.PlayerController(K.camera, K.scene); G.player.sens = K.settings.sens;
    G.monster = new K.FusionMonster(K.scene); G.monster.visible = false;
    G.brain = new K.MonsterBrain(G.monster, G.player, K.Col); K.AI = G.brain;
    G.inter = new K.InteractionSystem(K.camera, K.scene);
    K.Snd.vol = K.settings.vol; K.Snd.music = K.settings.music;
    K.Light.setQuality(K.settings.quality); if (K.Light.U) K.Light.U.grain.value = K.settings.grain ? 1 : 0.15;
    K.UI.init(G);
    G.menuScene();
    requestAnimationFrame(loop);
    if (K.DEBUG) window.KGD = G;
  };

  // ---------- Spielstart ----------
  G.setup = (diff, seed) => {
    G.diff = diff; G.seed = seed;
    G.need = { ofuda: { leicht: 3, normal: 4, schwer: 5, albtraum: 6 }[diff] || 4, extra: diff === 'leicht' ? 2 : 1, batt: { leicht: 6, normal: 4, schwer: 3, albtraum: 2 }[diff] || 4 };
    const r = K.srng(seed * 7 + 3);
    let pat; do { pat = [0, 1, 2, 3].map(() => r() < 0.5); } while (pat.every((b) => b === pat[0]));
    const order = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    G.secret = { pattern: pat, order, code: [1 + Math.floor(r() * 9), Math.floor(r() * 10), 1 + Math.floor(r() * 9)] };
    G.docs = K.Levels.docs(G);
    G.docs.ziffer3 = { id: 'ziffer3', title: 'Das letzte Zeichen', text: 'Der Rauch des Räucherwerks formt über dem Schrein eine Ziffer:\n\n  ' + G.secret.code[2] + '\n\nDer Code des Kellertors lautet also: ' + G.secret.code.join(' – ') + '\n\nIrgendwo hinter dir klatschen Hände auf Stein. Es kommt.' };
    G.brain.setDifficulty(diff);
    K.Flash.drain = { leicht: 0.005, normal: 0.0075, schwer: 0.0095, albtraum: 0.012 }[diff] || 0.0075;
  };
  G.newGame = (diff) => {
    K.Save.clear(); G.setup(diff, Math.floor(Math.random() * 1e9)); G.flags = {}; G.world = {}; G.follow = null; G.deaths = 0; G.playTime = 0;
    K.Inv.reset(); K.Flash.has = false; K.Flash.on = false; K.Flash.battery = 1;
    G.loadLevel(0, null);
  };
  G.continueGame = () => { const s = K.Save.read(); if (!s) { K.UI.title(); return; } G.setup(s.diff, s.seed); G.deaths = s.deaths || 0; G.playTime = s.time || 0; G.loadLevel(s.level, s); };

  // ---------- Ebenen ----------
  const sharedGeo = new Set(Object.values(K.G));
  G.unload = () => {
    if (!G.L) return; K.scene.remove(G.L.group);
    G.L.group.traverse((o) => { if (o.geometry && !sharedGeo.has(o.geometry)) o.geometry.dispose(); });
    G.L = null; K.Horror.reset(null); K.Puzzle.reset();
  };
  G.loadLevel = (n, snap, opt) => {
    opt = opt || {}; G.unload(); G.level = n; G.paused = null;
    if (snap) { G.world = JSON.parse(JSON.stringify(snap.world || {})); G.flags = JSON.parse(JSON.stringify(snap.flags || {})); K.Inv.load(snap.inv || {}, G.docs); K.Flash.has = !!(snap.flash && snap.flash.has); K.Flash.battery = snap.flash ? snap.flash.battery : 1; K.Flash.on = K.Flash.has; }
    K.Light.power = true; K.Light.blackout = 0;
    const L = K.Levels.build(n, G); G.L = L;
    if (G.world[n]) K.Save.restore(G.world[n], L); else if (snap && !snap.world) K.Save.restore(snap, L);
    G.flags['visited' + n] = 1;
    if (G.flags.power) for (const d of K.Doors.list) if (d.lock === 'power') { d.locked = false; d.lock = null; if (d.lockMesh) { d.lockMesh.visible = false; d.lockMesh2.visible = false; } }
    if (n === 0 && G.flags.blackout && !G.flags.power) K.Light.power = false;
    K.Light.setLevel(L, L.opt.moon); G.inter.setLevel(L); K.Horror.reset(L);
    const arr = opt.arrive && L.stairs.find((q) => q.id === opt.arrive), start = arr ? arr.arrive : L.start;
    const st = snap && snap.cp ? snap.cp : start; G.player.place(st.x, st.z, st.yaw); G.player.isCrouching = false;
    G.brain.enraged = !!G.flags.offered; G.brain.spawn(L.monsterStart.x, L.monsterStart.z, false);
    G.monsterT = n === 0 && !G.flags.blackout ? 150 : K.DIFF[G.diff].grace * (snap ? 0.5 : arr ? 0.7 : 1);
    G.follow = opt.chase && arr ? { x: arr.inner.x, z: arr.inner.z, t: 4.5 } : null;
    K.Snd.ambient(true, L.opt.amb);
    G.state = 'play'; G.dieT = 0; K.pressed = {};
    K.UI.hideAll(); if (!opt.quiet) K.UI.card(K.Levels.names[n], 'Stockwerk ' + (n + 1) + ' / 3 · ' + K.DIFF[G.diff].n);
    if (!snap || snap.level !== n) G.checkpoint(false, start);
    K.UI.fade(false);
  };
  G.changeFloor = (e) => {
    if (G.state !== 'play' || G.trans) return; G.trans = true; K.UI.fade(true); K.Snd.creak({ x: G.player.x, y: 1, z: G.player.z });
    const chase = G.brain.active && G.brain.state === 'chase';
    setTimeout(() => { G.trans = false; if (G.state !== 'play') return; G.world[G.level] = K.Save.floor(G.L); const first = !G.flags['visited' + e.to]; G.loadLevel(e.to, null, { arrive: e.toId, chase, quiet: !first }); if (chase) K.UI.toast('Hinter dir auf der Treppe: peta … peta … peta …', 3.5); }, 900);
  };
  G.escape = () => { if (G.state !== 'play' || G.trans) return; G.trans = true; K.UI.fade(true); setTimeout(() => { G.trans = false; G.win(); }, 1300); };
  G.checkpoint = (msg, cp) => { if (!G.L) return; const s = K.Save.snapshot(G, cp); K.Save.write(s); if (msg !== false) K.UI.toast('💾 Checkpoint gespeichert', 2.2); };

  // ---------- Ereignisse ----------
  G.event = (name) => {
    const P = G.player;
    if (name === 'blackout' && !G.flags.blackout) {
      G.flags.blackout = 1;
      setTimeout(() => { K.Light.flickerArea(P.x, P.z, 30, 1.3); K.Snd.creak({ x: P.x + 3, y: 2, z: P.z }); }, 1200);
      setTimeout(() => { K.Light.power = false; K.Snd.sting(); K.Snd.thunder(); K.UI.toast('Mit einem Knall fällt der Strom aus.', 4); }, 2500);
      setTimeout(() => { K.Snd.voice({ x: P.x - 20, y: 1, z: P.z - 25 }, 'scream', 0.6); K.UI.toast('Irgendwo im Haus klatschen Hände auf Holz … peta … peta …', 4.5); G.monsterT = Math.min(G.monsterT, 4); }, 5000);
      setTimeout(() => G.checkpoint(), 6500);
    }
    if (name === 'enrage') {
      G.brain.enraged = true; if (!G.brain.active) { G.monsterT = 0; }
      setTimeout(() => { const B = G.brain; if (!B.active) return; B.lastKnownPosition.set(P.x, 0, P.z); B.setState('investigate'); B.goTo(P.x, P.z); K.Snd.voice({ x: B.x, y: 1.5, z: B.z }, 'scream', 1.2); K.UI.toast('Es hat die Gaben gerochen. Es kommt – schnell zum Tor!', 4); }, 600);
    }
  };
  G.setPower = (on) => {
    K.Light.power = on; G.flags.power = on; K.Snd.good();
    for (const d of K.Doors.list) if (d.lock === 'power') K.Doors.unlock(d);
    K.Light.flickerArea(G.player.x, G.player.z, 40, 1.2);
    K.UI.toast('⚡ Der Strom ist wieder da. Das Gittertor am Treppenhaus ist entriegelt.', 4.5); G.checkpoint();
  };
  G.playerInDark = () => {
    const P = G.player; const r = K.Col.roomAt(P.x, P.z); if (r && r.outdoor && G.L.opt.moon) return false;
    for (const p of K.Light.pool) if (p.l.intensity > 0.8 && Math.hypot(p.l.position.x - P.x, p.l.position.z - P.z) < p.l.distance * 0.55) return false;
    return true;
  };
  G.onSpotted = () => { K.Light.fx.fear = 1; K.Light.fx.hurt = 0.4; };
  G.monsterOpensCloset = (h) => { h.mOpen = 1.6; K.Snd.closet(true); };

  // ---------- Interaktion ----------
  G.useDoor = (d) => {
    if (d.locked) {
      const f = G.flags;
      if (d.lock === 'seal') { const need = G.need.ofuda, have = K.Inv.count('ofuda'); if (have >= need) { K.Inv.remove('ofuda', need); K.Doors.unlock(d); f.seal = 1; K.Snd.bell({ x: d.cx, y: 1.5, z: d.cz }); K.UI.toast('Die Ofuda verbrennen in deiner Hand. Das Siegel ist gebrochen.', 4); G.checkpoint(); } else { K.Snd.locked(d); K.UI.toast('Ein Bannsiegel. Du brauchst ' + need + ' Ofuda (' + have + '/' + need + ').'); } return; }
      if (d.lock === 'power') { K.Snd.locked(d); K.UI.toast('Das Gittertor hat ein Elektroschloss. Ohne Strom bewegt sich nichts.'); return; }
      if (d.lock === 'code') { K.Puzzle.keypad(d); return; }
      if (d.lock === 'puzzle') { K.Snd.knock({ x: d.cx, y: 1.3, z: d.cz }, 2); K.UI.toast('Die Wand klingt hohl …'); return; }
      if (d.lock === 'barred') { K.Snd.locked(d); K.UI.toast('Von außen verrammelt. Hier kommst du nicht raus.'); return; }
      if (K.Inv.has(d.lock)) { const id = d.lock; K.Inv.remove(id); f['u_' + id] = 1; K.Doors.unlock(d); K.Doors.set(d, true, 'player'); K.UI.toast('Aufgeschlossen: ' + (d.lockName || K.Inv.NAMES[id])); return; }
      K.Snd.locked(d); K.UI.toast('Verschlossen' + (d.lockName ? ' – ' + d.lockName : '') + '.'); if (K.AI) K.AI.hear(d.cx, d.cz, 4, 'rattle'); return;
    }
    K.Doors.set(d, d.target < 0.5, 'player');
  };
  G.toggleHide = (h) => {
    const P = G.player;
    if (P.hidden) { P.unhide(); h = h || G.lastHide; if (h) h.mOpen = 0.4; K.Snd.closet(false); if (K.AI) K.AI.hear(P.x, P.z, 3, 'closet'); return; }
    G.lastHide = h; h.target = 1; h.pend = 0.35; K.Snd.closet(true); if (K.AI) K.AI.hear(h.ox, h.oz, 2.5, 'closet');
    setTimeout(() => { if (G.state === 'play') { P.hide(h); h.target = 0; } }, 350);
  };
  G.pickup = (p) => {
    if (p.taken) return; p.taken = true; p.g.visible = false; K.Snd.pick();
    if (p.kind === 'flash') { K.Flash.has = true; K.Flash.on = true; K.Inv.add('flash'); K.UI.toast('🔦 Taschenlampe! [F] ein/aus. Licht macht dich aber sichtbar.', 4.5); }
    else if (p.kind === 'battery') { K.Flash.battery = Math.min(1, K.Flash.battery + 0.35); K.UI.toast('🔋 Batterie eingesetzt (' + Math.round(K.Flash.battery * 100) + ' %)'); }
    else if (p.kind === 'doc') { K.Inv.addDoc(p.doc); G.flags['read_' + p.doc.id] = 1; K.UI.readDoc(p.doc); }
    else { K.Inv.add(p.item); const n = K.Inv.NAMES[p.item] || p.item; K.UI.toast((K.Inv.ICONS[p.item] || '') + ' ' + n + (p.item === 'ofuda' ? ' (' + K.Inv.count('ofuda') + '/' + G.need.ofuda + ')' : '')); }
    if (p.onTake) p.onTake();
  };

  // ---------- Tod / Sieg / Menü ----------
  G.die = () => {
    if (G.state !== 'play') return; G.state = 'dying'; G.dieT = 0; G.deaths++;
    const P = G.player; if (P.hidden) { const h = P.hidden; P.hidden = null; P.x = h.ox; P.z = h.oz; }
    K.Flash.on = K.Flash.has; K.Snd.jumpscare(); K.Light.fx.hurt = 1; K.Light.fx.near = 1;
    const c = K.camera, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); G.monster.position.set(P.x + fx * 1.25, 0, P.z + fz * 1.25); G.monster.rotation.y = Math.atan2(-fx, -fz); G.monster.visible = true;
    c.position.set(P.x, 1.45, P.z);
    if (!G.dLight) { G.dLight = new T.PointLight(0xff6050, 0, 4, 2); K.scene.add(G.dLight); } G.dLight.position.set(P.x + fx * 0.4, 1.7, P.z + fz * 0.4); G.dLight.intensity = 9;
  };
  G.updateDying = (dt) => {
    G.dieT += dt; const B = G.brain; B.anim.update(dt, { mode: G.dieT < 0.6 ? 'scream' : 'attack', speed: 0, look: K.camera.position.clone() });
    const hp = new T.Vector3(); (G.monster.R.head || G.monster).getWorldPosition(hp); K.camera.lookAt(hp.x, hp.y - 0.1, hp.z); K.camera.position.y = 1.45 - Math.min(1, G.dieT) * 0.4;
    K.camera.rotation.z += Math.sin(G.dieT * 40) * 0.02 * Math.max(0, 1 - G.dieT);
    K.Light.fx.dark = Math.max(0, (G.dieT - 1.2) * 1.4);
    if (G.dieT > 2.0) { G.dLight.intensity = 0; G.state = 'dead'; K.Light.fx.dark = 1; K.unlock(); K.Snd.ambient(false); K.Snd.chase = 0; K.UI.dead(); }
  };
  G.respawn = () => { K.Light.fx.dark = 0; K.Light.fx.near = 0; const s = K.Save.read(); if (!s) { G.toMenu(); return; } s.deaths = G.deaths; G.playTime = Math.max(G.playTime, s.time || 0); G.loadLevel(s.level, s); };
  G.win = () => { G.state = 'won'; K.unlock(); K.Snd.chase = 0; K.Snd.ambient(false); K.Snd.good(); K.Save.clear(); K.UI.fade(false); K.UI.win({ diff: K.DIFF[G.diff].n, time: G.playTime, deaths: G.deaths }); };
  G.toMenu = () => { if (G.state === 'play' && G.L) G.checkpoint(false); K.unlock(); K.Snd.chase = 0; K.Snd.ambient(false); K.Light.fx.dark = 0; G.menuScene(); };
  G.menuScene = () => {
    G.unload(); G.setup('normal', 4242); G.flags = {}; G.world = {}; G.follow = null; G.state = 'menu'; G.paused = null;
    const L = K.Levels.build(0, G); G.L = L; K.Light.power = true; K.Light.setLevel(L, true); G.brain.spawn(20, 23, false); G.monster.visible = false;
    K.Flash.on = false; G.menuT = 0; K.UI.title();
  };

  // ---------- Schleife ----------
  let last = performance.now(), hb = 0;
  function input() {
    const k = K.keys, t = K.touch; const inp = { mx: (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), mz: (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), sprint: !!(k.ShiftLeft || k.ShiftRight), crouchToggle: K.consume('KeyC') || K.consume('ControlLeft'), lookX: K.mouse.dx, lookY: K.mouse.dy };
    K.mouse.dx = 0; K.mouse.dy = 0;
    if (t) { if (t.mx || t.mz) { inp.mx = t.mx; inp.mz = t.mz; } inp.sprint = inp.sprint || t.sprint; inp.lookX += t.lx; inp.lookY += t.ly; t.lx = 0; t.ly = 0; }
    return inp;
  }
  G.update = (dt) => {
    const P = G.player, B = G.brain;
    if (K.consume('Tab') || K.consume('KeyI')) K.UI.toggleInv();
    if (K.consume('KeyP')) K.UI.pause();
    if (G.paused) { K.mouse.dx = K.mouse.dy = 0; return; }
    G.playTime += dt;
    P.update(dt, input());
    if (K.consume('KeyF')) K.Flash.toggle();
    const md = B.active ? B.distToPlayer() : 99; K.Flash.ext = md < 6 ? (Math.random() < (6 - md) / 9 ? 0.15 : 1) : 1;
    K.Flash.update(dt, K.time, P);
    G.inter.update();
    if (K.consume('KeyE') || K.consume('Mouse0') || K.consume('Space')) { if (P.hidden) G.toggleHide(); else G.inter.use(G); }
    // Monster erscheint
    if (!B.active && G.follow) { G.follow.t -= dt; if (G.follow.t <= 0) { const f = G.follow; G.follow = null; B.spawn(f.x, f.z, true); B.awareness = 1; B.lastKnownPosition.set(P.x, 0, P.z); B.setState('chase'); B.goTo(P.x, P.z); K.Snd.voice({ x: f.x, y: 1.5, z: f.z }, 'scream', 1); } }
    else if (!B.active) { G.monsterT -= dt; if (G.monsterT <= 0) { const c = K.Col.randomCell((x, z) => Math.hypot(x - P.x, z - P.z) > 24 && K.Col.path(x, z, P.x, P.z).length > 0) || G.L.monsterStart; B.spawn(c.x, c.z, true); B.setState('patrol'); } }
    B.update(dt);
    K.Doors.update(dt); K.Horror.update(dt, G); K.Puzzle.update(dt, K.time);
    // Schränke/Spinde animieren
    for (const h of G.L.hides) { const want = Math.max(h.target || 0, h.mOpen > 0 ? 1 : 0, P.hidden === h ? 0.09 : 0); if (h.mOpen > 0) h.mOpen -= dt; h.open += (want - h.open) * Math.min(1, dt * 9); if (h.doors) h.doors.forEach((q) => { q.p.position.x = q.x0 + (q.s > 0 ? -1 : 0) * h.open * 0.86; q.p.position.z = 0.4 - (q.s > 0 ? h.open * 0.05 : 0); }); if (h.locker) h.locker.rotation.y = -h.open * 1.5; }
    // Angst-Effekte
    const vis = B.active && K.Col.los(P.x, P.z, B.x, B.z);
    const near = B.active ? K.clamp(1 - (md - 2) / (vis ? 11 : 6), 0, 1) * (vis ? 1 : 0.55) : 0;
    const fx = K.Light.fx; fx.near += (near - fx.near) * Math.min(1, dt * 3); fx.fear += ((B.state === 'chase' ? 1 : near * 0.7) - fx.fear) * Math.min(1, dt * 1.5); fx.dark = P.hidden ? 0.15 : 0;
    hb -= dt; if (near > 0.25 && hb <= 0) { hb = 1.1 - near * 0.6; K.Snd.heart(near); }
    K.Snd.listener(K.camera); K.Snd.chase = B.state === 'chase' ? 1 : Math.max(0, near - 0.3) * 0.6; K.Snd.musicTick(); K.Snd.ambTick(dt, K.camera.position);
    if (P.exhausted && Math.random() < dt * 1.5) K.Snd.breathe(0.6);
    // Sieg: durch das Kellertor
    if (G.level === 2 && G.flags.gateOpen && P.z > 54.9) G.escape();
    // Treppen: oben/unten angekommen → anderes Stockwerk
    if (!P.hidden) { const sa = K.Col.stairAt(P.x, P.z); if (sa && sa.t > 0.82) { const e = G.L.stairs.find((q) => q.ramp === sa.r); if (e) G.changeFloor(e); } }
    K.UI.hud(dt);
  };
  G.updateMenu = (dt) => { G.menuT += dt; const a = G.menuT * 0.06; K.camera.position.set(42 + Math.sin(a) * 1.5, 1.7, 55 + Math.cos(a) * 1); K.camera.rotation.set(-0.05, Math.sin(G.menuT * 0.05) * 0.6, 0, 'YXZ'); K.Doors.update(dt); };
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; K.time += dt;
    if (G.state === 'play') G.update(dt); else if (G.state === 'dying') G.updateDying(dt); else if (G.state === 'menu') G.updateMenu(dt);
    K.Light.update(dt, K.time); K.Light.render();
  }
  K.loopOnce = (dt) => { K.time += dt; if (G.state === 'play') G.update(dt); else if (G.state === 'dying') G.updateDying(dt); else if (G.state === 'menu') G.updateMenu(dt); K.Light.update(dt, K.time); K.Light.render(); };
  addEventListener('load', G.init);
})();
