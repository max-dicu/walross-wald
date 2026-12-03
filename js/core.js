'use strict';
// WALROSS WALD – Kern: Renderer, Szene, Kamera, Hilfsfunktionen, prozedurale Texturen, Materialien, Eingabe.
window.KG = window.KG || {};
(function () {
  const T = THREE, K = KG;
  K.T = T;
  K.isTouch = matchMedia('(pointer:coarse)').matches;
  K.DEBUG = /debug/.test(location.search);
  K.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.rand = (a, b) => a + Math.random() * (b - a);
  K.pick = (a) => a[Math.floor(Math.random() * a.length)];
  K.smooth = (t) => t * t * (3 - 2 * t);
  K.srng = (seed) => { let a = seed | 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  K.$ = (id) => document.getElementById(id);
  K.V = (x, y, z) => new T.Vector3(x, y, z);

  // ---------- Renderer / Szene / Kamera ----------
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.physicallyCorrectLights = true;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  document.getElementById('view').appendChild(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color(0x020203);
  scene.fog = new T.FogExp2(0x040405, 0.075);
  const camera = new T.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 140);
  scene.add(camera);
  K.renderer = renderer; K.scene = scene; K.camera = camera;
  K.onResize = [];
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); for (const f of K.onResize) f(); });

  // ---------- Texturen ----------
  const TC = {};
  K.tex = (key, w, h, draw, opt = {}) => {
    if (TC[key]) return TC[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h, K.srng(key.length * 977 + w));
    const t = new T.CanvasTexture(c);
    t.wrapS = opt.clampS ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.wrapT = opt.clampT ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    if (!opt.linear) t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    TC[key] = t; return t;
  };
  K.noise = (g, w, h, n, a, r, col) => { for (let i = 0; i < n; i++) { g.globalAlpha = r() * a; g.fillStyle = col || (r() < 0.5 ? '#000' : '#fff'); g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } g.globalAlpha = 1; };
  K.stain = (g, w, h, n, r, col, maxR) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rr = 6 + r() * (maxR || 40); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } };
  const grain = (g, x, y, w, h, r, base, dark, n) => { g.fillStyle = base; g.fillRect(x, y, w, h); for (let i = 0; i < (n || 40); i++) { g.strokeStyle = dark; g.globalAlpha = 0.15 + r() * 0.25; g.lineWidth = 0.6 + r() * 1.4; const yy = y + r() * h; g.beginPath(); g.moveTo(x, yy); for (let k = 1; k <= 6; k++) g.lineTo(x + w * k / 6, yy + Math.sin(k * 1.3 + r() * 3) * (1 + r() * 2)); g.stroke(); } g.globalAlpha = 1; };
  K.grain = grain;

  // Wand: Sockel, Holzpaneele, Plaster, Nageshi-Balken (1 m breit × 2,5 m hoch, v = y / 2.5)
  const wallTex = (key, plaster, wood, aged) => K.tex(key, 256, 640, (g, w, h, r) => {
    const Y = (m) => h - m / 2.5 * h; // Meter -> Pixel (unten = 0 m)
    g.fillStyle = plaster; g.fillRect(0, 0, w, h);
    K.noise(g, w, h, 2600, 0.1, r);
    K.stain(g, w, h, aged ? 26 : 8, r, aged ? 'rgba(70,52,30,.22)' : 'rgba(90,70,40,.08)', 70);
    for (let i = 0; i < (aged ? 14 : 4); i++) { const x = r() * w; g.strokeStyle = 'rgba(60,44,28,' + (0.08 + r() * 0.15) + ')'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, Y(2.1)); g.lineTo(x + (r() - 0.5) * 12, Y(2.1) + 40 + r() * 160); g.stroke(); }
    // Holzpaneele unten
    for (let i = 0; i < 4; i++) grain(g, i * 64, Y(0.92), 64, Y(0.12) - Y(0.92), r, wood, 'rgba(0,0,0,.6)', 18);
    g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i <= 4; i++) g.fillRect(i * 64 - 1, Y(0.92), 2, Y(0.12) - Y(0.92));
    g.fillStyle = '#1c120c'; g.fillRect(0, Y(0.12), w, h - Y(0.12)); g.fillRect(0, Y(0.97), w, Y(0.92) - Y(0.97));
    g.fillStyle = 'rgba(255,220,170,.08)'; g.fillRect(0, Y(0.97), w, 2);
    // Nageshi
    grain(g, 0, Y(2.16), w, Y(2.05) - Y(2.16), r, '#2a1a10', 'rgba(0,0,0,.7)', 10);
    g.fillStyle = 'rgba(255,210,160,.07)'; g.fillRect(0, Y(2.16), w, 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, Y(2.05), w, 3);
  }, { clampT: true });
  const wallMat = (tex, rough) => new T.MeshStandardMaterial({ map: tex, roughness: rough || 0.86, metalness: 0 });

  // Shoji: Holzrahmen + Kumiko-Gitter + Papier (Emissive = Licht dahinter)
  const shojiDraw = (glow) => (g, w, h, r) => {
    const Y = (m) => h - m / 2.5 * h;
    g.fillStyle = glow ? '#000' : '#d8cfb8'; g.fillRect(0, 0, w, h);
    if (!glow) { K.noise(g, w, h, 1500, 0.07, r); K.stain(g, w, h, 10, r, 'rgba(120,90,50,.12)', 50); for (let i = 0; i < 3; i++) { const x = r() * w, y = Y(0.4 + r() * 1.6); g.fillStyle = 'rgba(40,30,20,.5)'; g.beginPath(); g.ellipse(x, y, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7); g.fill(); } }
    else { const gr = g.createLinearGradient(0, Y(2.1), 0, Y(0.3)); gr.addColorStop(0, '#6a4a28'); gr.addColorStop(1, '#ffcf8a'); g.fillStyle = gr; g.fillRect(0, Y(2.1), w, Y(0.3) - Y(2.1)); }
    const wood = glow ? '#000' : '#3a2616';
    g.fillStyle = wood;
    g.fillRect(0, Y(0.3), w, h - Y(0.3)); // Koshi-ita
    g.fillRect(0, 0, w, Y(2.1)); // Ranma-Bereich dunkel
    if (!glow) { grain(g, 0, Y(0.3), w, h - Y(0.3), r, '#3a2616', 'rgba(0,0,0,.6)', 10); grain(g, 0, 0, w, Y(2.12), r, '#2e1e12', 'rgba(0,0,0,.6)', 10); for (let x = 8; x < w; x += 22) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, 6, 10, Y(2.14) - 12); g.fillStyle = 'rgba(200,170,120,.12)'; g.fillRect(x + 2, 8, 6, Y(2.14) - 16); } }
    g.fillStyle = wood;
    g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h);
    for (let i = 1; i < 4; i++) g.fillRect(i * w / 4 - 2, Y(2.1), 4, Y(0.3) - Y(2.1));
    for (let m = 0.3; m <= 2.1; m += 0.3) g.fillRect(0, Y(m) - 2, w, 4);
  };
  K.texShoji = () => K.tex('shoji', 256, 640, shojiDraw(false), { clampT: true });
  K.texShojiE = () => K.tex('shojiE', 256, 640, shojiDraw(true), { clampT: true });

  // Fusuma: bemalte Schiebewand – Tusche-Berge, Kraniche (eigene Motive)
  K.texFusuma = (v) => K.tex('fusuma' + v, 512, 640, (g, w, h, r) => {
    const Y = (m) => h - m / 2.5 * h;
    const bg = ['#c9b78f', '#b8a98a', '#a8957a'][v % 3];
    g.fillStyle = bg; g.fillRect(0, 0, w, h); K.noise(g, w, h, 3000, 0.08, r);
    const gold = g.createLinearGradient(0, Y(2.1), 0, Y(1.2)); gold.addColorStop(0, 'rgba(210,170,80,.55)'); gold.addColorStop(1, 'rgba(210,170,80,0)'); g.fillStyle = gold; g.fillRect(0, Y(2.1), w, Y(1.2) - Y(2.1));
    // Berge
    for (let l = 0; l < 3; l++) { g.fillStyle = `rgba(30,30,34,${0.25 + l * 0.18})`; g.beginPath(); g.moveTo(0, Y(0.6 + l * 0.15)); for (let x = 0; x <= w; x += 16) g.lineTo(x, Y(0.7 + l * 0.12) - Math.abs(Math.sin(x * 0.011 + l * 2 + v)) * (110 - l * 25) - r() * 6); g.lineTo(w, Y(0.3)); g.lineTo(0, Y(0.3)); g.fill(); }
    // Mond / Kraniche
    if (v % 2 === 0) { g.fillStyle = 'rgba(240,230,200,.8)'; g.beginPath(); g.arc(w * 0.72, Y(1.75), 34, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(20,20,20,.8)'; g.lineWidth = 2.2; for (let i = 0; i < 3 + v; i++) { const x = 60 + r() * (w - 120), y = Y(1.4 + r() * 0.6); g.beginPath(); g.moveTo(x - 16, y + 4); g.quadraticCurveTo(x - 6, y - 8, x, y); g.quadraticCurveTo(x + 6, y - 8, x + 16, y + 4); g.stroke(); }
    // Kiefernzweig
    g.strokeStyle = 'rgba(30,22,14,.9)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, Y(1.3)); g.bezierCurveTo(w * 0.2, Y(1.5), w * 0.3, Y(1.1), w * 0.45, Y(1.35)); g.stroke();
    for (let i = 0; i < 26; i++) { const x = r() * w * 0.45, y = Y(1.2 + r() * 0.4); g.fillStyle = 'rgba(30,60,40,.55)'; g.beginPath(); g.arc(x, y, 7 + r() * 9, 0, 7); g.fill(); }
    // Rahmen + Griffmulde
    g.fillStyle = '#1a0f0a'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(w / 2 - 3, 0, 6, h);
    g.fillStyle = '#2a1a10'; g.fillRect(0, 0, w, Y(2.1)); for (const cx of [w * 0.4, w * 0.6]) { g.fillStyle = '#6a5030'; g.beginPath(); g.arc(cx, Y(0.95), 10, 0, 7); g.fill(); g.fillStyle = '#1a120a'; g.beginPath(); g.arc(cx, Y(0.95), 6, 0, 7); g.fill(); }
    K.stain(g, w, h, 6, r, 'rgba(70,40,20,.25)', 60);
  }, { clampT: true });

  // Böden
  K.texTatami = () => K.tex('tatami', 512, 512, (g, w, h, r) => {
    // 2 Matten (0,9 × 1,8 m) pro Kachel 1,8 × 1,8 m
    for (let m = 0; m < 2; m++) {
      const x0 = m * w / 2; g.fillStyle = m ? '#8f8a52' : '#99935a'; g.fillRect(x0, 0, w / 2, h);
      for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${r() < 0.5 ? '60,55,25' : '190,180,120'},${0.15 + r() * 0.2})`; g.fillRect(x0 + 10, y, w / 2 - 20, 1.5); }
      g.fillStyle = '#1e2420'; g.fillRect(x0, 0, 10, h); g.fillRect(x0 + w / 2 - 10, 0, 10, h);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x0 + 2, 0, 2, h);
    }
    K.stain(g, w, h, 6, r, 'rgba(60,45,20,.25)', 60); K.noise(g, w, h, 1200, 0.12, r);
  });
  K.texWoodFloor = () => K.tex('woodfloor', 512, 512, (g, w, h, r) => {
    const n = 6; for (let i = 0; i < n; i++) { const tone = 34 + Math.floor(r() * 16); grain(g, 0, i * h / n, w, h / n, r, `rgb(${tone + 22},${tone + 8},${tone - 6})`, 'rgba(0,0,0,.55)', 26); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, i * h / n, w, 2); const cut = r() * w; g.fillRect(cut, i * h / n, 2, h / n); }
    g.fillStyle = 'rgba(255,230,200,.04)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h, 30 + r() * 80, 1);
    K.stain(g, w, h, 8, r, 'rgba(0,0,0,.25)', 70);
  });
  K.texCeil = () => K.tex('ceil', 256, 256, (g, w, h, r) => { for (let i = 0; i < 4; i++) grain(g, i * 64, 0, 64, h, r, i % 2 ? '#3d2a1b' : '#43301f', 'rgba(0,0,0,.5)', 16); g.fillStyle = '#1a100a'; for (let i = 0; i < 4; i++) g.fillRect(i * 64 - 3, 0, 6, h); K.stain(g, w, h, 6, r, 'rgba(0,0,0,.35)', 50); });
  K.texStone = (k, base, dark, cell) => K.tex('stone' + k, 512, 512, (g, w, h, r) => {
    g.fillStyle = dark; g.fillRect(0, 0, w, h); const c = cell || 64;
    for (let y = 0; y < h; y += c / 2) for (let x = -c; x < w + c; x += c) { const ox = (y / (c / 2)) % 2 ? c / 2 : 0, v = r() * 24 - 12; g.fillStyle = base; g.globalAlpha = 1; g.fillRect(x + ox + 2, y + 2, c - 4, c / 2 - 4); g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 120})`; g.fillRect(x + ox + 2, y + 2, c - 4, c / 2 - 4); }
    K.noise(g, w, h, 5000, 0.18, r); K.stain(g, w, h, 16, r, 'rgba(10,20,10,.3)', 60);
  });
  K.texTile = () => K.tex('tile', 256, 256, (g, w, h, r) => { g.fillStyle = '#5a5a56'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 170 + Math.floor(r() * 24); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } K.stain(g, w, h, 12, r, 'rgba(60,50,30,.3)', 40); K.noise(g, w, h, 900, 0.12, r); });
  K.texGravel = () => K.tex('gravel', 256, 256, (g, w, h, r) => { g.fillStyle = '#6a6a66'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 70 + Math.floor(r() * 90); g.fillStyle = `rgb(${v},${v},${v - 6})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.2, 0, 7); g.fill(); } g.strokeStyle = 'rgba(30,30,30,.35)'; g.lineWidth = 2; for (let y = 8; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05) * 3); g.stroke(); } });
  K.texConcrete = () => K.tex('concrete', 256, 256, (g, w, h, r) => { g.fillStyle = '#4a4a48'; g.fillRect(0, 0, w, h); K.noise(g, w, h, 6000, 0.2, r); K.stain(g, w, h, 18, r, 'rgba(20,30,20,.35)', 60); K.stain(g, w, h, 6, r, 'rgba(90,60,30,.25)', 40); });

  K.mats = {};
  const MT = (k, f) => K.mats[k] || (K.mats[k] = f());
  K.M = {
    wall: () => MT('wall', () => wallMat(wallTex('wallA', '#cbbf9f', '#4a3220', false))),
    wallOld: () => MT('wallOld', () => wallMat(wallTex('wallB', '#b5a685', '#3e2a1a', true))),
    wallKitchen: () => MT('wallK', () => wallMat(K.tex('wallK', 256, 640, (g, w, h, r) => { const Y = (m) => h - m / 2.5 * h; g.fillStyle = '#b8b2a0'; g.fillRect(0, 0, w, h); K.noise(g, w, h, 2000, 0.1, r); for (let y = Y(1.4); y < h; y += 24) for (let x = 0; x < w; x += 24) { const v = 200 + Math.floor(r() * 20); g.fillStyle = `rgb(${v},${v - 2},${v - 10})`; g.fillRect(x + 1, y + 1, 22, 22); } K.stain(g, w, h, 18, r, 'rgba(70,50,20,.25)', 50); }, { clampT: true }), 0.6)),
    wallStone: () => MT('wallS', () => new T.MeshStandardMaterial({ map: K.texStone('w', '#4a4640', '#2a2824', 80), roughness: 0.92 })),
    wallConcrete: () => MT('wallC', () => new T.MeshStandardMaterial({ map: K.texConcrete(), roughness: 0.95 })),
    wallBath: () => MT('wallBath', () => new T.MeshStandardMaterial({ map: K.tex('hinoki', 256, 256, (g, w, h, r) => { for (let i = 0; i < 8; i++) grain(g, i * 32, 0, 32, h, r, i % 2 ? '#8a6a44' : '#94744c', 'rgba(60,30,10,.4)', 12); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 1, h); K.stain(g, w, h, 10, r, 'rgba(20,30,20,.35)', 50); }), roughness: 0.6 })),
    wallOut: () => MT('wallOut', () => new T.MeshStandardMaterial({ map: K.tex('yakisugi', 256, 256, (g, w, h, r) => { for (let i = 0; i < 8; i++) grain(g, i * 32, 0, 32, h, r, i % 2 ? '#1e1a18' : '#242020', 'rgba(255,255,255,.08)', 14); g.fillStyle = '#000'; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 2, h); }), roughness: 0.9 })),
    shoji: () => MT('shoji', () => new T.MeshStandardMaterial({ map: K.texShoji(), roughness: 0.9, emissiveMap: K.texShojiE(), emissive: new T.Color(0xffb870), emissiveIntensity: 0 })),
    shojiLit: () => MT('shojiLit', () => new T.MeshStandardMaterial({ map: K.texShoji(), roughness: 0.9, emissiveMap: K.texShojiE(), emissive: new T.Color(0xffb870), emissiveIntensity: 0.55 })),
    fusuma: (v) => MT('fusuma' + v, () => new T.MeshStandardMaterial({ map: K.texFusuma(v), roughness: 0.85 })),
    tatami: () => MT('tatami', () => new T.MeshStandardMaterial({ map: K.texTatami(), roughness: 0.92 })),
    woodFloor: () => MT('woodFloor', () => new T.MeshStandardMaterial({ map: K.texWoodFloor(), roughness: 0.38, metalness: 0.05 })),
    ceil: () => MT('ceil', () => new T.MeshStandardMaterial({ map: K.texCeil(), roughness: 0.85 })),
    stoneFloor: () => MT('stoneF', () => new T.MeshStandardMaterial({ map: K.texStone('f', '#5a5852', '#2e2c28', 96), roughness: 0.7 })),
    wetStone: () => MT('wetStone', () => new T.MeshStandardMaterial({ map: K.texStone('wf', '#3e3e3a', '#1e1e1c', 64), roughness: 0.25, metalness: 0.1 })),
    tile: () => MT('tile', () => new T.MeshStandardMaterial({ map: K.texTile(), roughness: 0.35 })),
    gravel: () => MT('gravel', () => new T.MeshStandardMaterial({ map: K.texGravel(), roughness: 0.95 })),
    concrete: () => MT('concrete', () => new T.MeshStandardMaterial({ map: K.texConcrete(), roughness: 0.9 })),
    darkWood: () => MT('darkWood', () => new T.MeshStandardMaterial({ map: K.tex('dwood', 128, 256, (g, w, h, r) => grain(g, 0, 0, w, h, r, '#2c1c12', 'rgba(0,0,0,.6)', 30)), roughness: 0.55 })),
    midWood: () => MT('midWood', () => new T.MeshStandardMaterial({ map: K.tex('mwood', 128, 256, (g, w, h, r) => grain(g, 0, 0, w, h, r, '#6a4a2e', 'rgba(30,15,5,.5)', 30)), roughness: 0.6 })),
    lightWood: () => MT('lightWood', () => new T.MeshStandardMaterial({ map: K.tex('lwood', 128, 256, (g, w, h, r) => grain(g, 0, 0, w, h, r, '#a8875e', 'rgba(60,35,15,.35)', 30)), roughness: 0.6 })),
    lacquer: () => MT('lacquer', () => new T.MeshStandardMaterial({ color: 0x5a0c0c, roughness: 0.25, metalness: 0.1 })),
    black: () => MT('black', () => new T.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.4 })),
    metal: () => MT('metal', () => new T.MeshStandardMaterial({ color: 0x55585c, roughness: 0.45, metalness: 0.8 })),
    rust: () => MT('rust', () => new T.MeshStandardMaterial({ map: K.tex('rust', 128, 128, (g, w, h, r) => { g.fillStyle = '#4a3a30'; g.fillRect(0, 0, w, h); K.stain(g, w, h, 30, r, 'rgba(120,50,20,.5)', 30); K.noise(g, w, h, 2000, 0.3, r); }), roughness: 0.8, metalness: 0.5 })),
    brass: () => MT('brass', () => new T.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.35, metalness: 0.9 })),
    paper: () => MT('paper', () => new T.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 })),
    cloth: (c) => MT('cloth' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.95 })),
    lanternRed: () => MT('lanR', () => new T.MeshStandardMaterial({ color: 0x8a1810, emissive: 0xff3a18, emissiveIntensity: 1.2, roughness: 0.8 })),
    lanternWhite: () => MT('lanW', () => new T.MeshStandardMaterial({ color: 0xd8ccb0, emissive: 0xffc070, emissiveIntensity: 1.4, roughness: 0.8 })),
    lanternOff: () => MT('lanO', () => new T.MeshStandardMaterial({ color: 0x5a5040, roughness: 0.85 })),
    stone: () => MT('stoneP', () => new T.MeshStandardMaterial({ map: K.texStone('p', '#6a6862', '#4a4842', 40), roughness: 0.9 })),
    water: () => MT('water', () => new T.MeshStandardMaterial({ color: 0x0a1214, roughness: 0.05, metalness: 0.6 }))
  };

  // ---------- kleine Geometrie-Helfer ----------
  K.G = { box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(1, 16, 12), cyl: new T.CylinderGeometry(1, 1, 1, 16), cone: new T.ConeGeometry(1, 1, 16), plane: new T.PlaneGeometry(1, 1) };
  K.mesh = (par, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) => {
    const o = new T.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0);
    o.scale.set(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz);
    o.rotation.set(rx || 0, ry || 0, rz || 0); if (par) par.add(o); return o;
  };
  K.grp = (par, x, y, z, ry) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); g.rotation.y = ry || 0; if (par) par.add(g); return g; };

  // ---------- Eingabe ----------
  const keys = {}; K.keys = keys; K.pressed = {};
  addEventListener('keydown', (e) => { if (!keys[e.code]) K.pressed[e.code] = true; keys[e.code] = true; if (['Space', 'Tab'].includes(e.code) && K.inGame && K.inGame()) e.preventDefault(); });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  K.consume = (c) => { const p = K.pressed[c]; K.pressed[c] = false; return !!p; };
  K.mouse = { dx: 0, dy: 0, locked: false, down: false };
  addEventListener('mousemove', (e) => { if (K.mouse.locked) { K.mouse.dx += e.movementX || 0; K.mouse.dy += e.movementY || 0; } });
  addEventListener('mousedown', (e) => { if (e.button === 0 && K.mouse.locked) K.pressed.Mouse0 = true; });
  document.addEventListener('pointerlockchange', () => { K.mouse.locked = document.pointerLockElement === renderer.domElement; if (!K.mouse.locked && K.onUnlock) K.onUnlock(); });
  K.lock = () => { if (K.isTouch) return; try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* egal */ } };
  K.unlock = () => { try { document.exitPointerLock(); } catch (e) { /* egal */ } };
})();
