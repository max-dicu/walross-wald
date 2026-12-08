'use strict';
// WALROSS WALD – MainMenu + UI: Titel (Spielen, Fortsetzen, Einstellungen, Steuerung, Credits), Schwierigkeit, Pause, Inventar/Dokumente,
// Dokument-Ansicht, Zahlenschloss, HUD (Ziele, Ausdauer, Akku, Hinweis), Meldungen, Ebenenkarte, Tod, Sieg, Touch-Steuerung.
(function () {
  const K = KG, $ = (id) => document.getElementById(id);
  const UI = {}; K.UI = UI;
  let G = null;
  const SCREENS = ['title', 'diffSel', 'settings', 'controls', 'credits', 'pause', 'inv', 'docView', 'keypad', 'dead', 'win', 'confirmNew'];
  UI.show = (id) => { for (const s of SCREENS) { const e = $(s); if (e) e.classList.toggle('hidden', s !== id); } UI.cur = id; };
  UI.hideAll = () => UI.show(null);
  const DIFFS = [
    ['leicht', 'Leicht', 'Das Monster ist langsamer und hört schlechter. 3 Ofuda, viele Batterien. Es sucht nie in Schränken.'],
    ['normal', 'Normal', 'So ist es gedacht. 4 Ofuda. Manchmal schaut es in Schränke.'],
    ['schwer', 'Schwer', 'Schneller, hört mehr, sieht weiter. 5 Ofuda, wenige Batterien.'],
    ['albtraum', 'Albtraum', 'Fast so schnell wie dein Sprint. Öffnet oft Schränke. 6 Ofuda, kaum Batterien.']
  ];

  UI.init = (game) => {
    G = game;
    // Titel
    $('bPlay').onclick = () => { K.Snd.init(); K.Snd.ui(1); if (K.Save.has()) UI.show('confirmNew'); else UI.show('diffSel'); };
    $('bNewYes').onclick = () => { K.Snd.ui(1); UI.show('diffSel'); };
    $('bNewNo').onclick = () => { K.Snd.ui(0); UI.show('title'); };
    $('bCont').onclick = () => { K.Snd.init(); K.Snd.ui(1); UI.hideAll(); G.continueGame(); K.lock(); };
    $('bSet').onclick = () => { K.Snd.init(); K.Snd.ui(1); UI.back = 'title'; UI.show('settings'); };
    $('bCtl').onclick = () => { K.Snd.ui(1); UI.back = 'title'; UI.show('controls'); };
    $('bCred').onclick = () => { K.Snd.ui(1); UI.show('credits'); };
    document.querySelectorAll('.back').forEach((b) => (b.onclick = () => { K.Snd.ui(0); UI.show(UI.back || 'title'); UI.back = null; }));
    $('bCredBack').onclick = () => { K.Snd.ui(0); UI.show('title'); };
    // Schwierigkeit
    $('diffList').innerHTML = DIFFS.map(([k, n, d]) => `<button class="dcard" data-k="${k}"><b>${n}</b><small>${d}</small></button>`).join('');
    $('diffList').querySelectorAll('.dcard').forEach((b) => (b.onclick = () => { K.Snd.ui(1); UI.hideAll(); G.newGame(b.dataset.k); K.lock(); }));
    $('bDiffBack').onclick = () => { K.Snd.ui(0); UI.show('title'); };
    // Pause
    $('bResume').onclick = () => UI.resume();
    $('bPSet').onclick = () => { K.Snd.ui(1); UI.back = 'pause'; UI.show('settings'); };
    $('bPCtl').onclick = () => { K.Snd.ui(1); UI.back = 'pause'; UI.show('controls'); };
    $('bPMenu').onclick = () => { K.Snd.ui(0); G.toMenu(); };
    // Tod / Sieg
    $('bRetry').onclick = () => { K.Snd.ui(1); UI.hideAll(); G.respawn(); K.lock(); };
    $('bDeadMenu').onclick = () => { K.Snd.ui(0); G.toMenu(); };
    $('bWinMenu').onclick = () => { K.Snd.ui(0); G.toMenu(); };
    // Dokument / Inventar
    $('docClose').onclick = () => UI.closeModal();
    $('invClose').onclick = () => UI.closeModal();
    UI.buildSettings();
    UI.title();
    addEventListener('keydown', (e) => {
      if (UI.cur === 'docView' || UI.cur === 'inv') { if (['Escape', 'KeyE', 'Tab', 'KeyI', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); UI.closeModal(); } return; }
      if (UI.cur === 'keypad') { e.preventDefault(); if (/^Digit\d$|^Numpad\d$/.test(e.code)) UI.kpPress(e.code.slice(-1)); else if (e.code === 'Backspace') UI.kpPress('C'); else if (e.code === 'Enter' || e.code === 'NumpadEnter') UI.kpPress('OK'); else if (e.code === 'Escape') UI.closeModal(); return; }
      if (e.code === 'Escape' && G.state === 'play' && !G.paused && !K.mouse.locked) UI.pause();
      else if (e.code === 'Escape' && UI.cur === 'pause' && !K.mouse.locked) UI.resume();
    });
    K.onUnlock = () => { if (G.state === 'play' && !G.paused) UI.pause(); };
    $('view').addEventListener('click', () => { if (G.state === 'play' && !G.paused && !K.mouse.locked) K.lock(); });
    if (K.isTouch) UI.touch();
  };
  UI.title = () => { $('bCont').classList.toggle('hidden', !K.Save.has()); const s = K.Save.read(); $('contInfo').textContent = s ? 'Ebene ' + (s.level + 1) + ' · ' + (K.DIFF[s.diff] || {}).n + ' · ' + UI.fmt(s.time || 0) : ''; UI.show('title'); $('hud').classList.add('hidden'); };
  UI.fmt = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

  // ---------- Einstellungen ----------
  UI.buildSettings = () => {
    const S = K.settings, el = $('setList');
    const row = (id, label, min, max, step, val, fmt) => `<label class="srow"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><em id="${id}V">${fmt(val)}</em></label>`;
    const pct = (v) => Math.round(v * 100) + ' %';
    el.innerHTML = row('sVol', 'Lautstärke', 0, 1, 0.05, S.vol, pct) + row('sMus', 'Musik', 0, 1, 0.05, S.music, pct) + row('sSens', 'Mausempfindlichkeit', 0.3, 2.5, 0.05, S.sens, (v) => (+v).toFixed(2)) + row('sFov', 'Sichtfeld', 60, 95, 1, S.fov, (v) => v + '°') +
      `<label class="srow"><span>Grafik</span><select id="sQ"><option value="low">Niedrig (schnell)</option><option value="medium">Mittel</option><option value="high">Hoch (Bloom + Schatten)</option></select><em></em></label>` +
      `<label class="srow"><span>Filmkorn</span><input type="checkbox" id="sGrain" ${S.grain ? 'checked' : ''}><em></em></label>`;
    $('sQ').value = S.quality;
    const upd = () => { S.vol = +$('sVol').value; S.music = +$('sMus').value; S.sens = +$('sSens').value; S.fov = +$('sFov').value; S.grain = $('sGrain').checked; const q = $('sQ').value;
      $('sVolV').textContent = pct(S.vol); $('sMusV').textContent = pct(S.music); $('sSensV').textContent = S.sens.toFixed(2); $('sFovV').textContent = S.fov + '°';
      K.Snd.setVol(S.vol); K.Snd.setMusic(S.music); if (G && G.player) G.player.sens = S.sens; if (K.Light.U) K.Light.U.grain.value = S.grain ? 1 : 0.15;
      if (q !== S.quality) { S.quality = q; K.Light.setQuality(q); }
      try { localStorage.setItem('walrosswald-settings', JSON.stringify(S)); } catch (e) { /* egal */ } };
    el.querySelectorAll('input,select').forEach((i) => (i.oninput = i.onchange = upd));
  };

  // ---------- Pause / Modale Fenster ----------
  UI.pause = () => { if (G.state !== 'play') return; G.paused = 'pause'; UI.show('pause'); K.Snd.ui(0); };
  UI.resume = () => { G.paused = null; UI.hideAll(); K.pressed = {}; K.lock(); K.Snd.ui(1); };
  UI.modal = (id) => { G.paused = id; UI.show(id); K.unlock(); };
  UI.closeModal = () => { if (UI.kpCb) UI.kpCb = null; G.paused = null; UI.hideAll(); K.pressed = {}; K.lock(); K.Snd.ui(0); };
  UI.readDoc = (doc) => { if (!doc) return; $('docTitle').textContent = doc.title; $('docText').textContent = doc.text; const im = $('docImg'); im.innerHTML = ''; if (doc.img) { const c = document.createElement('canvas'); c.width = doc.img.width; c.height = doc.img.height; c.getContext('2d').drawImage(doc.img, 0, 0); im.appendChild(c); } K.Snd.paper(); UI.modal('docView'); };
  UI.toggleInv = () => { if (G.paused === 'inv') { UI.closeModal(); return; } if (G.paused) return; K.Inv.render(); K.Snd.paper(); UI.modal('inv'); };
  UI.keypad = (cb) => { UI.kpCb = cb; UI.kpVal = ''; $('kpDisp').textContent = '_ _ _'; if (!$('kpKeys').children.length) { $('kpKeys').innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => `<button data-k="${k}">${k}</button>`).join(''); $('kpKeys').querySelectorAll('button').forEach((b) => (b.onclick = () => UI.kpPress(b.dataset.k))); $('kpClose').onclick = () => UI.closeModal(); } UI.modal('keypad'); };
  UI.kpPress = (k) => {
    if (!UI.kpCb) return; K.Snd.click();
    if (k === 'C') UI.kpVal = ''; else if (k === 'OK') { if (UI.kpVal.length === 3) { const ok = UI.kpCb(UI.kpVal); if (ok) { $('kpDisp').textContent = '✔'; setTimeout(() => UI.closeModal(), 600); return; } $('kpDisp').textContent = '✖'; $('keypad').classList.add('shake'); setTimeout(() => $('keypad').classList.remove('shake'), 400); UI.kpVal = ''; setTimeout(() => { if (UI.cur === 'keypad') $('kpDisp').textContent = '_ _ _'; }, 700); return; } }
    else if (UI.kpVal.length < 3) UI.kpVal += k;
    $('kpDisp').textContent = (UI.kpVal + '___').slice(0, 3).split('').join(' ');
  };

  // ---------- HUD ----------
  UI.toast = (msg, sec) => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => d.classList.add('out'), (sec || 3.4) * 1000); setTimeout(() => d.remove(), (sec || 3.4) * 1000 + 700); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); };
  UI.card = (title, sub) => { const c = $('card'); c.innerHTML = `<small>${sub || ''}</small><b>${title}</b>`; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); };
  UI.fade = (on) => $('fade').classList.toggle('on', !!on);
  let objT = 0, lastObj = '';
  UI.hud = (dt) => {
    $('hud').classList.remove('hidden');
    const P = G.player, F = K.Flash;
    $('stam').style.width = (P.stamina * 100) + '%'; $('stamBar').classList.toggle('ex', P.exhausted); $('stamBar').style.opacity = P.stamina > 0.99 ? 0.25 : 1;
    $('battBar').classList.toggle('hidden', !F.has); $('batt').style.width = (F.battery * 100) + '%'; $('battBar').classList.toggle('low', F.battery < 0.2);
    const pr = G.inter.current && !G.player.hidden ? G.inter.prompt(G) : G.player.hidden ? 'Verlassen' : '';
    $('prompt').innerHTML = pr ? `<kbd>${K.isTouch ? '✋' : 'E'}</kbd> ${pr}` : ''; $('cross').classList.toggle('act', !!pr);
    $('hideVig').classList.toggle('on', !!P.hidden);
    $('crouchI').classList.toggle('on', P.isCrouching);
    objT -= dt; if (objT <= 0) { objT = 0.3; const o = K.Levels.objectives(G.level, G); const h = o.map((q) => `<div class="${q.s ? 'sub' : 'main'}${q.d ? ' done' : ''}">${q.d ? '✓ ' : q.s ? '· ' : '◆ '}${q.t}</div>`).join(''); if (h !== lastObj) { lastObj = h; $('obj').innerHTML = h; $('obj').classList.remove('pulse'); void $('obj').offsetWidth; $('obj').classList.add('pulse'); } }
  };
  UI.dead = () => { $('deadInfo').textContent = (K.Gore && K.Gore.cause ? K.Gore.cause + ' ' : '') + 'Tode: ' + G.deaths + ' · Zurück zum letzten Checkpoint.'; UI.show('dead'); $('hud').classList.add('hidden'); };
  UI.win = (st) => { $('winInfo').innerHTML = `Schwierigkeit: <b>${st.diff}</b><br>Zeit: <b>${UI.fmt(st.time)}</b><br>Tode: <b>${st.deaths}</b>`; UI.show('win'); $('hud').classList.add('hidden'); };

  // ---------- Touch ----------
  UI.touch = () => {
    const T = K.touch = { mx: 0, mz: 0, lx: 0, ly: 0, sprint: false };
    const root = $('touch'); root.classList.remove('hidden');
    const stick = $('tStick'), knob = $('tKnob'); let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0;
    root.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { if (t.target.closest('.tb')) continue; if (t.clientX < innerWidth * 0.42 && sid === null) { sid = t.identifier; sx = t.clientX; sy = t.clientY; stick.style.left = sx - 60 + 'px'; stick.style.top = sy - 60 + 'px'; stick.classList.add('on'); } else if (lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } } e.preventDefault(); }, { passive: false });
    root.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { if (t.identifier === sid) { let dx = (t.clientX - sx) / 50, dy = (t.clientY - sy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } T.mx = dx; T.mz = dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; T.sprint = l > 1.3 && dy < -0.6; } else if (t.identifier === lid) { T.lx += (t.clientX - lx) * 2.2; T.ly += (t.clientY - ly) * 2.2; lx = t.clientX; ly = t.clientY; } } e.preventDefault(); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; T.mx = T.mz = 0; T.sprint = false; knob.style.transform = ''; stick.classList.remove('on'); } if (t.identifier === lid) lid = null; } };
    root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
    const btn = (id, code) => $(id).addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); K.pressed[code] = true; }, { passive: false });
    btn('tUse', 'KeyE'); btn('tCrouch', 'KeyC'); btn('tFlash', 'KeyF'); btn('tInv', 'Tab');
    $('tPause').addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); UI.pause(); }, { passive: false });
  };
})();
