'use strict';
// WALROSS WALD – InteractionSystem: Raycast aus der Bildmitte, Wände verdecken, Filter nach Art, objektspezifische Aktionen + Hinweistexte.
(function () {
  const K = KG, T = K.T;
  class InteractionSystem {
    constructor(camera, scene) {
      this.camera = camera; this.scene = scene;
      this.raycaster = new T.Raycaster(); this.maxDistance = 2.6; this.targets = []; this.occluders = []; this.current = null; this.timer = 0;
    }
    setLevel(L) {
      this.targets = []; this.occluders = L.meshes.slice();
      L.group.traverse((o) => { if (o.isMesh && (o.userData.inter || o.userData.door)) this.targets.push(o); });
      this.all = this.targets.concat(this.occluders);
    }
    add(o) { o.traverse((m) => { if (m.isMesh && (m.userData.inter || m.userData.door)) { this.targets.push(m); this.all.push(m); } }); }
    update() {
      this.raycaster.setFromCamera(new T.Vector2(0, 0), this.camera);
      this.raycaster.far = this.maxDistance;
      const hits = this.raycaster.intersectObjects(this.all, false);
      this.current = null;
      for (const h of hits) {
        const u = h.object.userData;
        if (!u.inter && !u.door) break; // Wand zuerst getroffen → verdeckt
        if (!h.object.visible) continue;
        const it = u.door ? { kind: 'door', door: u.door } : u.inter;
        if (it.kind === 'pick' && it.p.taken) continue;
        if (it.enabled && !it.enabled()) continue;
        this.current = it; this.dist = h.distance; break;
      }
      return hits;
    }
    // Hinweistext für das aktuelle Objekt
    prompt(game) {
      const it = this.current; if (!it) return '';
      if (it.kind === 'door') { const d = it.door; if (d.locked) return d.lock === 'seal' ? '🔒 Versiegelt – Ofuda nötig' : d.lock === 'power' ? '🔒 Elektroschloss – kein Strom' : d.lock === 'code' ? '🔢 Zahlenschloss' : d.lock === 'puzzle' ? '' : '🔒 Verschlossen' + (d.lockName ? ' (' + d.lockName + ')' : ''); return d.target > 0.5 ? 'Schließen' : 'Öffnen'; }
      if (it.kind === 'hide') return game.player.hidden ? 'Verlassen' : (it.h.kind === 'spind' ? 'Im Spind verstecken' : 'Im Wandschrank verstecken');
      if (it.kind === 'pick') return it.p.label || ('Aufheben: ' + (K.Inv.NAMES[it.p.item] || it.p.item));
      if (it.label) return typeof it.label === 'function' ? it.label() : it.label;
      return 'Benutzen';
    }
    use(game) {
      const it = this.current; if (!it) return false;
      if (it.kind === 'door') { game.useDoor(it.door); return true; }
      if (it.kind === 'hide') { game.toggleHide(it.h); return true; }
      if (it.kind === 'pick') { game.pickup(it.p); return true; }
      if (it.use) { it.use(); return true; }
      return false;
    }
  }
  K.InteractionSystem = InteractionSystem;
})();
