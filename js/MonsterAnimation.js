'use strict';
// WALROSS WALD – MonsterAnimation: prozedurale Gangarten der Fusion (Vierbeiner-Diagonalgang auf Händen + Hinterläufen),
// Überblendung zwischen idle / walk / run / search / scream / attack, Kopf-Tracking, Kiefer/Bauchmaul, Haare, Katze, Schwanz.
(function () {
  const K = KG, T = K.T;
  const POSES = {
    idle: { spine: 0.55, sh: -0.95, el: -0.25, th: -0.2, kn: 0.6, bob: 0.02, amp: 0, arm: 0, neck: -0.5 },
    walk: { spine: 0.62, sh: -0.95, el: -0.3, th: -0.25, kn: 0.65, bob: 0.05, amp: 0.45, arm: 0.42, neck: -0.55 },
    run: { spine: 0.82, sh: -1.15, el: -0.2, th: -0.3, kn: 0.7, bob: 0.1, amp: 0.85, arm: 0.75, neck: -0.75 },
    search: { spine: 0.5, sh: -0.85, el: -0.35, th: -0.2, kn: 0.62, bob: 0.03, amp: 0.3, arm: 0.28, neck: -0.35 },
    scream: { spine: 0.12, sh: -1.6, el: -0.6, th: -0.1, kn: 0.35, bob: 0.0, amp: 0, arm: 0, neck: 0.15 },
    attack: { spine: 0.05, sh: -2.5, el: -0.3, th: -0.05, kn: 0.3, bob: 0.0, amp: 0, arm: 0, neck: 0.25 }
  };
  class MonsterAnimation {
    constructor(monster) { this.m = monster; this.R = monster.R; this.p = 0; this.cur = Object.assign({}, POSES.idle); this.jaw = 0; this.maw = 0; this.t = 0; this.tw = 0; this.look = 0; this.lookP = 0; this.stepCb = null; this.lastFoot = [0, 0, 0, 0]; }
    update(dt, st) {
      const R = this.R, mode = st.mode || 'idle', P = POSES[mode] || POSES.idle; this.t += dt;
      const k = Math.min(1, dt * (mode === 'attack' || mode === 'scream' ? 9 : 4));
      for (const key in P) this.cur[key] += (P[key] - this.cur[key]) * k;
      const c = this.cur, sp = st.speed || 0;
      this.p += dt * (0.9 + sp * 1.55);
      const p = this.p, A = c.amp, B = c.arm;
      // Atmen / Wippen
      R.body.position.y = Math.abs(Math.sin(p)) * c.bob * (sp > 0.1 ? 1 : 0) + Math.sin(this.t * 1.7) * 0.012;
      R.spine.rotation.x = c.spine + Math.sin(p * 2) * 0.03 * A;
      R.spine.rotation.z = Math.sin(p) * 0.06 * A;
      R.belly.scale.set(0.5 + Math.sin(this.t * 1.7) * 0.012, 0.55, 0.52 + Math.sin(this.t * 1.7) * 0.015);
      // Beine (Hinterläufe)
      R.legs.forEach((L, i) => { const ph = p + (i ? Math.PI : 0); const sw = Math.sin(ph); L.th.rotation.x = c.th - sw * A * 0.8; L.kn.rotation.x = c.kn + Math.max(0, Math.cos(ph)) * A * 0.9; L.an.rotation.x = -0.25 - Math.max(0, -Math.cos(ph)) * A * 0.4; L.th.rotation.z = L.s * 0.08; this.foot(i, Math.cos(ph), sp); });
      // Arme (diagonal zu den Beinen)
      R.arms.forEach((a, i) => { const ph = p + (i ? 0 : Math.PI); const sw = Math.sin(ph);
        if (mode === 'attack') { a.sh.rotation.set(c.sh + Math.sin(this.t * 14) * 0.08, 0, a.s * 0.5); a.el.rotation.x = c.el; }
        else if (mode === 'scream') { a.sh.rotation.set(c.sh, 0, a.s * 1.1 + Math.sin(this.t * 9 + i) * 0.1); a.el.rotation.x = c.el; }
        else { a.sh.rotation.set(c.sh - sw * B, 0, a.s * 0.18); a.el.rotation.x = c.el - Math.max(0, Math.cos(ph)) * B * 0.9; }
        a.fingers.forEach((f, j) => { f.rotation.x = 1.0 + Math.sin(this.t * 6 + j) * 0.12 + (mode === 'attack' ? -0.6 : 0); });
        this.foot(2 + i, Math.cos(ph), sp); });
      // Kopf / Hals: schaut zum Ziel
      let yaw = 0, pitch = 0;
      if (st.look) { const wp = new T.Vector3(); R.neck.getWorldPosition(wp); const inv = this.m.rotation.y; const dx = st.look.x - wp.x, dz = st.look.z - wp.z, dy = st.look.y - wp.y; const a = Math.atan2(dx, dz) - inv; yaw = Math.atan2(Math.sin(a), Math.cos(a)); yaw = K.clamp(yaw, -1.0, 1.0); pitch = K.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.6, 0.5); }
      this.look += (yaw - this.look) * Math.min(1, dt * 5); this.lookP += (pitch - this.lookP) * Math.min(1, dt * 5);
      R.neck.rotation.x = c.neck - this.lookP * 0.6 + Math.sin(p * 2) * 0.04 * A; R.neck.rotation.y = this.look * 0.6;
      // ruckartige Kopfneigung (unheimlich)
      this.tw -= dt; if (this.tw <= 0) { this.tw = mode === 'search' ? K.rand(0.25, 0.8) : K.rand(0.8, 2.6); this.twZ = K.rand(-0.6, 0.6); }
      R.head.rotation.z += ((this.twZ || 0) * (mode === 'run' ? 0.3 : 1) - R.head.rotation.z) * Math.min(1, dt * 14);
      R.head.rotation.y = this.look * 0.5 + (mode === 'search' ? Math.sin(this.t * 2.2) * 0.6 : 0);
      // Daniels Kopf zuckt
      R.dHead.rotation.set(Math.sin(this.t * 13) * 0.08 * (Math.sin(this.t * 0.7) > 0.3 ? 1 : 0), Math.sin(this.t * 0.9) * 0.6, 0.3 + Math.sin(this.t * 17) * 0.05);
      // Kiefer + Bauchmaul
      const jawT = st.jaw !== undefined ? st.jaw : (mode === 'scream' ? 1 : mode === 'attack' ? 1 : mode === 'run' ? 0.35 + Math.sin(this.t * 9) * 0.15 : 0.08 + Math.max(0, Math.sin(this.t * 0.9)) * 0.12);
      this.jaw += (jawT - this.jaw) * Math.min(1, dt * 10); R.jaw.rotation.x = this.jaw * 0.75;
      const mawT = mode === 'attack' ? 1 : mode === 'scream' ? 0.8 : mode === 'run' ? 0.45 : 0.05 + Math.max(0, Math.sin(this.t * 0.6 - 1)) * 0.25;
      this.maw += (mawT - this.maw) * Math.min(1, dt * 6); R.mawL.position.x = -0.02 - this.maw * 0.11; R.mawR.position.x = 0.02 + this.maw * 0.11; R.mawL.rotation.y = -this.maw * 0.4; R.mawR.rotation.y = this.maw * 0.4;
      R.rMouth.scale.y = 0.025 + Math.abs(Math.sin(this.t * 3.3)) * 0.03;
      // Haare, Katze, Schwanz
      R.hair.forEach((h, i) => { h.rotation.x = -0.25 + Math.sin(this.t * 2 + i) * 0.08 * (1 + A) - (sp * 0.06); h.rotation.z = Math.sin(this.t * 1.3 + i * 0.7) * 0.07; });
      R.cat.rotation.y = Math.sin(this.t * 0.8) * 0.5; R.catTail.rotation.z = Math.sin(this.t * 3) * 0.6;
      const blink = Math.sin(this.t * 0.37) > 0.97 ? 0.1 : 1; R['catEye-1'].scale.y = 0.016 * blink; R['catEye1'].scale.y = 0.016 * blink;
      R.tail.rotation.z = Math.sin(this.t * (sp > 2 ? 9 : 3)) * 0.5;
      R.hammer.rotation.z = Math.sin(p) * 0.3 * A;
    }
    // Fuß-/Handaufsetzer → nasse "Patsch"-Schritte
    foot(i, cs, sp) { const was = this.lastFoot[i]; this.lastFoot[i] = cs; if (sp > 0.2 && was > 0 && cs <= 0 && this.stepCb) this.stepCb(i < 2 ? 'foot' : 'hand', sp); }
  }
  K.MonsterAnimation = MonsterAnimation;
})();
