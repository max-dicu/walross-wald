'use strict';
// WALROSS WALD – FlashlightSystem: Taschenlampe mit Akku, Flackern bei schwachem Akku, Handmodell, Schwanken beim Gehen.
(function () {
  const K = KG, T = K.T;
  const F = { has: false, on: false, battery: 1, drain: 0.008, flickT: 0 };
  K.Flash = F;
  F.init = () => {
    // Handmodell (unten rechts)
    const g = new T.Group(); g.position.set(0.24, -0.25, -0.42); K.camera.add(g); F.model = g;
    const body = K.mesh(g, K.G.cyl, new T.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.4, metalness: 0.5 }), 0, 0, 0, 0.028, 0.22, 0.028, Math.PI / 2, 0, 0); void body;
    K.mesh(g, K.G.cyl, new T.MeshStandardMaterial({ color: 0x5a5e62, metalness: 0.8, roughness: 0.3 }), 0, 0, -0.12, 0.038, 0.05, 0.038, Math.PI / 2, 0, 0);
    F.lens = K.mesh(g, K.G.cyl, new T.MeshBasicMaterial({ color: 0x333333 }), 0, 0, -0.146, 0.032, 0.004, 0.032, Math.PI / 2, 0, 0);
    K.mesh(g, K.G.box, new T.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.7 }), 0.01, -0.03, 0.06, 0.07, 0.06, 0.12);
    g.visible = false;
  };
  F.toggle = () => { if (!F.has) return; if (F.battery <= 0.001) { if (K.UI) K.UI.toast('🔋 Akku leer – finde Batterien'); return; } F.on = !F.on; if (K.Snd) K.Snd.flash(); };
  F.update = (dt, t, P) => {
    const L = K.Light.flash, fill = K.Light.flashFill; F.model.visible = F.has && !(P && P.hidden);
    if (F.on && F.has) { F.battery = Math.max(0, F.battery - dt * F.drain); if (F.battery <= 0) { F.on = false; if (K.UI) K.UI.toast('🔋 Der Akku ist leer.'); } }
    let k = F.on && F.has && !(P && P.hidden) ? 1 : 0;
    if (k && F.battery < 0.15) { F.flickT -= dt; if (F.flickT < 0) { F.flickT = K.rand(0.05, 0.6); F.fl = Math.random() < 0.35 ? 0.1 : 1; } k *= F.fl || 1; }
    if (k && F.ext) k *= F.ext; // externe Störung (Monster nah)
    const lv = 0.55 + F.battery * 0.45;
    L.intensity = k * 38 * lv; fill.intensity = k * 0.35;
    F.lens.material.color.setHex(k > 0.5 ? 0xfff4dc : 0x333333);
    if (P) { const sw = Math.sin(P.bobT * 2.6) * 0.012 * Math.min(1, P.moving / 4), sx = Math.sin(P.bobT * 1.3) * 0.016 * Math.min(1, P.moving / 4); F.model.position.set(0.24 + sx, -0.25 + sw - (P.isSprinting ? 0.04 : 0), -0.42); F.model.rotation.set(P.isSprinting ? 0.25 : 0.05, 0.08, 0); L.target.position.set(0.05 + sx * 4, -0.1 + sw * 4, -4); }
  };
})();
