'use strict';
// WALROSS WALD – DIE FUSION: ein Wesen aus allen Spielwelten.
//  Ruslan (5 Nächte):     riesiger bleicher Leib, zerrissene orange Warnweste, Bauhelm im Buckel, Werkzeuggürtel mit Hammer + Maßband
//  Richards Welt:         Bernhards Bauchmaul, Richards besessenes Gesicht (weiße Augen, rotes Stirnband) in der Brust,
//                         Ninas Besen in den Unterarm gewachsen, Carolinas schwarzes Haar, Masik als Geisterkatze auf dem Rücken, Pushas Schwanz
//  Viktors Welt:          Viktors langer bleicher Kopf mit schwarzen Augenhöhlen + Zylinder, viel zu lange Arme, Zahnmann-Zahnreihen, Walross-Hauer
//  Daniels Welt:          Daniels Kopf mit rot glühenden Augen auf der Schulter, Muskel-Beine mit schwarzen DANIEL-Shorts, ein Muskelarm
(function () {
  const K = KG, T = K.T;

  function skinTex(key, base, opt) {
    return K.tex('fskin' + key, 256, 256, (g, w, h, r) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
      K.stain(g, w, h, 14, r, opt.blot || 'rgba(120,60,60,.18)', 40);
      if (opt.veins) { g.strokeStyle = opt.veins; for (let i = 0; i < 30; i++) { g.lineWidth = 0.6 + r() * 1.4; g.globalAlpha = 0.25 + r() * 0.3; let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 26; y += (r() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
      if (opt.stitch) { g.strokeStyle = 'rgba(30,10,10,.85)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const y = 40 + r() * (h - 80); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 40); g.stroke(); g.lineWidth = 1.5; for (let x = 4; x < w; x += 10) { g.beginPath(); g.moveTo(x, y - 6 + (x / w) * 0); g.lineTo(x + 4, y + 6); g.stroke(); } g.lineWidth = 3; } }
      if (opt.blood) K.stain(g, w, h, opt.blood, r, 'rgba(90,0,0,.45)', 26);
    });
  }

  class FusionMonster extends T.Group {
    constructor(scene, monsterReferences) {
      super();
      this.scene = scene; this.references = monsterReferences || ['Ruslan', 'Richard', 'Viktor', 'Daniel'];
      this.parts = []; this.animationState = 'idle'; this.isChasing = false;
      this.R = {}; // Rig-Knoten
      this.buildFusion();
      if (scene) scene.add(this);
    }
    buildFusion() {
      this.createMaterials();
      this.createMainBody();
      this.createHead();
      this.createLimbs();
      this.createSecondaryFeatures();
      this.createSurfaceDetails();
      this.R.root.scale.setScalar(1.08);
      this.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    }
    createMaterials() {
      const S = (map, o) => new T.MeshStandardMaterial(Object.assign({ map, roughness: 0.55, metalness: 0 }, o || {}));
      this.mat = {
        ruslan: S(skinTex('r', '#cdb6a2', { veins: 'rgba(60,80,120,1)', stitch: true, blood: 8 })),
        daniel: S(skinTex('d', '#8f766a', { veins: 'rgba(40,20,20,1)', blood: 5, blot: 'rgba(40,30,30,.3)' }), { roughness: 0.5 }),
        viktor: S(skinTex('v', '#e6e1d8', { veins: 'rgba(90,100,140,1)', stitch: true }), { roughness: 0.4 }),
        richard: S(skinTex('ri', '#d8b49a', { blood: 10 })),
        vest: new T.MeshStandardMaterial({ map: K.tex('fvest', 128, 128, (g, w, h, r) => { g.fillStyle = '#d8661a'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d8c8'; g.fillRect(0, 50, w, 10); g.fillRect(0, 90, w, 10); K.noise(g, w, h, 1500, 0.2, r); K.stain(g, w, h, 12, r, 'rgba(60,10,5,.5)', 26); for (let i = 0; i < 6; i++) { g.clearRect(r() * w, r() * h, 6 + r() * 14, 10 + r() * 30); } }), roughness: 0.8, transparent: true, alphaTest: 0.3, side: T.DoubleSide }),
        shorts: new T.MeshStandardMaterial({ color: 0x18181c, roughness: 0.7 }),
        hat: new T.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.35 }),
        helmet: new T.MeshStandardMaterial({ color: 0xd8b020, roughness: 0.35, metalness: 0.1 }),
        flesh: new T.MeshStandardMaterial({ color: 0x5a0a0c, roughness: 0.25, emissive: 0x200000 }),
        tooth: new T.MeshStandardMaterial({ color: 0xece4cc, roughness: 0.3 }),
        socket: new T.MeshBasicMaterial({ color: 0x000000 }),
        redEye: new T.MeshBasicMaterial({ color: 0xff2010 }),
        whiteEye: new T.MeshBasicMaterial({ color: 0xf0f0e8 }),
        hair: new T.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6 }),
        dhair: new T.MeshStandardMaterial({ color: 0x2e221e, roughness: 0.8 }),
        band: new T.MeshStandardMaterial({ color: 0xe02020, roughness: 0.6 }),
        broom: new T.MeshStandardMaterial({ color: 0x8a5a2a, roughness: 0.6 }),
        straw: new T.MeshStandardMaterial({ color: 0xc8a048, roughness: 0.95 }),
        cat: new T.MeshStandardMaterial({ color: 0x0a0a10, roughness: 0.4, transparent: true, opacity: 0.55, emissive: 0x101028 }),
        catEye: new T.MeshBasicMaterial({ color: 0x9aff60 }),
        fur: new T.MeshStandardMaterial({ color: 0x5d5e66, roughness: 0.9 }),
        bone: new T.MeshStandardMaterial({ color: 0xf0ead6, roughness: 0.4 }),
        metal: new T.MeshStandardMaterial({ color: 0x6a6e72, metalness: 0.8, roughness: 0.35 }),
        yellow: new T.MeshStandardMaterial({ color: 0xe8c020, roughness: 0.5 }),
        leather: new T.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.7 }),
        plate: new T.MeshStandardMaterial({ map: K.tex('dplate', 128, 32, (g, w, h) => { g.fillStyle = '#c8c8c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#101010'; g.font = 'bold 22px Arial Black, Impact'; g.textAlign = 'center'; g.fillText('DANIEL', w / 2, 24); }), metalness: 0.4, roughness: 0.4 })
      };
    }
    // Hilfen
    E(par, mat, x, y, z, sx, sy, sz, seg) { const m = new T.Mesh(seg ? new T.SphereGeometry(1, seg, Math.max(6, seg * 0.75 | 0)) : K.G.sph, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); this.parts.push(m); return m; }
    C(par, mat, x, y, z, r0, r1, len, rx, rz) { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, len, 12), mat); m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); par.add(m); this.parts.push(m); return m; }
    P(par, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; }
    limb(par, len, r0, r1, mat) { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, len, 12), mat); m.position.y = -len / 2; par.add(m); this.parts.push(m); return m; }

    createMainBody() {
      const R = this.R, m = this.mat;
      R.root = this.P(this, 0, 0, 0);
      R.body = this.P(R.root, 0, 0, 0);
      R.hips = this.P(R.body, 0, 1.0, -0.35);
      // Daniels Hüfte mit Shorts
      this.E(R.hips, m.shorts, 0, 0.02, 0, 0.38, 0.26, 0.3, 14);
      const pl = new T.Mesh(new T.PlaneGeometry(0.22, 0.055), m.plate); pl.position.set(0, 0.06, -0.3); pl.rotation.y = Math.PI; R.hips.add(pl);
      // Rumpf (Ruslans Leib) schräg nach vorn
      R.spine = this.P(R.hips, 0, 0.1, 0.05);
      R.spine.rotation.x = 0.5;
      R.belly = this.E(R.spine, m.ruslan, 0, 0.3, 0.14, 0.44, 0.52, 0.46, 22);
      this.E(R.spine, m.ruslan, 0, 0.56, 0.08, 0.47, 0.3, 0.42, 18);
      // zerrissene Warnweste: offene Hülle, vorne offen
      R.vest = new T.Mesh(new T.CylinderGeometry(0.5, 0.47, 0.62, 26, 1, true, 0.55, Math.PI * 2 - 1.1), m.vest); R.vest.position.set(0, 0.42, 0.1); R.spine.add(R.vest);
      R.chest = this.P(R.spine, 0, 0.72, 0.18);
      this.E(R.chest, m.ruslan, 0, 0.05, 0.03, 0.56, 0.36, 0.42, 20);
      for (const sx of [-1, 1]) this.E(R.chest, m.ruslan, sx * 0.34, 0.12, -0.02, 0.22, 0.2, 0.26, 12);
      // Bernhards Bauchmaul: senkrechter Spalt unten am Bauch mit Zähnen
      R.maw = this.P(R.spine, 0, 0.3, 0.58);
      R.mawL = this.P(R.maw, -0.02, 0, 0); R.mawR = this.P(R.maw, 0.02, 0, 0);
      R.maw.position.set(0, 0.3, 0.6);
      this.E(R.maw, new T.MeshStandardMaterial({ color: 0x3a0204, roughness: 0.3, emissive: 0x5a0000, emissiveIntensity: 0.8 }), 0, 0, -0.05, 0.13, 0.42, 0.06, 14);
      for (const [lip, s] of [[R.mawL, -1], [R.mawR, 1]]) { this.E(lip, m.ruslan, s * 0.06, 0, 0, 0.075, 0.45, 0.09, 12); this.E(lip, m.flesh, s * 0.02, 0, 0.03, 0.03, 0.4, 0.04, 8); for (let i = 0; i < 9; i++) { const t = new T.Mesh(new T.ConeGeometry(0.02, 0.1, 6), m.tooth); t.position.set(s * 0.012, -0.36 + i * 0.09, 0.04); t.rotation.z = s * Math.PI / 2; lip.add(t); } }
    }
    createHead() {
      const R = this.R, m = this.mat;
      // Langer Hals nach vorn
      R.neck = this.P(R.chest, 0, 0.18, 0.28);
      R.neck.rotation.x = -0.55;
      this.C(R.neck, m.viktor, 0, 0.18, 0, 0.11, 0.08, 0.42);
      R.head = this.P(R.neck, 0, 0.42, 0.02);
      // Viktors Langkopf
      this.E(R.head, m.viktor, 0, 0.2, 0, 0.155, 0.36, 0.19, 20);
      this.E(R.head, m.viktor, 0, 0.02, 0.05, 0.13, 0.12, 0.15, 14);
      for (const s of [-1, 1]) { this.E(R.head, m.socket, s * 0.065, 0.24, 0.14, 0.05, 0.085, 0.05, 12); R['vEye' + s] = this.E(R.head, new T.MeshBasicMaterial({ color: 0xffffff }), s * 0.065, 0.23, 0.185, 0.007, 0.007, 0.004, 6);
        for (let k = 0; k < 2; k++) { const tear = new T.Mesh(new T.BoxGeometry(0.012, 0.16 + k * 0.08, 0.006), m.socket); tear.position.set(s * (0.055 + k * 0.022), 0.12 - k * 0.04, 0.17 - k * 0.01); R.head.add(tear); } }
      for (const s of [-1, 1]) this.E(R.head, m.socket, s * 0.016, 0.12, 0.19, 0.011, 0.02, 0.01, 6);
      // Zylinder schief
      R.hat = this.P(R.head, 0.03, 0.44, -0.02); R.hat.rotation.z = -0.25;
      this.C(R.hat, m.hat, 0, 0.13, 0, 0.11, 0.1, 0.26); this.C(R.hat, m.hat, 0, 0.0, 0, 0.19, 0.19, 0.02);
      this.C(R.hat, m.band, 0, 0.04, 0, 0.112, 0.112, 0.035);
      // Kiefer mit Zahnmann-Zahnreihen und Walross-Hauern
      R.jaw = this.P(R.head, 0, -0.06, 0.02);
      this.E(R.jaw, m.viktor, 0, -0.03, 0.06, 0.13, 0.06, 0.13, 12);
      for (let i = 0; i < 9; i++) { const a = -1 + i * 0.25; const t = new T.Mesh(new T.ConeGeometry(0.013, 0.06, 5), m.tooth); t.position.set(Math.sin(a) * 0.1, 0.02, 0.05 + Math.cos(a) * 0.1); R.jaw.add(t); const u = new T.Mesh(new T.ConeGeometry(0.013, 0.06, 5), m.tooth); u.position.set(Math.sin(a) * 0.1, 0.0, 0.05 + Math.cos(a) * 0.1); u.rotation.x = Math.PI; R.head.add(u); }
      for (const s of [-1, 1]) { const tusk = new T.Mesh(new T.ConeGeometry(0.025, 0.42, 8), m.bone); tusk.position.set(s * 0.07, -0.2, 0.13); tusk.rotation.x = Math.PI - 0.25; tusk.rotation.z = s * 0.08; R.jaw.add(tusk); }
      // Carolinas Haar hängt vom Hinterkopf
      R.hair = [];
      for (let i = 0; i < 34; i++) { const a = (i / 33 - 0.5) * 4.6; const hp = this.P(R.head, Math.sin(a) * 0.15, 0.42, -Math.cos(a) * 0.15); const len = 0.7 + Math.random() * 0.7 - (Math.abs(a) > 1.9 ? 0.25 : 0); const s = new T.Mesh(new T.BoxGeometry(0.014 + Math.random() * 0.012, len, 0.008), m.hair); s.position.y = -len / 2; hp.add(s); hp.rotation.x = Math.cos(a) < -0.3 ? 0.18 : -0.22; hp.rotation.z = Math.sin(a) * 0.25; R.hair.push(hp); }
      // Daniels Kopf auf der rechten Schulter
      R.dHead = this.P(R.chest, 0.42, 0.28, 0.12);
      this.E(R.dHead, m.daniel, 0, 0.1, 0, 0.14, 0.16, 0.15, 16);
      this.E(R.dHead, m.dhair, 0, 0.2, -0.02, 0.15, 0.08, 0.15, 12);
      for (const s of [-1, 1]) { this.E(R.dHead, m.socket, s * 0.05, 0.12, 0.12, 0.035, 0.025, 0.02, 8); R['dEye' + s] = this.E(R.dHead, m.redEye, s * 0.05, 0.12, 0.135, 0.016, 0.016, 0.01, 8); }
      this.E(R.dHead, m.socket, 0, 0.02, 0.13, 0.05, 0.015, 0.02, 8);
      // Richards Gesicht, in die linke Brust gedrückt, um 90° verdreht
      R.rFace = this.P(R.chest, -0.3, 0.02, 0.36); R.rFace.rotation.set(0.2, -0.35, 1.45);
      this.E(R.rFace, m.richard, 0, 0, 0, 0.13, 0.15, 0.08, 14);
      this.C(R.rFace, m.band, 0, 0.08, 0, 0.135, 0.135, 0.04, 0.1, 0);
      for (const s of [-1, 1]) this.E(R.rFace, m.whiteEye, s * 0.045, 0.02, 0.065, 0.025, 0.018, 0.01, 8);
      R.rMouth = this.E(R.rFace, m.socket, 0, -0.07, 0.07, 0.04, 0.025, 0.01, 8);
    }
    createLimbs() {
      const R = this.R, m = this.mat;
      // Viktors zu lange Arme (links: mit Ninas Besen), rechts: Daniels Muskelarm
      R.arms = [];
      for (const s of [-1, 1]) {
        const sh = this.P(R.chest, s * 0.44, 0.08, 0.12); const mat = s > 0 ? m.daniel : m.viktor, thick = s > 0 ? 1.45 : 1;
        this.E(sh, mat, 0, 0, 0, 0.13 * thick, 0.13 * thick, 0.13 * thick, 12);
        this.limb(sh, 0.85, 0.085 * thick, 0.062 * thick, mat); if (s > 0) this.E(sh, mat, 0, -0.3, 0.03, 0.12, 0.22, 0.12, 12);
        const el = this.P(sh, 0, -0.85, 0); this.E(el, mat, 0, 0, 0, 0.07 * thick, 0.075 * thick, 0.07 * thick, 10); this.E(el, m.bone, 0, 0.0, -0.06, 0.03, 0.04, 0.03, 8);
        this.limb(el, 0.85, 0.062 * thick, 0.048 * thick, mat);
        const hand = this.P(el, 0, -0.85, 0); this.E(hand, mat, 0, -0.04, 0.04, 0.075 * thick, 0.045, 0.11, 10);
        const fingers = []; for (let f = 0; f < 4; f++) { const fp = this.P(hand, (f - 1.5) * 0.034 * thick, -0.05, 0.11); fp.rotation.x = 1.2; this.limb(fp, 0.14, 0.014, 0.011, mat); const f2 = this.P(fp, 0, -0.14, 0); f2.rotation.x = 0.5; this.limb(f2, 0.14, 0.011, 0.007, mat); const tip = new T.Mesh(new T.ConeGeometry(0.009, 0.06, 5), m.socket); tip.position.y = -0.17; f2.add(tip); fingers.push(fp); }
        if (s < 0) { // Ninas Besen
          const bs = this.P(el, 0.05, -0.2, -0.02); this.C(bs, m.broom, 0, 0.1, 0, 0.014, 0.014, 1.0); const head = this.P(bs, 0, 0.62, 0); this.C(head, m.straw, 0, 0.1, 0, 0.06, 0.16, 0.3); bs.rotation.z = 0.15;
        }
        R.arms.push({ sh, el, hand, fingers, s });
      }
      // Daniels Beine, digitigrad wie Pushas Hinterläufe
      R.legs = [];
      for (const s of [-1, 1]) {
        const th = this.P(R.hips, s * 0.24, -0.02, 0); this.E(th, m.shorts, 0, -0.08, 0, 0.16, 0.16, 0.16, 10); this.limb(th, 0.52, 0.17, 0.12, m.daniel); this.E(th, m.daniel, 0, -0.22, 0.05, 0.15, 0.24, 0.15, 12);
        const kn = this.P(th, 0, -0.5, 0); this.E(kn, m.daniel, 0, 0, 0, 0.1, 0.1, 0.1, 10); this.limb(kn, 0.48, 0.11, 0.07, m.daniel); this.E(kn, m.daniel, 0, -0.16, -0.05, 0.1, 0.18, 0.1, 10);
        const an = this.P(kn, 0, -0.46, 0); this.E(an, m.daniel, 0, -0.02, 0.06, 0.08, 0.05, 0.14, 10);
        for (let t = 0; t < 3; t++) { const c = new T.Mesh(new T.ConeGeometry(0.018, 0.08, 5), m.tooth); c.position.set((t - 1) * 0.04, -0.03, 0.2); c.rotation.x = Math.PI / 2; an.add(c); }
        R.legs.push({ th, kn, an, s });
      }
    }
    createSecondaryFeatures() {
      const R = this.R, m = this.mat;
      // Zahnmann: Zahnreihe den Rücken entlang
      for (let i = 0; i < 9; i++) { const t = new T.Mesh(new T.ConeGeometry(0.035 - i * 0.002, 0.16, 6), m.tooth); t.position.set(0, 0.05 + i * 0.09, -0.36 - Math.sin(i / 8 * Math.PI) * 0.12); t.rotation.x = -0.9; R.spine.add(t); }
      // Ruslans Bauhelm im Buckel
      const helm = new T.Mesh(new T.SphereGeometry(0.16, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.helmet); helm.position.set(0.12, 0.72, -0.28); helm.rotation.x = -1.3; R.spine.add(helm);
      // Werkzeuggürtel: Hammer + Maßband
      const belt = new T.Mesh(new T.TorusGeometry(0.4, 0.035, 6, 24), m.leather); belt.position.set(0, 0.08, 0.02); belt.rotation.x = Math.PI / 2; R.hips.add(belt);
      const hm = this.P(R.hips, -0.36, 0.02, 0.12); this.C(hm, m.broom, 0, -0.12, 0, 0.014, 0.014, 0.26); const hh = new T.Mesh(new T.BoxGeometry(0.045, 0.045, 0.14), m.metal); hh.position.y = -0.26; hm.add(hh); R.hammer = hm;
      const tape = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 0.04), m.yellow); tape.position.set(0.38, 0.0, 0.1); R.hips.add(tape);
      // Masik: Geisterkatze klammert sich hinten an
      R.cat = this.P(R.spine, 0, 0.12, -0.5); R.cat.rotation.x = -0.4;
      this.E(R.cat, m.cat, 0, 0, 0, 0.12, 0.1, 0.2, 12); const ch = this.E(R.cat, m.cat, 0, 0.09, 0.17, 0.08, 0.075, 0.08, 12); void ch;
      for (const s of [-1, 1]) { const ear = new T.Mesh(new T.ConeGeometry(0.03, 0.07, 4), m.cat); ear.position.set(s * 0.045, 0.17, 0.16); R.cat.add(ear); R['catEye' + s] = this.E(R.cat, m.catEye, s * 0.03, 0.1, 0.245, 0.013, 0.016, 0.01, 8); }
      R.catTail = this.P(R.cat, 0, 0.02, -0.18); this.C(R.catTail, m.cat, 0, 0.12, 0, 0.018, 0.012, 0.26, -0.6, 0);
      // Pushas Schwanz
      R.tail = this.P(R.hips, 0, 0.06, -0.3); const tl = new T.Mesh(new T.CylinderGeometry(0.035, 0.02, 0.38, 8), m.fur); tl.position.y = 0.17; R.tail.add(tl); R.tail.rotation.x = -0.9;
    }
    createSurfaceDetails() {
      const R = this.R, m = this.mat;
      // Nähte zwischen den Körpern
      const seam = new T.MeshStandardMaterial({ color: 0x2a0808, roughness: 0.5 });
      for (const [par, y, r] of [[R.spine, 0.62, 0.42], [R.spine, 0.06, 0.38], [R.neck, 0.02, 0.1]]) { const s = new T.Mesh(new T.TorusGeometry(r, 0.012, 5, 28), seam); s.position.y = y; s.rotation.x = Math.PI / 2; par.add(s); }
      for (let i = 0; i < 10; i++) { const st = new T.Mesh(new T.BoxGeometry(0.006, 0.05, 0.006), seam); const a = i / 10 * Math.PI * 2; st.position.set(Math.cos(a) * 0.42, 0.62, Math.sin(a) * 0.42 + 0.1); st.rotation.z = 0.5; R.spine.add(st); }
      // Blutige Nässe (PetaPeta-artige nasse Handflächen)
      for (const a of R.arms) this.E(a.hand, new T.MeshStandardMaterial({ color: 0x3a0606, roughness: 0.1, transparent: true, opacity: 0.6 }), 0, -0.07, 0.03, 0.065, 0.012, 0.1, 8);
      void m;
    }
  }
  K.FusionMonster = FusionMonster;
})();
