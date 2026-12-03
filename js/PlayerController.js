'use strict';
// WALROSS WALD – PlayerController: Ego-Steuerung mit Gehen/Sprinten/Ducken, Ausdauer, Kopfwippen, Schritte je Boden, Geräusche fürs Monster, Verstecken.
(function () {
  const K = KG, T = K.T;
  class PlayerController {
    constructor(camera, scene) {
      this.camera = camera; this.scene = scene;
      this.speed = 4.0; this.sprintSpeed = 6.5; this.crouchSpeed = 2.0;
      this.isSprinting = false; this.isCrouching = false;
      this.velocity = new T.Vector3(); this.direction = new T.Vector3();
      this.x = 0; this.z = 0; this.y = 0; this.vy = 0; this.yaw = 0; this.pitch = 0; this.r = 0.3;
      this.stamina = 1; this.exhausted = false; this.bobT = 0; this.stepD = 0; this.eye = 1.62; this.hidden = null; this.fovK = 0; this.lean = 0; this.moving = 0; this.sens = 1; this.restT = 0;
    }
    place(x, z, yaw) { this.x = x; this.z = z; this.y = K.Col.groundAt ? K.Col.groundAt(x, z) : 0; this.yaw = yaw || 0; this.pitch = 0; this.velocity.set(0, 0, 0); this.hidden = null; this.stamina = 1; }
    update(dt, input) {
      if (this.hidden) { this.updateHidden(dt, input); return; }
      this.processRotation(input);
      this.processMovement(dt, input);
      this.processGravity(dt);
      this.updateCollision();
      this.updateCamera(dt);
    }
    processRotation(input) {
      const s = 0.0022 * this.sens; this.yaw -= input.lookX * s; this.pitch -= input.lookY * s; this.pitch = K.clamp(this.pitch, -1.45, 1.45);
    }
    processMovement(dt, input) {
      if (input.crouchToggle) this.isCrouching = !this.isCrouching;
      const wantSprint = input.sprint && !this.isCrouching && !this.exhausted && (input.mx || input.mz);
      this.isSprinting = !!wantSprint && input.mz < 0;
      const sp = this.isCrouching ? this.crouchSpeed : this.isSprinting ? this.sprintSpeed : this.speed;
      // Richtung in Weltkoordinaten
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      let mx = input.mx, mz = input.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
      this.direction.set(rx * mx - fx * mz, 0, rz * mx - fz * mz);
      const target = this.direction.clone().multiplyScalar(sp);
      const acc = ml > 0.05 ? 12 : 10; this.velocity.x += (target.x - this.velocity.x) * Math.min(1, dt * acc); this.velocity.z += (target.z - this.velocity.z) * Math.min(1, dt * acc);
      this.x += this.velocity.x * dt; this.z += this.velocity.z * dt;
      const v = Math.hypot(this.velocity.x, this.velocity.z); this.moving = v;
      // Ausdauer
      if (this.isSprinting && v > 1) { this.stamina -= dt / 6.5; this.restT = 0; if (this.stamina <= 0) { this.stamina = 0; this.exhausted = true; if (K.Snd) K.Snd.breathe(1); } }
      else { this.restT += dt; if (this.restT > 0.8) this.stamina = Math.min(1, this.stamina + dt / (this.exhausted ? 7 : 5)); if (this.exhausted && this.stamina > 0.35) this.exhausted = false; }
      // Schritte + Geräusche
      this.stepD += v * dt; const stride = this.isSprinting ? 1.05 : this.isCrouching ? 0.6 : 0.78;
      if (this.stepD > stride) { this.stepD = 0; const room = K.Col.roomAt(this.x, this.z); const surf = room ? room.floor : 'woodFloor';
        if (K.Snd) K.Snd.step(surf, this.isSprinting ? 1 : this.isCrouching ? 0.25 : 0.55);
        if (K.AI) K.AI.hear(this.x, this.z, this.isSprinting ? 12 * (surf === 'woodFloor' || surf === 'gravel' ? 1.15 : 1) : this.isCrouching ? 1.2 : surf === 'woodFloor' ? 5.5 : 4.5, 'step'); }
      this.bobT += v * dt * (this.isSprinting ? 1.45 : 1.75);
    }
    processGravity(dt) {
      // ebene Stockwerke; Schwerkraft hält den Spieler am Boden (Treppen sind Übergänge)
      const g = K.Col.groundAt(this.x, this.z); this.y += (g - this.y) * Math.min(1, dt * 16); this.vy = 0;
    }
    updateCollision() { const p = { x: this.x, z: this.z }; K.Col.collide(p, this.r); this.x = p.x; this.z = p.z; }
    updateCamera(dt) {
      const want = this.isCrouching ? 1.0 : 1.62; this.eye += (want - this.eye) * Math.min(1, dt * 9);
      const bobA = Math.min(1, this.moving / 4) * (this.isSprinting ? 0.06 : 0.035);
      const by = Math.abs(Math.sin(this.bobT * 2.6)) * bobA, bx = Math.sin(this.bobT * 1.3) * bobA * 0.6;
      const c = this.camera; c.position.set(this.x + Math.cos(this.yaw) * bx, this.y + this.eye + by - bobA * 0.5, this.z - Math.sin(this.yaw) * bx);
      c.rotation.set(this.pitch, this.yaw, Math.sin(this.bobT * 1.3) * bobA * 0.15 + this.lean, 'YXZ');
      this.fovK += ((this.isSprinting && this.moving > 3 ? 1 : 0) - this.fovK) * Math.min(1, dt * 4);
      const fov = (K.settings ? K.settings.fov : 72) + this.fovK * 7; if (Math.abs(c.fov - fov) > 0.05) { c.fov = fov; c.updateProjectionMatrix(); }
    }
    // Im Oshiire/Spind: Kamera im Versteck, Blick durch den Spalt, nur leicht drehen
    hide(h) { this.hidden = h; this.isCrouching = false; this.hyaw = 0; this.hpitch = 0; }
    unhide() { const h = this.hidden; if (!h) return; this.hidden = null; this.x = h.ox; this.z = h.oz; this.yaw = h.yaw + Math.PI; this.pitch = 0; this.velocity.set(0, 0, 0); this.updateCollision(); }
    updateHidden(dt, input) {
      const h = this.hidden; const s = 0.0018 * this.sens; this.hyaw = K.clamp(this.hyaw - input.lookX * s, -0.55, 0.55); this.hpitch = K.clamp(this.hpitch - input.lookY * s, -0.4, 0.3);
      const c = this.camera; c.position.set(h.x, (h.kind === 'spind' ? 1.55 : 1.35) + (h.y || 0), h.z); c.rotation.set(this.hpitch, h.yaw + Math.PI + this.hyaw, 0, 'YXZ');
      this.stamina = Math.min(1, this.stamina + dt / 4); this.moving = 0; this.x = h.x; this.z = h.z;
    }
  }
  K.PlayerController = PlayerController;
})();
