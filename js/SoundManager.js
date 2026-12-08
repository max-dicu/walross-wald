'use strict';
// WALROSS WALD – SoundManager: alles prozedural mit Web Audio. 3D-Panner (HRTF), Hall, Ambiente, dynamische Verfolgungsmusik.
(function () {
  const K = KG;
  const S = { ok: false, vol: 0.85, music: 0.8, chase: 0, ambT: 0 };
  K.Snd = S;
  let AC = null, master, sfx, mus, rev, noiseB, brownB;
  S.init = () => {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = AC.createGain(); master.gain.value = S.vol; master.connect(AC.destination);
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(master);
    sfx = AC.createGain(); sfx.connect(comp); mus = AC.createGain(); mus.gain.value = S.music; mus.connect(comp);
    // Hall: synthetische Impulsantwort (Holzflur)
    rev = AC.createConvolver(); const len = AC.sampleRate * 2.4, ir = AC.createBuffer(2, len, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 400 ? i / 400 : 1); } rev.buffer = ir; const rg = AC.createGain(); rg.gain.value = 0.32; rev.connect(rg); rg.connect(comp);
    noiseB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); { const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    brownB = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); { const d = brownB.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }
    S.ok = true; S.AC = AC; S.startAmbience(); S.startMusic();
  };
  S.setVol = (v) => { S.vol = v; if (master) master.gain.value = v; };
  S.setMusic = (v) => { S.music = v; if (mus) mus.gain.value = v; };
  const now = () => AC.currentTime;
  // Ausgang: 3D oder direkt
  function out(pos, revAmt) {
    const g = AC.createGain();
    if (pos) { const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.6; p.rolloffFactor = 1.25; p.maxDistance = 50; p.positionX.value = pos.x; p.positionY.value = pos.y || 1; p.positionZ.value = pos.z; g.connect(p); p.connect(sfx); if (revAmt !== 0) { const s = AC.createGain(); s.gain.value = revAmt || 0.5; p.connect(s); s.connect(rev); } }
    else { g.connect(sfx); if (revAmt) { const s = AC.createGain(); s.gain.value = revAmt; g.connect(s); s.connect(rev); } }
    return g;
  }
  function noise(dst, t0, dur, f, q, type, vol, buf, rate) { const s = AC.createBufferSource(); s.buffer = buf || noiseB; s.loop = true; s.playbackRate.value = rate || 1; const fl = AC.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1; const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(fl); fl.connect(g); g.connect(dst); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05); return { s, fl, g }; }
  function tone(dst, t0, dur, f, type, vol, f2, att) { const o = AC.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + (att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(dst); o.start(t0); o.stop(t0 + dur + 0.05); return { o, g }; }
  function shaper(amount) { const ws = AC.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * amount); } ws.curve = c; return ws; }

  S.listener = (cam) => { if (!AC) return; const L = AC.listener, p = cam.position; const f = new KG.T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), u = new KG.T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } };

  // ---------- Spieler ----------
  S.step = (surface, vol, pos) => { if (!S.ok) return; const t = now(), d = out(null, 0.15); vol = vol || 0.5;
    if (surface === 'tatami') { noise(d, t, 0.08, 380, 0.8, 'lowpass', 0.25 * vol); }
    else if (surface === 'woodFloor') { tone(d, t, 0.09, 95, 'sine', 0.3 * vol, 60); noise(d, t, 0.05, 900, 1.5, 'bandpass', 0.12 * vol); if (Math.random() < 0.22) { const c = tone(d, t + 0.03, 0.35 + Math.random() * 0.3, 210 + Math.random() * 90, 'triangle', 0.035 * vol, 160 + Math.random() * 60, 0.08); void c; } }
    else if (surface === 'gravel') { for (let i = 0; i < 5; i++) noise(d, t + i * 0.012, 0.04, 3000 + Math.random() * 2000, 2, 'bandpass', 0.12 * vol); }
    else if (surface === 'wetStone') { noise(d, t, 0.05, 1600, 2, 'bandpass', 0.18 * vol); noise(d, t + 0.02, 0.09, 700, 3, 'bandpass', 0.09 * vol); }
    else { noise(d, t, 0.045, 2200, 1.2, 'bandpass', 0.16 * vol); tone(d, t, 0.06, 120, 'sine', 0.15 * vol, 70); }
    void pos; };
  S.breathe = (k) => { if (!S.ok) return; const t = now(), d = out(null, 0); noise(d, t, 0.6, 800, 0.7, 'bandpass', 0.05 + k * 0.1); };
  S.heart = (k) => { if (!S.ok) return; const t = now(), d = out(null, 0); tone(d, t, 0.14, 58, 'sine', 0.35 * k, 40); tone(d, t + 0.22, 0.12, 52, 'sine', 0.25 * k, 38); };
  S.pick = () => { if (!S.ok) return; const t = now(), d = out(null, 0.4); tone(d, t, 1.2, 880, 'sine', 0.12); tone(d, t + 0.08, 1.4, 1320, 'sine', 0.08); tone(d, t, 0.8, 1760, 'sine', 0.03); };
  S.paper = () => { if (!S.ok) return; const t = now(), d = out(null, 0.2); for (let i = 0; i < 6; i++) noise(d, t + i * 0.05 + Math.random() * 0.03, 0.06, 4000 + Math.random() * 3000, 1, 'highpass', 0.06); };
  S.ui = (hi) => { if (!S.ok) return; const t = now(), d = out(null, 0); tone(d, t, 0.12, hi ? 660 : 440, 'triangle', 0.06); };
  S.click = () => { if (!S.ok) return; const t = now(), d = out(null, 0.2); noise(d, t, 0.03, 3000, 3, 'bandpass', 0.25); tone(d, t, 0.05, 900, 'square', 0.03, 400); };
  S.fail = () => { if (!S.ok) return; const t = now(), d = out(null, 0.3); tone(d, t, 0.4, 140, 'sawtooth', 0.08, 90); };
  S.good = () => { if (!S.ok) return; const t = now(), d = out(null, 0.5); [523, 659, 784, 1046].forEach((f, i) => tone(d, t + i * 0.09, 1.0, f, 'sine', 0.08)); };
  S.flash = () => { if (!S.ok) return; const t = now(), d = out(null, 0); noise(d, t, 0.025, 2500, 4, 'bandpass', 0.2); };
  S.closet = (open) => { if (!S.ok) return; const t = now(), d = out(null, 0.3); noise(d, t, open ? 0.35 : 0.25, 1800, 0.8, 'bandpass', 0.1); };

  // ---------- Türen ----------
  S.door = (dr, open) => { if (!S.ok) return; const t = now(), d = out({ x: dr.cx, y: 1.2, z: dr.cz }, 0.6);
    if (dr.type === 'shoji' || dr.type === 'fusuma' || dr.type === 'glass') { const n = noise(d, t, 0.45, 1400, 0.7, 'bandpass', 0.22); n.fl.frequency.linearRampToValueAtTime(open ? 2200 : 900, t + 0.4); tone(d, t + 0.42, 0.06, 180, 'sine', 0.25, 90); }
    else if (dr.type === 'metal' || dr.type === 'gate') { [220, 347, 513, 790].forEach((f, i) => tone(d, t, 0.9 - i * 0.15, f, 'sine', 0.08)); noise(d, t, 0.15, 900, 2, 'bandpass', 0.2); tone(d, t + 0.05, 1.1, 120 + Math.random() * 40, 'sawtooth', 0.03, 90, 0.2); }
    else { tone(d, t, 0.8 + Math.random() * 0.4, 180 + Math.random() * 80, 'triangle', 0.06, 130 + Math.random() * 40, 0.15); noise(d, t, 0.1, 600, 1, 'lowpass', 0.15); } };
  S.slam = (dr) => { if (!S.ok) return; const t = now(), d = out({ x: dr.cx, y: 1.2, z: dr.cz }, 0.9); tone(d, t, 0.3, 80, 'sine', 0.8, 40); noise(d, t, 0.2, 500, 0.8, 'lowpass', 0.6); noise(d, t, 0.06, 2500, 2, 'bandpass', 0.3); };
  S.unlock = (dr) => { if (!S.ok) return; const t = now(), d = out(dr ? { x: dr.cx, y: 1.1, z: dr.cz } : null, 0.3); noise(d, t, 0.04, 2800, 4, 'bandpass', 0.3); noise(d, t + 0.12, 0.05, 1800, 4, 'bandpass', 0.3); tone(d, t + 0.12, 0.08, 600, 'square', 0.03, 300); };
  S.locked = (dr) => { if (!S.ok) return; const t = now(), d = out(dr ? { x: dr.cx, y: 1.1, z: dr.cz } : null, 0.3); for (let i = 0; i < 3; i++) noise(d, t + i * 0.09, 0.05, 1200, 3, 'bandpass', 0.25); };

  // ---------- Monster ----------
  S.mstep = (pos, kind, sp) => { if (!S.ok) return; const t = now(), d = out(pos, 0.7), v = 0.6 + Math.min(1, sp / 5) * 0.5;
    if (kind === 'hand') { const n = noise(d, t, 0.11, 1100 + Math.random() * 400, 2.5, 'bandpass', 0.55 * v); n.fl.frequency.exponentialRampToValueAtTime(600, t + 0.1); noise(d, t + 0.01, 0.05, 3200, 3, 'bandpass', 0.18 * v); tone(d, t, 0.12, 90, 'sine', 0.35 * v, 50); }
    else { tone(d, t, 0.22, 62, 'sine', 0.7 * v, 34); noise(d, t, 0.14, 420, 1, 'lowpass', 0.45 * v); noise(d, t + 0.03, 0.12, 900, 2, 'bandpass', 0.2 * v); } };
  S.mbreath = (pos, k) => { if (!S.ok) return; const t = now(), d = out(pos, 0.6); const n = noise(d, t, 1.6, 500, 0.6, 'bandpass', 0.22 * (k || 1), brownB, 1.5); n.g.gain.setValueAtTime(0.0001, t); n.g.gain.linearRampToValueAtTime(0.22 * (k || 1), t + 0.7); n.g.gain.linearRampToValueAtTime(0.0001, t + 1.6); tone(d, t, 1.5, 48, 'sawtooth', 0.03, 44, 0.6); };
  // Mehrstimmige Stimme: Ruslan (tief), Daniel (Knurren), Carolina (Flüstern), Viktor (hohes Quietschen)
  S.voice = (pos, kind, k) => { if (!S.ok) return; const t = now(), d = out(pos, 0.8), dur = kind === 'scream' ? 1.8 : kind === 'growl' ? 1.4 : 2.2; k = k || 1;
    const ws = shaper(kind === 'scream' ? 6 : 3); const vg = AC.createGain(); vg.gain.value = 0.9 * k; ws.connect(vg); vg.connect(d);
    const layers = kind === 'scream' ? [[48, 0.5], [92, 0.4], [370, 0.25], [740, 0.14]] : kind === 'growl' ? [[42, 0.6], [86, 0.45], [131, 0.18]] : [[55, 0.4], [110, 0.15]];
    for (const [f, a] of layers) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * (1 + Math.random() * 0.04), t); o.frequency.linearRampToValueAtTime(f * (kind === 'scream' ? 1.35 : 0.82), t + dur); const lfo = AC.createOscillator(); lfo.frequency.value = 5 + Math.random() * 9; const lg = AC.createGain(); lg.gain.value = f * 0.06; lfo.connect(lg); lg.connect(o.frequency); const fm = AC.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = f < 100 ? 380 + Math.random() * 120 : 1100; fm.Q.value = 2.5; const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.12); g.gain.setValueAtTime(a, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(fm); fm.connect(g); g.connect(ws); o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1); }
    const wh = noise(d, t, dur, kind === 'scream' ? 2600 : 1600, 3, 'bandpass', kind === 'scream' ? 0.35 : 0.12); wh.fl.frequency.linearRampToValueAtTime(kind === 'scream' ? 3800 : 900, t + dur); };
  S.whisper = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.5); for (let i = 0; i < 7; i++) { const n = noise(d, t + i * 0.18 + Math.random() * 0.08, 0.16 + Math.random() * 0.1, 2400 + Math.random() * 1500, 6, 'bandpass', 0.07); void n; } };
  S.giggle = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.7); for (let i = 0; i < 6; i++) { const f = 520 + Math.random() * 80 - i * 15; tone(d, t + i * 0.13, 0.11, f, 'triangle', 0.05, f * 0.85, 0.02); noise(d, t + i * 0.13, 0.08, f * 3, 5, 'bandpass', 0.03); } };
  S.chime = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.9); for (let i = 0; i < 3; i++) { const b = t + i * (0.2 + Math.random() * 0.3); [2100, 3420, 5230].forEach((f, k) => tone(d, b, 2.2 - k * 0.4, f * (1 + Math.random() * 0.01), 'sine', 0.03 - k * 0.007)); } };
  S.bell = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 1); [118, 237, 333, 472].forEach((f, i) => tone(d, t, 6 - i, f, 'sine', 0.12 / (i + 1))); };
  S.drip = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.9); tone(d, t, 0.12, 1400 + Math.random() * 500, 'sine', 0.08, 700); };
  S.creak = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.8); const o = tone(d, t, 1.2 + Math.random(), 160 + Math.random() * 120, 'sawtooth', 0.025, 110 + Math.random() * 50, 0.3); void o; };
  S.knock = (pos, n) => { if (!S.ok) return; const t = now(), d = out(pos, 0.8); for (let i = 0; i < (n || 3); i++) { tone(d, t + i * 0.32, 0.15, 110, 'sine', 0.5, 70); noise(d, t + i * 0.32, 0.05, 800, 1, 'lowpass', 0.3); } };
  S.phone = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.6); for (let r = 0; r < 3; r++) for (let i = 0; i < 20; i++) tone(d, t + r * 2.4 + i * 0.05, 0.04, i % 2 ? 860 : 1020, 'square', 0.025); };
  S.musicBox = (pos) => { if (!S.ok) return; const t = now(), d = out(pos, 0.8); const mel = [659, 587, 523, 587, 659, 659, 659, 0, 587, 587, 587, 0, 659, 784, 784]; mel.forEach((f, i) => { if (f) tone(d, t + i * 0.32 * (1 + i * 0.03), 0.9, f, 'sine', 0.06); }); };
  S.sting = () => { if (!S.ok) return; const t = now(), d = out(null, 0.8); tone(d, t, 1.6, 55, 'sawtooth', 0.25, 40); [311, 330, 466, 494].forEach((f) => tone(d, t, 1.4, f, 'sawtooth', 0.04, f * 1.06, 0.03)); noise(d, t, 0.8, 3000, 1, 'highpass', 0.12); };
  S.crunch = (k) => { if (!S.ok) return; k = k || 1; const t = now(), d = out(null, 0.25); tone(d, t, 0.22, 75, 'sine', 0.9 * k, 32); noise(d, t, 0.2, 650, 0.7, 'lowpass', 0.8 * k); noise(d, t, 0.32, 420, 0.6, 'lowpass', 0.55 * k, brownB, 1.6); for (let i = 0; i < 6; i++) noise(d, t + 0.02 + i * 0.028 + Math.random() * 0.015, 0.025, 2600 + Math.random() * 2400, 4, 'bandpass', 0.45 * k); };
  S.ring = () => { if (!S.ok) return; const t = now(), d = out(null, 0); tone(d, t, 3.2, 3900, 'sine', 0.05, 3750); };
  S.jumpscare = () => { if (!S.ok) return; const t = now(), d = out(null, 0.5); S.voice(null, 'scream', 1.4); noise(d, t, 1.2, 1500, 0.5, 'bandpass', 0.6); tone(d, t, 1.5, 40, 'square', 0.4, 30); };
  S.thunder = () => { if (!S.ok) return; const t = now(), d = out(null, 1); noise(d, t, 3, 200, 0.5, 'lowpass', 0.5, brownB, 0.6); };

  // ---------- Ambiente ----------
  S.startAmbience = () => {
    const t = now(), g = AC.createGain(); g.gain.value = 0.0; g.connect(sfx); S.ambG = g;
    const w = AC.createBufferSource(); w.buffer = brownB; w.loop = true; const wf = AC.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 380; w.connect(wf); wf.connect(g); w.start(t);
    const lfo = AC.createOscillator(); lfo.frequency.value = 0.07; const lg = AC.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(wf.frequency); lfo.start(t);
    for (const f of [55, 55.6, 82.4]) { const o = AC.createOscillator(); o.frequency.value = f; const og = AC.createGain(); og.gain.value = 0.05; o.connect(og); og.connect(g); o.start(t); }
  };
  S.ambient = (on, kind) => { if (!S.ok) return; S.ambKind = kind; S.ambG.gain.setTargetAtTime(on ? 0.5 : 0, now(), 1.5); };
  S.ambTick = (dt, cam) => { if (!S.ok || !S.ambKind) return; S.ambT -= dt; if (S.ambT > 0) return; S.ambT = K.rand(4, 11);
    const a = Math.random() * 6.28, r = K.rand(5, 14), p = { x: cam.x + Math.cos(a) * r, y: K.rand(0.5, 2.5), z: cam.z + Math.sin(a) * r };
    const k = S.ambKind, x = Math.random();
    if (k === 'cellar') { if (x < 0.5) S.drip(p); else if (x < 0.75) S.creak(p); else S.knock(p, 2); }
    else if (k === 'garden') { if (x < 0.4) S.chime(p); else if (x < 0.6) S.creak(p); else S.drip(p); }
    else { if (x < 0.45) S.creak(p); else if (x < 0.65) S.chime(p); else if (x < 0.75) S.bell({ x: cam.x + 40, y: 5, z: cam.z }); else S.drip(p); } };

  // ---------- Verfolgungsmusik (Taiko + dissonante Streicher), Intensität 0..1 ----------
  S.startMusic = () => {
    const g = AC.createGain(); g.gain.value = 0; g.connect(mus); S.musG = g;
    const pad = AC.createGain(); pad.gain.value = 0; pad.connect(g); S.pad = pad;
    for (const f of [110, 116.5, 155.6, 164.8]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; const og = AC.createGain(); og.gain.value = 0.03; const tr = AC.createOscillator(); tr.frequency.value = 7 + Math.random() * 3; const tg = AC.createGain(); tg.gain.value = 0.02; tr.connect(tg); tg.connect(og.gain); o.connect(fl); fl.connect(og); og.connect(pad); o.start(); tr.start(); }
    S.nextBeat = now() + 0.1; S.beat = 0;
  };
  S.musicTick = () => {
    if (!S.ok) return; const t = now(), I = S.chase;
    S.musG.gain.setTargetAtTime(I > 0.02 ? 0.8 : 0, t, 0.6); S.pad.gain.setTargetAtTime(I * 0.9, t, 0.5);
    if (I < 0.05) { S.nextBeat = t + 0.1; return; }
    const spb = 60 / (120 + I * 50) / 2;
    while (S.nextBeat < t + 0.15) { const b = S.beat++, tt = S.nextBeat; const pat = [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1];
      if (pat[b % 16]) { tone(S.musG, tt, 0.35, b % 4 === 0 ? 72 : 96, 'sine', 0.55 * I, 42); noise(S.musG, tt, 0.08, 1200, 0.8, 'bandpass', 0.15 * I); }
      if (b % 8 === 6 && I > 0.5) noise(S.musG, tt, 0.05, 6000, 1, 'highpass', 0.1 * I);
      if (b % 32 === 0) { const n = noise(S.musG, tt, 1.6, 900, 8, 'bandpass', 0.05 * I); n.fl.frequency.linearRampToValueAtTime(1500, tt + 1.5); }
      S.nextBeat += spb; } };
})();
