'use strict';
// WALROSS WALD – LightingSystem: Licht-Pool (echte PointLights wandern zu den nächsten leuchtenden Ankern), Flackern, Stromausfall,
// Mond für Innenhöfe, Nachbearbeitung (Bloom + Grading: Körnung, Vignette, chromatische Aberration, Rot/Verzerrung bei Monsternähe).
(function () {
  const K = KG, T = K.T;
  const LS = { pool: [], anchors: [], power: true, flick: 0, quality: 'high', blackout: 0 };
  K.Light = LS;
  const KIND = { chochin: { c: 0xff9a50, i: 7, d: 7.5 }, pendant: { c: 0xffc488, i: 13, d: 10 }, andon: { c: 0xffb066, i: 5, d: 6 }, bulb: { c: 0xffd8a0, i: 9, d: 8 }, cage: { c: 0xffc890, i: 8, d: 7.5 }, candle: { c: 0xff9040, i: 5, d: 6 } };
  LS.init = () => {
    const S = K.scene;
    LS.hemi = new T.HemisphereLight(0x3a3850, 0x0a0806, 0.3); S.add(LS.hemi);
    LS.moon = new T.DirectionalLight(0x7088d0, 0.0); LS.moon.position.set(-20, 40, 10); S.add(LS.moon); S.add(LS.moon.target);
    for (let i = 0; i < 8; i++) { const l = new T.PointLight(0xffaa66, 0, 8, 2); l.castShadow = false; S.add(l); LS.pool.push({ l, a: null }); }
    // eine schattenwerfende Lampe (die nächste)
    LS.pool[0].l.castShadow = true; LS.pool[0].l.shadow.mapSize.set(512, 512); LS.pool[0].l.shadow.camera.near = 0.1; LS.pool[0].l.shadow.bias = -0.002;
    // Taschenlampe
    const fl = new T.SpotLight(0xfff0dc, 0, 24, 0.48, 0.55, 1.6); fl.castShadow = true; fl.shadow.mapSize.set(1024, 1024); fl.shadow.camera.near = 0.15; fl.shadow.bias = -0.0015; fl.position.set(0.18, -0.16, 0.05); K.camera.add(fl); K.camera.add(fl.target); fl.target.position.set(0.05, -0.1, -4); LS.flash = fl;
    const fill = new T.PointLight(0xfff0dc, 0, 3.5, 2); fill.position.set(0, 0, -0.6); K.camera.add(fill); LS.flashFill = fill;
    LS.initPost();
  };
  LS.setLevel = (L, outdoorMoon) => {
    LS.anchors = L.lights; LS.L = L; LS.moon.intensity = outdoorMoon ? 2.2 : 0.0;
    for (const p of LS.pool) { p.a = null; p.l.intensity = 0; }
  };
  // Ankerzustand: an, wenn Raum beleuchtet und (Strom da oder Kerze)
  LS.anchorOn = (a) => !a.broken && (a.kind === 'candle' || (a.room.lit && (LS.power || a.kind === 'andon' && a.battery))) && !(a.offUntil > K.time);
  LS.update = (dt, t) => {
    const cam = K.camera.position;
    LS.blackout = Math.max(0, LS.blackout - dt);
    // nächste leuchtende Anker
    const cand = [];
    for (const a of LS.anchors) { const on = LS.anchorOn(a) && LS.blackout <= 0; a.on = on; if (a.mesh) { const want = on ? 1 : 0; if (a.vis !== want) { a.vis = want; a.mesh.material = on ? a.onMat : a.offMat; } } if (!on) continue; const d = Math.hypot(a.x - cam.x, a.z - cam.z); if (d < 24) cand.push([d, a]); }
    cand.sort((p, q) => p[0] - q[0]);
    LS.pool.forEach((p, i) => { const c = cand[i]; if (!c) { p.l.intensity = 0; p.a = null; return; } const a = c[1], k = KIND[a.kind] || KIND.bulb; if (p.a !== a) { p.a = a; p.l.color.setHex(a.red ? 0xff5030 : k.c); p.l.distance = k.d; p.l.position.set(a.x, a.y - 0.15, a.z); }
      let f = 1; if (a.flicker) { const n = Math.sin(t * 23 + a.x) * Math.sin(t * 7.7 + a.z * 3); f = n > 0.55 ? 0.15 : 0.8 + Math.sin(t * 31 + a.z) * 0.2; if (a.mesh) a.mesh.material = f < 0.3 ? a.offMat : a.onMat; } if (a.kind === 'candle') f *= 0.8 + Math.sin(t * 13 + a.x * 5) * 0.12 + Math.sin(t * 29) * 0.06;
      const fade = K.clamp((24 - c[0]) / 6, 0, 1); p.l.intensity = k.i * f * fade * (a.boost || 1); });
    // Shoji-Wände: leuchten nur mit Strom
    const sl = K.mats.shojiLit; if (sl) sl.emissiveIntensity = (LS.power && LS.blackout <= 0 ? 0.55 : 0.04) * (0.94 + Math.sin(t * 2.3) * 0.03);
    LS.updatePost(dt, t);
  };
  LS.flickerArea = (x, z, r, dur) => { for (const a of LS.anchors) if (Math.hypot(a.x - x, a.z - z) < r) { a.flicker = true; setTimeout(() => { a.flicker = a.baseFlicker || false; }, dur * 1000); } };

  // ---------- Nachbearbeitung ----------
  const GradeShader = {
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, near: { value: 0 }, fear: { value: 0 }, hurt: { value: 0 }, dark: { value: 0 }, res: { value: new T.Vector2(1, 1) }, grain: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, near, fear, hurt, dark, grain; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv; vec2 c = uv - 0.5;
        float w = near * near; uv += vec2(sin(uv.y * 24.0 + time * 7.0), cos(uv.x * 19.0 + time * 5.0)) * 0.004 * w;
        float line = step(0.996 - w * 0.03, h(vec2(floor(uv.y * 160.0), floor(time * 18.0)))); uv.x += line * 0.02 * w;
        float ca = 0.0012 + w * 0.012 + hurt * 0.01;
        vec3 col; col.r = texture2D(tDiffuse, uv + c * ca).r; col.g = texture2D(tDiffuse, uv).g; col.b = texture2D(tDiffuse, uv - c * ca).b;
        vec3 bl = (texture2D(tDiffuse, uv + vec2(0.003, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(0.003, 0.0)).rgb + texture2D(tDiffuse, uv + vec2(0.0, 0.003)).rgb + texture2D(tDiffuse, uv - vec2(0.0, 0.003)).rgb) * 0.25;
        col = mix(col, bl, w * 0.6);
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, vec3(l), 0.18 + fear * 0.25);
        col = mix(col, vec3(l * 1.6 + 0.03, l * 0.12, l * 0.1), w * 0.82 + hurt * 0.5);
        col *= 1.0 - w * 0.25 * (0.5 + 0.5 * sin(time * 9.0));
        float vig = smoothstep(0.85, 0.2 - fear * 0.1 - w * 0.15, length(c * vec2(1.15, 1.0)));
        col *= mix(0.25, 1.0, vig);
        col += (h(uv * res + time * 60.0) - 0.5) * (0.06 * grain + w * 0.12);
        col *= 1.0 - dark;
        if (w > 0.85 && h(vec2(floor(time * 12.0), 3.0)) > 0.8) col *= 0.15;
        gl_FragColor = vec4(col, 1.0);
      }`
  };
  LS.initPost = () => {
    const R = K.renderer; LS.post = null;
    if (!T.EffectComposer) return;
    const comp = new T.EffectComposer(R); comp.addPass(new T.RenderPass(K.scene, K.camera));
    const bloom = new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), 0.7, 0.55, 0.82); comp.addPass(bloom);
    const grade = new T.ShaderPass(GradeShader); comp.addPass(grade);
    LS.post = { comp, bloom, grade }; LS.U = grade.uniforms;
    K.onResize.push(() => { comp.setSize(innerWidth, innerHeight); LS.U.res.value.set(innerWidth, innerHeight); });
    LS.U.res.value.set(innerWidth, innerHeight);
  };
  LS.fx = { near: 0, fear: 0, hurt: 0, dark: 0 };
  LS.updatePost = (dt, t) => { if (!LS.U) return; const f = LS.fx; LS.U.time.value = t; LS.U.near.value = f.near; LS.U.fear.value = f.fear; LS.U.hurt.value = f.hurt; LS.U.dark.value = f.dark; f.hurt = Math.max(0, f.hurt - dt * 1.5); };
  LS.render = () => { if (LS.post && LS.quality !== 'low') LS.post.comp.render(); else K.renderer.render(K.scene, K.camera); };
  LS.setQuality = (q) => { LS.quality = q; const R = K.renderer; R.setPixelRatio(q === 'low' ? 0.75 : q === 'medium' ? 1 : Math.min(devicePixelRatio || 1, 1.5)); R.setSize(innerWidth, innerHeight); if (LS.post) { LS.post.comp.setSize(innerWidth, innerHeight); LS.post.bloom.enabled = q === 'high'; } R.shadowMap.enabled = q !== 'low'; LS.pool[0] && (LS.pool[0].l.castShadow = q === 'high'); if (LS.flash) LS.flash.castShadow = q !== 'low'; K.scene.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined) o.material.needsUpdate = true; }); };
})();
