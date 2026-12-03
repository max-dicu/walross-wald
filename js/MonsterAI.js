'use strict';
// WALROSS WALD – MonsterAI: Zustandsautomat (IDLE, PATROL, INVESTIGATE, SEARCH, CHASE, ATTACK, RETURN), Sicht (Sichtkegel + Rasterstrahl + Aufmerksamkeit),
// Gehör (Geräuschereignisse, durch Wände gedämpft), A*-Navigation, Türen öffnen, Wandschränke durchsuchen. Kennt den Spieler NICHT ständig.
(function () {
  const K = KG, T = K.T;
  const MonsterState = { IDLE: 'idle', PATROL: 'patrol', INVESTIGATE: 'investigate', SEARCH: 'search', CHASE: 'chase', ATTACK: 'attack', RETURN: 'return' };
  K.MonsterState = MonsterState;
  const DIFF = {
    leicht: { patrol: 1.35, inv: 2.2, chase: 4.4, hear: 0.75, sight: 0.8, aware: 0.7, lose: 3.2, search: 8, closet: 0.0, hunt: 0.15, grace: 30, n: 'Leicht' },
    normal: { patrol: 1.6, inv: 2.6, chase: 5.0, hear: 1.0, sight: 1.0, aware: 1.0, lose: 4.5, search: 11, closet: 0.25, hunt: 0.3, grace: 20, n: 'Normal' },
    schwer: { patrol: 1.9, inv: 3.0, chase: 5.6, hear: 1.25, sight: 1.15, aware: 1.35, lose: 6, search: 14, closet: 0.45, hunt: 0.45, grace: 14, n: 'Schwer' },
    albtraum: { patrol: 2.2, inv: 3.4, chase: 6.1, hear: 1.5, sight: 1.3, aware: 1.8, lose: 8, search: 18, closet: 0.65, hunt: 0.6, grace: 8, n: 'Albtraum' }
  };
  K.DIFF = DIFF;

  class MonsterBrain {
    constructor(monster, player, navigation) {
      this.monster = monster; this.player = player; this.navigation = navigation;
      this.state = MonsterState.PATROL; this.lastKnownPosition = new T.Vector3(); this.detectionRange = 18;
      this.anim = new K.MonsterAnimation(monster); this.anim.stepCb = (kind, sp) => { if (K.Snd) K.Snd.mstep({ x: this.x, y: 0.3, z: this.z }, kind, sp); };
      this.x = 0; this.z = 0; this.yaw = 0; this.speed = 0; this.path = []; this.pi = 0; this.repath = 0; this.awareness = 0; this.sees = false; this.timer = 0; this.stuckT = 0; this.lastP = { x: 0, z: 0 };
      this.noises = []; this.voiceT = 5; this.breathT = 3; this.active = false; this.D = DIFF.normal; this.mode = 'idle'; this.sawHide = null; this.lastSeenT = -99; this.screamT = 0; this.checkT = 0; this.enraged = false; this.t = 0;
    }
    setDifficulty(k) { this.D = DIFF[k] || DIFF.normal; }
    spawn(x, z, active) { this.x = x; this.z = z; this.y = undefined; this.path = []; this.state = MonsterState.PATROL; this.awareness = 0; this.active = active !== false; this.monster.visible = this.active; this.monster.position.set(x, 0, z); this.sawHide = null; }
    hear(x, z, r, type) { if (!this.active) return; this.noises.push({ x, z, r, type, t: this.t }); }
    update(deltaTime) {
      const dt = Math.min(deltaTime, 0.05); this.t += dt;
      if (!this.active) { this.monster.visible = false; return; }
      this.monster.visible = true;
      this.updateDetection(dt);
      this.updateState(dt);
      this.updateMovement(dt);
      this.updateAnimation(dt);
      this.updateAudio(dt);
    }
    distToPlayer() { const P = this.player; return Math.hypot(P.x - this.x, P.z - this.z); }

    // Sehen (Sichtkegel, Raster-Sichtlinie, Licht) + Hören
    updateDetection(dt) {
      const P = this.player, D = this.D, d = this.distToPlayer();
      let can = false;
      if (this.blindT > 0) this.blindT -= dt;
      if (!P.hidden && !(this.blindT > 0)) {
        const lit = K.Flash.on ? 1.35 : 1, dark = K.Game && K.Game.playerInDark() && !K.Flash.on ? 0.6 : 1;
        const range = this.detectionRange * D.sight * lit * dark * (P.isCrouching ? 0.7 : 1) * (this.state === MonsterState.CHASE ? 1.5 : 1);
        if (d < range) { const ang = Math.atan2(P.x - this.x, P.z - this.z) - this.yaw; const a = Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))); const fov = this.state === MonsterState.CHASE ? Math.PI : 1.15; if ((a < fov || d < 2.2) && K.Col.los(this.x, this.z, P.x, P.z)) can = true; }
      }
      this.sees = can;
      if (can) { const k = d < 5 ? 6 : (1.6 - d / this.detectionRange) * 1.4; this.awareness = Math.min(1.2, this.awareness + dt * Math.max(0.35, k) * D.aware * (P.isSprinting ? 1.5 : 1)); this.lastKnownPosition.set(P.x, 0, P.z); this.lastSeenT = this.t; }
      else this.awareness = Math.max(0, this.awareness - dt * (this.state === MonsterState.CHASE ? 0.05 : 0.18));
      // Wandschrank: hat es gesehen, wie du reingehst?
      if (P.hidden && this.t - this.lastSeenT < 1.6 && !this.sawHide && (this.state === MonsterState.CHASE || this.awareness > 0.6)) this.sawHide = P.hidden;
      if (!P.hidden) this.sawHide = null;
      // Geräusche (durch Wände gedämpft)
      for (const n of this.noises) { const nd = Math.hypot(n.x - this.x, n.z - this.z); const r = n.r * D.hear * (K.Col.los(this.x, this.z, n.x, n.z) ? 1 : 0.55); if (nd < r && this.state !== MonsterState.CHASE && this.state !== MonsterState.ATTACK) { const err = Math.min(3, nd * 0.12); this.lastKnownPosition.set(n.x + K.rand(-err, err), 0, n.z + K.rand(-err, err)); if (this.state !== MonsterState.INVESTIGATE || n.r > 8) { this.setState(MonsterState.INVESTIGATE); this.goTo(this.lastKnownPosition.x, this.lastKnownPosition.z); } } }
      this.noises.length = 0;
    }
    setState(s) { if (this.state === s) return; const prev = this.state; this.state = s; this.timer = 0;
      if (s === MonsterState.CHASE && prev !== MonsterState.ATTACK) { this.screamT = 0.7; if (K.Snd) { K.Snd.voice({ x: this.x, y: 1.6, z: this.z }, 'scream'); K.Snd.sting(); } if (K.Game) K.Game.onSpotted(); }
      if (s === MonsterState.SEARCH) this.searchT = this.D.search;
      if (s === MonsterState.IDLE) this.idleT = K.rand(1.5, 4);
    }
    updateState(dt) {
      const P = this.player, D = this.D, d = this.distToPlayer(); this.timer += dt;
      if (this.awareness >= 1 && this.state !== MonsterState.ATTACK && !P.hidden) this.setState(MonsterState.CHASE);
      switch (this.state) {
        case MonsterState.CHASE: {
          if (this.sees) { this.chaseLost = 0; if (this.repath <= 0) { this.goTo(P.x, P.z); this.repath = 0.35; } }
          else { this.chaseLost = (this.chaseLost || 0) + dt; if (this.repath <= 0) { this.goTo(this.lastKnownPosition.x, this.lastKnownPosition.z); this.repath = 1.2; } if (this.chaseLost > D.lose * (this.enraged ? 1.6 : 1) || (P.hidden && !this.sawHide && this.chaseLost > 1.5)) { this.setState(MonsterState.SEARCH); this.awareness = 0.4; } }
          if (P.hidden && this.sawHide === P.hidden) { this.goTo(P.hidden.ox, P.hidden.oz); if (Math.hypot(P.hidden.ox - this.x, P.hidden.oz - this.z) < 1.4) { this.setState(MonsterState.ATTACK); this.attackT = 0; this.pullOut = true; } }
          else if (!P.hidden && d < 1.35 && K.Col.los(this.x, this.z, P.x, P.z)) { this.setState(MonsterState.ATTACK); this.attackT = 0; }
          break; }
        case MonsterState.ATTACK: { this.attackT += dt; if (this.attackT > 0.45) { const ok = this.pullOut || (d < 2.0 && !P.hidden); this.pullOut = false; if (ok && K.Game) K.Game.die(); else { this.setState(MonsterState.SEARCH); } } break; }
        case MonsterState.INVESTIGATE: { if (this.arrived()) { this.setState(MonsterState.SEARCH); } break; }
        case MonsterState.SEARCH: {
          this.searchT -= dt;
          if (this.arrived()) { this.pauseT = (this.pauseT || 0) + dt; if (this.pauseT > K.rand(0.8, 2.2)) { this.pauseT = 0; this.checkCloset() || this.wanderNear(this.lastKnownPosition.x, this.lastKnownPosition.z, 6); } }
          if (this.searchT <= 0) { this.setState(MonsterState.RETURN); const far = K.Col.randomCell((x, z) => Math.hypot(x - P.x, z - P.z) > 20); if (far) this.goTo(far.x, far.z); }
          break; }
        case MonsterState.RETURN: { if (this.arrived() || this.timer > 25) this.setState(MonsterState.PATROL); break; }
        case MonsterState.IDLE: { this.idleT -= dt; if (this.idleT <= 0) this.setState(MonsterState.PATROL); break; }
        default: { // PATROL
          if (this.arrived() || !this.path.length) {
            if (this.timer > 1 && Math.random() < 0.35) { this.setState(MonsterState.IDLE); break; }
            const hunt = Math.random() < D.hunt * (this.enraged ? 1.8 : 1);
            const goal = hunt ? K.Col.randomCell((x, z) => Math.hypot(x - P.x, z - P.z) < 14 && Math.hypot(x - P.x, z - P.z) > 4) : K.Col.randomCell((x, z) => Math.hypot(x - this.x, z - this.z) > 10);
            if (goal) this.goTo(goal.x, goal.z); this.timer = 0;
          } }
      }
    }
    // Wandschränke in der Nähe öffnen (bei Suche)
    checkCloset() {
      const P = this.player, D = this.D; if (this.checkT > this.t) return false;
      const hs = (K.Game.L.hides || []).filter((h) => Math.hypot(h.ox - this.x, h.oz - this.z) < 4.5); if (!hs.length) return false;
      const h = K.pick(hs); this.checkT = this.t + K.rand(3, 6); this.goTo(h.ox, h.oz); this.closetTarget = h; return true;
    }
    wanderNear(x, z, r) { const c = K.Col.randomCell((cx, cz) => Math.hypot(cx - x, cz - z) < r); if (c) this.goTo(c.x, c.z); }
    goTo(x, z) { this.path = K.Col.path(this.x, this.z, x, z); this.pi = 0; this.goal = { x, z }; }
    arrived() { return !this.path.length || this.pi >= this.path.length; }

    updateMovement(dt) {
      const D = this.D; this.repath -= dt;
      let sp = this.state === MonsterState.CHASE ? D.chase * (this.enraged ? 1.08 : 1) : this.state === MonsterState.INVESTIGATE ? D.inv : this.state === MonsterState.SEARCH ? D.patrol * 0.9 : this.state === MonsterState.RETURN ? D.patrol * 1.1 : this.state === MonsterState.PATROL ? D.patrol : 0;
      if (this.screamT > 0) { this.screamT -= dt; sp = 0; const P = this.player; this.yaw = this.turn(this.yaw, Math.atan2(P.x - this.x, P.z - this.z), dt * 8); }
      if (this.state === MonsterState.ATTACK) sp = 0;
      // Wandschrank-Kontrolle angekommen?
      if (this.closetTarget && Math.hypot(this.closetTarget.ox - this.x, this.closetTarget.oz - this.z) < 1.2) { const h = this.closetTarget; this.closetTarget = null; if (K.Game) K.Game.monsterOpensCloset(h); if (this.player.hidden === h) { const found = this.sawHide === h || Math.random() < this.D.closet; if (found) { this.setState(MonsterState.ATTACK); this.attackT = 0; this.pullOut = true; } } }
      if (this.arrived() || sp <= 0) { this.speed = K.lerp(this.speed, 0, Math.min(1, dt * 6)); this.place(); return; }
      // Glätten: überspringe Punkte, wenn direkt begehbar
      while (this.pi < this.path.length - 1 && K.Col.los(this.x, this.z, this.path[this.pi + 1].x, this.path[this.pi + 1].z, true)) this.pi++;
      const tg = this.path[this.pi]; let dx = tg.x - this.x, dz = tg.z - this.z, dd = Math.hypot(dx, dz);
      // Tür im Weg? → öffnen und kurz warten
      const door = this.doorAhead(tg); if (door) { if (door.locked) { this.path = []; return; } K.Doors.set(door, true, 'monster'); if (door.blocking) { this.speed = K.lerp(this.speed, 0, Math.min(1, dt * 8)); this.place(); return; } }
      if (dd < 0.25) { this.pi++; this.place(); return; }
      this.speed = K.lerp(this.speed, sp, Math.min(1, dt * 3));
      const want = Math.atan2(dx, dz); this.yaw = this.turn(this.yaw, want, dt * (this.state === MonsterState.CHASE ? 7 : 4));
      const step = Math.min(dd, this.speed * dt); this.x += dx / dd * step; this.z += dz / dd * step;
      const p = { x: this.x, z: this.z }; K.Col.collide(p, 0.42, { monster: true }); this.x = p.x; this.z = p.z;
      // festgefahren?
      this.stuckT += dt; if (this.stuckT > 2.5) { if (Math.hypot(this.x - this.lastP.x, this.z - this.lastP.z) < 0.4) { if (this.goal) this.goTo(this.goal.x, this.goal.z); if (this.arrived()) this.path = []; this.pi = Math.min(this.pi + 1, this.path.length); } this.stuckT = 0; this.lastP = { x: this.x, z: this.z }; }
      this.place();
    }
    doorAhead(tg) { const cx = Math.floor(this.x), cz = Math.floor(this.z), nx = Math.floor(tg.x), nz = Math.floor(tg.z); if (cx === nx && cz === nz) return null; const C = K.Col; const chk = (t, x, z) => { const d = t === 'h' ? C.doorH(x, z) : C.doorV(x, z); return d && d.blocking ? d : null; };
      if (nx === cx) return chk('h', cx, Math.max(cz, nz)); if (nz === cz) return chk('v', Math.max(cx, nx), cz); return chk('h', cx, Math.max(cz, nz)) || chk('v', Math.max(cx, nx), cz); }
    turn(a, b, k) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); }
    place() { const gy = K.Col.groundAt(this.x, this.z); this.y = (this.y === undefined ? gy : this.y + (gy - this.y) * 0.3); this.monster.position.set(this.x, this.y, this.z); this.monster.rotation.y = this.yaw; }
    updateAnimation(dt) {
      const P = this.player; let mode = 'idle';
      if (this.state === MonsterState.ATTACK) mode = 'attack'; else if (this.screamT > 0) mode = 'scream'; else if (this.speed > 3.2) mode = 'run'; else if (this.speed > 0.3) mode = this.state === MonsterState.SEARCH ? 'search' : 'walk'; else if (this.state === MonsterState.SEARCH || this.state === MonsterState.IDLE) mode = 'search';
      this.mode = mode;
      const look = (this.sees || this.state === MonsterState.ATTACK) ? new T.Vector3(P.x, 1.5, P.z) : null;
      this.anim.update(dt, { mode, speed: this.speed, look });
    }
    updateAudio(dt) {
      const pos = { x: this.x, y: 1.5, z: this.z }, d = this.distToPlayer();
      this.breathT -= dt; if (this.breathT <= 0) { this.breathT = this.state === MonsterState.CHASE ? K.rand(1.2, 2) : K.rand(3, 6); if (d < 22) K.Snd.mbreath(pos, this.state === MonsterState.CHASE ? 1.4 : 1); }
      this.voiceT -= dt; if (this.voiceT <= 0) { this.voiceT = this.state === MonsterState.CHASE ? K.rand(2.5, 4.5) : K.rand(9, 18); if (d < 30) { if (this.state === MonsterState.CHASE) K.Snd.voice(pos, 'growl', 1.1); else if (Math.random() < 0.5) K.Snd.voice(pos, 'mutter', 0.7); else K.Snd.whisper(pos); } }
    }
  }
  K.MonsterBrain = MonsterBrain;
})();
