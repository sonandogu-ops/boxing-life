/* =====================================================================
   R3D — 링 위의 계절 v10 3D 렌더러 (three.js r171, 오프라인 번들)
   · 게임 코드(index.html)는 그대로 두고, 화면 호스트 요소에 캔버스 하나를 붙였다 떼는 방식.
   · 렌더러는 하나만 쓴다(폰 GPU 메모리 절약). 화면이 바뀌면 캔버스를 새 호스트로 옮긴다.
   · 아트: 툰 셰이딩(3단 따뜻한 그라디언트) + 캐릭터 외곽선(뒤집힌 껍데기) + 노을·크림·원목 조명.
           금속 광택·차가운 회색 조명 없음.
   · 실패(WebGL 없음, file:// 로 glb fetch 불가, 저사양 fps)는 조용히 2D로 돌아간다.
   ===================================================================== */
(function () {
  'use strict';
  var R3D = window.R3D = window.R3D || {};
  // 테스트·촬영(소프트웨어 WebGL)에선 fps 자동 2D 전환을 끈다 — 실기기 판단 기준이 아니다
  if (window.R3D_NOAUTO) R3D.noAuto = true;
  var T = null;            // THREE
  var BASE = window.R3D_BASE || 'assets/3d/';
  R3D.on = false; R3D.ready = false; R3D.reason = ''; R3D.q = 'mid';
  R3D.stats = { fps: 0, frames: 0, view: '' };

  /* ---------------- 켜도 되는가 ---------------- */
  function qs(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } }
  function v10() { try { return (window.S && S.v10) || {}; } catch (e) { return {}; } }
  function webglOK() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
    } catch (e) { return false; }
  }
  R3D.want = function () {
    var r = qs('render');
    if (r === '2d') { R3D.reason = 'url'; return false; }
    var o = v10();
    if (r !== '3d') {
      if (o.render === '2d') { R3D.reason = 'setting'; return false; }
      if (o.fb && o.render !== '3d') { R3D.reason = 'autofallback'; return false; }
    }
    if (location.protocol === 'file:') { R3D.reason = 'file'; return false; }  // file:// 은 glb fetch 불가 → 2D
    if (!webglOK()) { R3D.reason = 'nowebgl'; return false; }
    return true;
  };
  R3D.pickQuality = function () {
    var o = v10();
    if (o.q === 'low' || o.q === 'mid' || o.q === 'high') return o.q;
    var mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
    var dpr = window.devicePixelRatio || 1;
    if (mem <= 2 || cores <= 2) return 'low';
    if (mem >= 8 && cores >= 8 && dpr <= 2) return 'high';
    return 'mid';
  };

  /* ---------------- 로딩 ---------------- */
  var bootP = null;
  R3D.boot = function () {
    if (bootP) return bootP;
    if (!R3D.want()) { bootP = Promise.resolve(false); return bootP; }
    bootP = new Promise(function (res) {
      if (window.THREE && window.THREE.GLTFLoader) return res(true);
      var s = document.createElement('script');
      s.src = BASE + 'lib/three.min.js';
      s.onload = function () { res(!!(window.THREE && window.THREE.GLTFLoader)); };
      s.onerror = function () { R3D.reason = 'nolib'; res(false); };
      document.head.appendChild(s);
    }).then(function (ok) {
      if (!ok) return false;
      T = window.THREE;
      try { init(); } catch (e) { R3D.reason = 'init:' + (e && e.message); return false; }
      R3D.on = true; R3D.ready = true;
      document.documentElement.classList.add('r3d-on');
      return true;
    });
    return bootP;
  };

  var gltfCache = {};
  R3D.gltf = function (name) {
    if (gltfCache[name]) return gltfCache[name];
    var L = new T.GLTFLoader();
    gltfCache[name] = new Promise(function (res, rej) {
      L.load(BASE + name + '.glb', function (g) { res(g); }, undefined, function (e) { rej(e); });
    });
    gltfCache[name].catch(function () { delete gltfCache[name]; });
    return gltfCache[name];
  };
  function ud(o, k) {
    var v = o && o.userData ? o.userData[k] : undefined;
    if (typeof v === 'string' && (v.charAt(0) === '{' || v.charAt(0) === '[')) { try { return JSON.parse(v); } catch (e) { } }
    return v;
  }
  R3D.ud = ud;
  function findData(root, name) {
    var o = root.getObjectByName(name);
    return o || null;
  }

  /* ---------------- 렌더러 · 루프 ---------------- */
  var renderer = null, canvas = null, clock = null;
  var cur = null;           // 현재 뷰 {key, host, scene, camera, update, ...}
  var views = {};           // 캐시된 뷰 (key → view)
  var viewOrder = [];
  var MAX_VIEWS = 3;
  var gradTex = null;
  var fpsWin = { t: 0, n: 0, low: 0 };

  function init() {
    R3D.q = R3D.pickQuality();
    canvas = document.createElement('canvas');
    canvas.className = 'r3d-cv';
    canvas.setAttribute('aria-hidden', 'true');
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: R3D.q !== 'low', alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NoToneMapping;
    setPR();
    clock = new T.Clock();
    // 툰 그라디언트: 그늘도 따뜻하게(0.62) → 중간(0.84) → 밝음(1.0)
    var d = new Uint8Array([158, 214, 255, 255]);
    gradTex = new T.DataTexture(d, 4, 1, T.RedFormat);
    gradTex.minFilter = gradTex.magFilter = T.NearestFilter; gradTex.needsUpdate = true;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); R3D.lost = true; stopLoop(); });
    canvas.addEventListener('webglcontextrestored', function () { R3D.lost = false; });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop(); else if (cur) startLoop();
    });
  }
  function setPR() {
    var dpr = window.devicePixelRatio || 1;
    var cap = R3D.q === 'low' ? 1 : R3D.q === 'mid' ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(dpr, cap));
  }
  R3D.setQuality = function (q) {
    if (!renderer) return;
    R3D.q = q; setPR(); if (cur) resize(cur, true);
    Object.keys(views).forEach(function (k) { if (views[k].onQuality) views[k].onQuality(q); });
  };

  var looping = false;
  function startLoop() {
    if (looping || !renderer) return;
    looping = true; clock.getDelta();
    renderer.setAnimationLoop(frame);
  }
  function stopLoop() {
    if (!looping) return;
    looping = false; renderer.setAnimationLoop(null);
  }
  function frame() {
    var dt = Math.min(0.05, clock.getDelta());
    if (!cur) { stopLoop(); return; }
    if (!cur.host.isConnected) { detach(); return; }
    resize(cur);
    if (!cur.w || !cur.h) return;
    try { cur.time += dt; if (cur.update) cur.update(dt, cur.time); } catch (e) { if (!R3D._err) { R3D._err = 1; console.warn('[r3d] update', e); } }
    // VRM 캐릭터: 이번 프레임의 관절(링 연출이 덧씌운 것까지)을 humanoid 본에 반영한 뒤 그린다
    var ch = cur.scene.children;
    for (var hi = 0; hi < ch.length; hi++) { var hh = ch[hi].userData && ch[hi].userData.hero; if (hh && hh.commit && ch[hi].visible) hh.commit(); }
    renderer.render(cur.scene, cur.camera);
    if (cur.post) cur.post(dt);
    fpsTick(dt);
  }
  function fpsTick(dt) {
    fpsWin.t += dt; fpsWin.n++;
    R3D.stats.frames++;
    if (fpsWin.t >= 2) {
      var fps = fpsWin.n / fpsWin.t; R3D.stats.fps = Math.round(fps);
      fpsWin.t = 0; fpsWin.n = 0;
      if (document.hidden || R3D.noAuto) return;
      if (fps < 24) {
        fpsWin.low++;
        if (fpsWin.low >= 2) {
          fpsWin.low = 0;
          if (R3D.q === 'high') R3D.setQuality('mid');
          else if (R3D.q === 'mid') R3D.setQuality('low');
          else R3D.autoFallback('fps');
        }
      } else fpsWin.low = 0;
    }
  }
  R3D.autoFallback = function (why) {
    // 저사양(fps)만 세이브에 기억한다. 로딩 실패(일시적 네트워크 등)는 이번 실행에서만 2D.
    if (why === 'fps') try { if (window.S) { S.v10 = S.v10 || {}; S.v10.fb = 1; } } catch (e) { }
    R3D.reason = 'auto:' + why;
    R3D.disable();
    if (why === 'fps') try { if (typeof toast === 'function') toast('기기가 버거워해서 2D 화면으로 바꿨어요 · 설정에서 다시 켤 수 있어요'); } catch (e) { }
  };
  R3D.disable = function () {
    R3D.on = false;
    document.documentElement.classList.remove('r3d-on');
    detach();
    try { if (typeof R3D.onDisable === 'function') R3D.onDisable(); } catch (e) { }
  };

  function resize(v, force) {
    var r = v.host.getBoundingClientRect();
    var w = Math.round(r.width), h = Math.round(r.height);
    if (!force && w === v.w && h === v.h) return;
    v.w = w; v.h = h;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    v.camera.aspect = w / h;
    if (v.shiftY) v.camera.setViewOffset(w, h, 0, Math.round(h * v.shiftY), w, h); else v.camera.clearViewOffset();
    v.camera.updateProjectionMatrix();
    if (v.onResize) v.onResize(w, h);
  }
  function detach() {
    if (!cur) return;
    if (cur.onHide) try { cur.onHide(); } catch (e) { }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    if (cur.host) { cur.host.classList.remove('r3d-host'); cur.host.classList.remove('r3d-rel'); cur.host.classList.remove('r3d-hasbg'); cur.host.style.removeProperty('--r3d-bgimg'); }
    if (cur.labels && cur.labels.parentNode) cur.labels.parentNode.removeChild(cur.labels);
    cur = null; stopLoop(); R3D.stats.view = null;
  }
  R3D.detach = detach;
  R3D.current = function () { return cur; };

  /* 뷰를 호스트에 붙인다. make(view) 는 Promise 를 돌려줘도 된다. */
  R3D.show = function (host, key, make) {
    if (!R3D.on || !host) return Promise.resolve(null);
    var v = views[key];
    var p;
    if (!v) {
      v = { key: key, scene: new T.Scene(), camera: new T.PerspectiveCamera(40, 1, 0.05, 400), time: 0, w: 0, h: 0 };
      views[key] = v;
      p = Promise.resolve(make(v)).then(function () { v.built = true; return v; });
      v.ready = p;
      p.catch(function (e) {
        delete views[key];
        console.warn('[r3d] build ' + key, e);
        if (String(e && (e.message || e)).match(/fetch|Failed|NetworkError|load/i)) R3D.autoFallback('load');
      });
    } else p = v.ready;
    touch(key);
    return p.then(function () {
      if (!R3D.on || !host.isConnected) return null;
      if (cur && cur !== v) detach();
      if (cur === v && cur.host === host && canvas.parentNode === host) return v;
      if (cur === v) detach();
      cur = v; v.host = host;
      host.classList.add('r3d-host');
      try { if (getComputedStyle(host).position === 'static') host.classList.add('r3d-rel'); } catch (e) { }
      host.insertBefore(canvas, host.firstChild); paintBg(v);
      if (v.labels) host.appendChild(v.labels);
      v.w = v.h = 0; resize(v, true);
      R3D.stats.view = key;
      if (v.onShow) v.onShow();
      startLoop();
      return v;
    });
  };
  function touch(key) {
    var i = viewOrder.indexOf(key); if (i >= 0) viewOrder.splice(i, 1);
    viewOrder.push(key);
    while (viewOrder.length > MAX_VIEWS) {
      var old = viewOrder.shift();
      if (cur && cur.key === old) { viewOrder.push(old); continue; }
      dispose(views[old]); delete views[old];
    }
  }
  function dispose(v) {
    if (!v) return;
    v.scene.traverse(function (o) {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(function (m) {
        if (m.userData && m.userData.shared) return;
        if (m.map && m.map.userData && m.map.userData.own) m.map.dispose();
        m.dispose();
      });
    });
  }
  R3D.view = function (key) { return views[key]; };
  // 세로로 긴 화면일수록 카메라를 뒤로 뺀다(같은 구도가 들어오게)
  R3D.fitK = function (v) { var a = v.camera.aspect || 1; return a >= 0.9 ? 1 : Math.min(2.4, 0.72 / a + 0.3); };
  R3D.setShift = function (v, y) { if (v.shiftY === y) return; v.shiftY = y; if (v.w) resize(v, true); };

  /* ---------------- 재질: 툰 · 외곽선 · 간판 ---------------- */
  var outlineMats = {};
  function outlineMat(color, w) {
    var k = color + '|' + w;
    if (outlineMats[k]) return outlineMats[k];
    var m = new T.ShaderMaterial({
      uniforms: { c: { value: new T.Color(color) }, w: { value: w } },
      vertexShader: 'uniform float w;\n#include <common>\n#include <skinning_pars_vertex>\nvoid main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * w * clamp(-mv.z, 1.0, 14.0) * (2.747 / projectionMatrix[1][1]); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }',
      side: T.BackSide
    });
    m.userData.shared = true;
    outlineMats[k] = m;
    return m;
  }
  R3D.toon = function (color, opts) {
    opts = opts || {};
    var m = new T.MeshToonMaterial({ color: new T.Color(color || '#ffffff'), gradientMap: gradTex, vertexColors: !!opts.vcol });
    if (opts.emissive) { m.emissive = new T.Color(opts.emissive); m.emissiveIntensity = opts.ei || 0.3; }
    return m;
  };
  function signTexture(o, w, h) {
    var text = String(ud(o, 'text') || ''), bg = ud(o, 'bg') || '#efe2c6', fg = ud(o, 'fg') || '#3a2a20';
    var led = !!ud(o, 'led'), neon = !!ud(o, 'neon'), vert = !!ud(o, 'vertical'), board = !!ud(o, 'board');
    var cw = 256, ch = Math.max(32, Math.min(512, Math.round(256 * h / w)));
    if (vert) { ch = 512; cw = Math.max(64, Math.round(512 * w / h)); }
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    if (!led) { g.strokeStyle = 'rgba(255,240,215,.55)'; g.lineWidth = Math.max(3, ch * 0.05); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, cw - g.lineWidth, ch - g.lineWidth); }
    var font = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (neon || led) { g.shadowColor = fg; g.shadowBlur = Math.round(ch * 0.15); }
    if (board) {
      g.textAlign = 'left'; g.fillStyle = '#3a2a20';
      g.font = '800 ' + Math.round(ch * 0.16) + 'px ' + font; g.fillText(text, cw * 0.07, ch * 0.18);
      g.strokeStyle = 'rgba(58,42,32,.35)'; g.lineWidth = 2;
      for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cw * 0.07, ch * (0.38 + i * 0.15)); g.lineTo(cw * (0.6 + (i % 2) * 0.25), ch * (0.38 + i * 0.15)); g.stroke(); }
    } else if (vert) {
      var chars = text.split(''); var fs = Math.min(cw * 0.7, ch / (chars.length + 0.6));
      g.font = '900 ' + Math.round(fs) + 'px ' + font;
      chars.forEach(function (chh, i) { g.fillText(chh, cw / 2, (i + 0.8) * fs); });
    } else {
      var size = ch * (led ? 0.5 : 0.56);
      g.font = '900 ' + Math.round(size) + 'px ' + font;
      var tw = g.measureText(text).width;
      if (tw > cw * 0.88) { size *= cw * 0.88 / tw; g.font = '900 ' + Math.round(size) + 'px ' + font; }
      g.fillText(text, cw / 2, ch / 2 + size * 0.04);
    }
    if (led) {
      g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.18)';
      for (var y = 0; y < ch; y += 3) g.fillRect(0, y, cw, 1);
    }
    var tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 2; tex.userData.own = true;
    return tex;
  }
  R3D.setSign = function (root, name, text, fg) {
    var o = root.getObjectByName(name); if (!o || !o.material) return;
    if (o.userData.text === text && (!fg || o.userData.fg === fg)) return;
    o.userData.text = text; if (fg) o.userData.fg = fg;
    var old = o.material.map;
    o.geometry.computeBoundingBox();
    var bb = o.geometry.boundingBox, sz = new T.Vector3(); bb.getSize(sz);
    var dims = [sz.x, sz.y, sz.z].sort(function (a, b) { return b - a; });
    o.material.map = signTexture(o, dims[0] || 1, dims[1] || 1); o.material.needsUpdate = true;
    if (old) old.dispose();
  };

  /* 캐릭터 전용 툰: 3~4단 그라디언트 + 림라이트(위·왼쪽 가장자리) + 선택적 광택(가죽·금속·새틴) */
  var GLOSS = { Glove: 0.6, Gold: 0.9, BeltLeather: 0.35, Lens: 0.8, Headgear: 0.35, Mitt: 0.35, Shoe: 0.12, ShoeAcc: 0.15, Hair0: 0.22, Hair1: 0.3, Hair2: 0.25, Hair3: 0.22, Hair4: 0.3, Trunk: 0.12, TrunkBand: 0.15 };
  R3D.charMat = function (color, opt) {
    opt = opt || {};
    var m = new T.MeshToonMaterial({ color: new T.Color(color || '#ffffff'), gradientMap: gradTex, map: opt.map || null });
    m.userData.rim = opt.rim == null ? 0.55 : opt.rim;
    m.userData.gloss = opt.gloss || 0;
    var u = { uRim: { value: m.userData.rim }, uGloss: { value: m.userData.gloss }, uRimCol: { value: new T.Color(opt.rimCol || '#fff1d6') } };
    m.userData.uni = u;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = u.uRim; sh.uniforms.uGloss = u.uGloss; sh.uniforms.uRimCol = u.uRimCol;
      sh.fragmentShader = 'uniform float uRim; uniform float uGloss; uniform vec3 uRimCol;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
        'vec3 vv = normalize(vViewPosition);\n' +
        'float fr = 1.0 - max(dot(normal, vv), 0.0);\n' +
        'float rimM = clamp(0.25 + 0.75 * dot(normal, normalize(vec3(-0.45, 0.75, 0.1))), 0.0, 1.0);\n' +
        'float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));\n' +
        'outgoingLight += uRimCol * smoothstep(0.58, 0.72, fr) * rimM * uRim * (0.12 + 0.5 * lum);\n' +
        'vec3 hv = normalize(vv + normalize(vec3(0.35, 0.75, 0.55)));\n' +
        'float sp = smoothstep(0.90, 0.935, max(dot(normal, hv), 0.0));\n' +
        'outgoingLight += (diffuseColor.rgb * 1.6 + 0.22) * sp * uGloss * 0.6;\n' +
        '#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'charToon'; };
    return m;
  };
  R3D.charToonify = function (root) {
    var cache = {};
    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      var m = o.material, n = m.name || '';
      var nm = cache[n];
      if (!nm) {
        if (n === 'Face') {
          var tx = m.map; if (tx) { tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; }
          nm = new T.MeshToonMaterial({ map: tx, gradientMap: gradTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        } else {
          nm = R3D.charMat('#' + (m.color ? m.color.getHexString() : 'ffffff'), { gloss: GLOSS[n] || 0, rim: n.indexOf('Hair') === 0 ? 0.3 : 0.5 });
          if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { nm.emissive = m.emissive.clone(); nm.emissiveIntensity = 0.5; }
        }
        nm.name = n; cache[n] = nm;
      }
      if (n === 'Face') { o.renderOrder = 2; o.userData.noOutline = true; }
      o.material = nm;
      if (m !== nm) m.dispose();
    });
    return root;
  };
  /* glTF 씬을 툰 스타일로 바꾼다. 이름 규칙은 tools/blender/lib.py 참고. */
  R3D.toonify = function (root, opts) {
    opts = opts || {};
    var cache = {};
    var nightMats = [];
    root.traverse(function (o) {
      if (!o.isMesh) return;
      var m = o.material; if (!m) return;
      var n = m.name || '';
      var nm;
      if (n === 'Sign') {
        o.geometry.computeBoundingBox();
        var sz = new T.Vector3(); o.geometry.boundingBox.getSize(sz);
        var dims = [sz.x, sz.y, sz.z].sort(function (a, b) { return b - a; });
        nm = new T.MeshBasicMaterial({ map: signTexture(o, dims[0] || 1, dims[1] || 1), toneMapped: false });
        if (!ud(o, 'led') && !ud(o, 'neon')) { nm = new T.MeshToonMaterial({ map: nm.map, gradientMap: gradTex }); }
        nm.side = T.DoubleSide;
      } else if (cache[n]) nm = cache[n];
      else {
        if (n === 'EnvGlow') nm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
        else if (n === 'EnvNight') { nm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); nightMats.push(nm); }
        else if (n === 'Water') nm = new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradTex, transparent: true, opacity: 0.92 });
        else if (n === 'Env' || n === 'CrowdMat') nm = new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradTex });
        else {
          var col = m.color ? m.color.clone() : new T.Color(1, 1, 1);
          nm = new T.MeshToonMaterial({ color: col, gradientMap: gradTex });
          if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { nm.emissive = m.emissive.clone(); nm.emissiveIntensity = 0.5; }
          if (m.transparent) { nm.transparent = true; nm.opacity = m.opacity; }
        }
        nm.name = n; cache[n] = nm;
      }
      o.material = nm;
      if (m.map && m.map !== nm.map) m.map.dispose();
      m.dispose();
    });
    root.userData.nightMats = nightMats;
    return root;
  };
  // 밤/낮: 창문 불빛 밝기 (0 = 꺼진 창, 1 = 환하게)
  R3D.setNight = function (root, k) {
    (root.userData.nightMats || []).forEach(function (m) { m.color.setScalar(0.35 + 0.65 * k); });
  };
  R3D.outline = function (root, color, w) {
    var add = [];
    root.traverse(function (o) {
      if (o.isMesh && !o.userData.noOutline && !o.userData.isOutline) add.push(o);
    });
    add.forEach(function (o) {
      var m = new T.Mesh(o.geometry, outlineMat(color || '#3b2418', w || 0.0042));
      m.userData.isOutline = true; m.renderOrder = -1;
      m.raycast = function () { };
      o.add(m);
      o.userData.outline = m;
    });
  };

  /* ---------------- 조명 · 분위기 프리셋 ---------------- */
  // 모든 프리셋은 따뜻한 색만 쓴다(하늘·안개도 크림/살구/자주 계열).
  var PRESETS = {
    sunset: { sky: '#f6c48e', gnd: '#7a5a46', hemi: 1.5, sun: '#ffc78a', si: 1.6, dir: [-4, 6, 5], fog: '#f3c89c', fn: 25, ff: 90, bg: ['#f7d7a8', '#e99a6a'] },
    morning: { sky: '#fde4c0', gnd: '#8a7454', hemi: 1.6, sun: '#ffe6b8', si: 1.5, dir: [5, 7, 4], fog: '#fbe3c4', fn: 30, ff: 110, bg: ['#fff0d6', '#f6c9a0'] },
    day: { sky: '#fff1d8', gnd: '#8a7a5c', hemi: 1.7, sun: '#fff0d0', si: 1.6, dir: [3, 9, 5], fog: '#f6e6cc', fn: 35, ff: 120, bg: ['#fff4e0', '#f9dcb2'] },
    evening: { sky: '#f2a878', gnd: '#5a3a3a', hemi: 1.35, sun: '#ff9f6a', si: 1.5, dir: [-6, 4, 4], fog: '#e8a07a', fn: 22, ff: 85, bg: ['#f6b98a', '#b86a6a'] },
    night: { sky: '#6a5070', gnd: '#2a1d24', hemi: 0.95, sun: '#ffc890', si: 0.7, dir: [2, 8, 3], fog: '#3a2a38', fn: 18, ff: 70, bg: ['#4a3550', '#22181f'] },
    rain: { sky: '#8a7a80', gnd: '#3a2d30', hemi: 1.0, sun: '#ffd0a0', si: 0.55, dir: [2, 8, 3], fog: '#5a4a50', fn: 10, ff: 55, bg: ['#6a5a62', '#2e2428'] },
    dawn: { sky: '#e9b8a8', gnd: '#4a3a40', hemi: 1.15, sun: '#ffb890', si: 1.0, dir: [8, 3, 4], fog: '#d9a8a0', fn: 20, ff: 80, bg: ['#f0c4b0', '#7a6080'] },
    gymOld: { sky: '#ffe2bc', gnd: '#6a4a36', hemi: 1.45, sun: '#ffb877', si: 1.35, dir: [-2, 5, -6], fog: '#f0c89c', fn: 14, ff: 40, bg: ['#f6d2a2', '#c98a5a'] },
    gymPro: { sky: '#fff0dc', gnd: '#6a5040', hemi: 1.6, sun: '#ffe2b8', si: 1.3, dir: [2, 6, 4], fog: '#f6e2c6', fn: 16, ff: 45, bg: ['#fff2de', '#e9c49a'] },
    room: { sky: '#fff0d8', gnd: '#7a5a40', hemi: 1.5, sun: '#ffd8a0', si: 1.25, dir: [-3, 5, 4], fog: '#f6e0c0', fn: 18, ff: 40, bg: ['#fbe8cc', '#e7bf90'] },
    roomNight: { sky: '#c9a0a0', gnd: '#3a2a2a', hemi: 1.05, sun: '#ffc890', si: 0.9, dir: [-3, 5, 4], fog: '#4a3440', fn: 18, ff: 40, bg: ['#5a4258', '#2a1e26'] },
    arenaLocal: { sky: '#ffe8c6', gnd: '#6a4a36', hemi: 1.35, sun: '#fff0d6', si: 1.0, dir: [0, 8, 2], fog: '#e9c8a0', fn: 16, ff: 45, bg: ['#f2d4ac', '#b9875c'] },
    arenaPro: { sky: '#e0a890', gnd: '#3a2228', hemi: 1.25, sun: '#ffe2b0', si: 1.35, dir: [0, 10, 1], fog: '#4a2c36', fn: 34, ff: 120, bg: ['#3a2430', '#1a1016'] },
    arenaWorld: { sky: '#d898a8', gnd: '#2a1820', hemi: 1.15, sun: '#ffe6c0', si: 1.5, dir: [0, 12, 1], fog: '#3a2030', fn: 50, ff: 190, bg: ['#2c1a28', '#120a10'] },
    town: { sky: '#fff0d8', gnd: '#7a6a4a', hemi: 1.6, sun: '#ffe0b0', si: 1.4, dir: [-20, 30, 20], fog: '#f6dcb8', fn: 60, ff: 170, bg: ['#fde6c4', '#f2b888'] },
    townNight: { sky: '#7a5a80', gnd: '#20161e', hemi: 0.9, sun: '#ffc890', si: 0.6, dir: [-20, 30, 20], fog: '#2e2234', fn: 50, ff: 160, bg: ['#3e2c48', '#160f18'] },
    char: { sky: '#fffaf2', gnd: '#c8a898', hemi: 1.15, sun: '#fff4e4', si: 2.1, dir: [-2.5, 4, 5], fog: '#f4e2c8', fn: 30, ff: 90, bg: ['#fbe9cf', '#f0c79a'] },
    stage: { sky: '#fff0d8', gnd: '#7a5a40', hemi: 1.6, sun: '#ffe0b0', si: 1.3, dir: [-2, 4, 5], fog: '#f4d6ae', fn: 8, ff: 30, bg: ['#fbe6c6', '#e6b07c'] }
  };
  R3D.PRESETS = PRESETS;
  R3D.light = function (v, name) {
    var p = PRESETS[name] || PRESETS.sunset;
    var sc = v.scene;
    if (!v.lights) {
      v.lights = {
        hemi: new T.HemisphereLight(p.sky, p.gnd, p.hemi),
        sun: new T.DirectionalLight(p.sun, p.si)
      };
      sc.add(v.lights.hemi); sc.add(v.lights.sun); sc.add(v.lights.sun.target);
    }
    var L = v.lights;
    L.hemi.color.set(p.sky); L.hemi.groundColor.set(p.gnd); L.hemi.intensity = p.hemi;
    L.sun.color.set(p.sun); L.sun.intensity = p.si; L.sun.position.set(p.dir[0], p.dir[1], p.dir[2]);
    sc.fog = new T.Fog(p.fog, p.fn, p.ff);
    sc.background = null;
    v.preset = name; v.bg = p.bg;
    if (v.host && v.host.isConnected) paintBg(v);
    return p;
  };
  function paintBg(v) {
    if (!v.host || !v.bg) return;
    v.host.style.setProperty('--r3d-bg1', v.bg[0]);
    v.host.style.setProperty('--r3d-bg2', v.bg[1]);
    // 2D 일러스트 배경(시합): 캔버스는 투명, 호스트 배경에 그림을 깐다
    if (v.bgImg) { v.host.style.setProperty('--r3d-bgimg', 'url("' + v.bgImg + '")'); v.host.classList.add('r3d-hasbg'); }
    else { v.host.style.removeProperty('--r3d-bgimg'); v.host.classList.remove('r3d-hasbg'); }
  }
  R3D.paintBg = paintBg;

  /* ---------------- 공용 이펙트 ---------------- */
  var softTex = null;
  function soft() {
    if (softTex) return softTex;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    softTex = new T.CanvasTexture(c); softTex.colorSpace = T.SRGBColorSpace;
    return softTex;
  }
  R3D.soft = soft;
  // 발밑 둥근 그림자 (실시간 그림자 대신)
  R3D.blob = function (r, op) {
    var m = new T.Mesh(new T.CircleGeometry(r || 0.3, 20), new T.MeshBasicMaterial({ color: '#3a2218', transparent: true, opacity: op || 0.28, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.renderOrder = 1;
    return m;
  };
  // 가짜 볼류메트릭 스폿 빔
  R3D.beam = function (from, to, color, r, op) {
    var len = from.distanceTo(to);
    var g = new T.CylinderGeometry(0.15, r || 1.4, len, 18, 1, true);
    g.translate(0, -len / 2, 0);
    var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: color || '#ffe2b0', transparent: true, opacity: op || 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    m.position.copy(from);
    m.lookAt(to); m.rotateX(-Math.PI / 2);
    m.userData.noOutline = true;
    return m;
  };
  // 파티클 묶음 (땀·타격 불꽃·플래시·빗줄기·먼지)
  R3D.points = function (n, color, size, additive) {
    var g = new T.BufferGeometry();
    var pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n);
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    var m = new T.PointsMaterial({ color: color || '#fff0c8', size: size || 0.06, map: soft(), transparent: true, depthWrite: false, blending: additive === false ? T.NormalBlending : T.AdditiveBlending, sizeAttenuation: true });
    var p = new T.Points(g, m);
    p.frustumCulled = false;
    p.userData = { vel: vel, life: life, n: n, i: 0 };
    return p;
  };
  R3D.burst = function (p, at, k, spd, up, life) {
    var u = p.userData, pos = p.geometry.attributes.position.array;
    for (var j = 0; j < k; j++) {
      var i = u.i; u.i = (u.i + 1) % u.n;
      pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z;
      var a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1;
      var s = spd * (0.4 + Math.random() * 0.8);
      u.vel[i * 3] = Math.cos(a) * Math.sqrt(1 - b * b) * s;
      u.vel[i * 3 + 1] = Math.abs(b) * s + (up || 0);
      u.vel[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - b * b) * s;
      u.life[i] = life || 0.5;
    }
    p.geometry.attributes.position.needsUpdate = true;
  };
  R3D.stepPoints = function (p, dt, grav) {
    var u = p.userData, pos = p.geometry.attributes.position.array, any = false;
    for (var i = 0; i < u.n; i++) {
      if (u.life[i] <= 0) continue;
      any = true;
      u.life[i] -= dt;
      if (u.life[i] <= 0) { pos[i * 3 + 1] = -999; continue; }
      u.vel[i * 3 + 1] -= (grav || 0) * dt;
      pos[i * 3] += u.vel[i * 3] * dt; pos[i * 3 + 1] += u.vel[i * 3 + 1] * dt; pos[i * 3 + 2] += u.vel[i * 3 + 2] * dt;
    }
    if (any) p.geometry.attributes.position.needsUpdate = true;
  };

  /* ---------------- 군중 인스턴싱 ---------------- */
  // 셔츠(정점색이 흰색인 부분)만 인스턴스 색을 받고, 피부·머리는 그대로. 들썩임은 셰이더(gl_InstanceID)로.
  R3D.crowd = function (proto, seats, opts) {
    opts = opts || {};
    var fill = opts.fill == null ? 0.8 : opts.fill;
    var list = seats.filter(function (s, i) { return ((i * 7919) % 1000) / 1000 < fill; });
    var geo = proto.geometry;
    var mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradTex });
    var uni = { uT: { value: 0 }, uAmp: { value: opts.amp || 0.03 } };
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uT = uni.uT; sh.uniforms.uAmp = uni.uAmp;
      sh.vertexShader = 'uniform float uT; uniform float uAmp;\n' + sh.vertexShader
        .replace('#include <color_vertex>',
          '#if defined( USE_COLOR_ALPHA )\n vColor = vec4( 1.0 );\n#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n vColor = vec3( 1.0 );\n#endif\n#ifdef USE_COLOR\n vColor *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n if (color.r > 0.93 && color.g > 0.93 && color.b > 0.93) vColor.xyz *= instanceColor.xyz;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = float(gl_InstanceID) * 1.731;\n transformed.y += max(0.0, sin(uT * (5.0 + mod(ph, 3.0)) + ph)) * uAmp * (0.6 + mod(ph, 1.0));');
    };
    var im = new T.InstancedMesh(geo, mat, list.length);
    var m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(1, 1, 1), p = new T.Vector3();
    var shirts = opts.shirts || ['#d8412f', '#3b67b0', '#f4ead6', '#e0a64a', '#6f9a4c', '#c98aa0', '#8a6142', '#efe2c6', '#2d3e6e'];
    var col = new T.Color();
    var scl = opts.scale || 1.25;
    list.forEach(function (st, i) {
      p.set(st[0], st[1] + (opts.yoff || 0), st[2]);
      // Blender 각(atan2(-y,-x)) → three 회전: 앞(+Z)이 링 쪽을 보게
      var ang = st[3];
      e.set(0, ang + Math.PI / 2, 0); q.setFromEuler(e);  // 앞(+Z)이 링 중심을 본다
      var k = scl * (0.9 + ((i * 37) % 20) / 100);
      s.set(k, k, k);
      m4.compose(p, q, s); im.setMatrixAt(i, m4);
      col.set(shirts[(i * 13 + (i >> 3)) % shirts.length]); im.setColorAt(i, col);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.userData.uni = uni; im.userData.noOutline = true;
    im.frustumCulled = false;
    return im;
  };

  /* ---------------- 소품 ---------------- */
  R3D.vec = function (a) { return new T.Vector3(a[0], a[1], a[2]); };
  R3D.T = function () { return T; };
  R3D.gradTex = function () { return gradTex; };

  /* ---------------- 단순 궤도 카메라 (집 · 지도 · 캐릭터) ---------------- */
  R3D.orbit = function (v, o) {
    var st = { yaw: o.yaw || 0, pitch: o.pitch || 0.5, dist: o.dist || 6, target: o.target ? o.target.clone() : new T.Vector3(),
      min: o.min || 2, max: o.max || 20, pmin: o.pmin == null ? 0.15 : o.pmin, pmax: o.pmax == null ? 1.2 : o.pmax,
      ymin: o.ymin == null ? -Infinity : o.ymin, ymax: o.ymax == null ? Infinity : o.ymax, vy: 0, auto: o.auto || 0, idle: 0 };
    v.orbit = st;
    var ptrs = {}, last = null, pinch = 0;
    function apply() {
      st.pitch = Math.max(st.pmin, Math.min(st.pmax, st.pitch));
      st.yaw = Math.max(st.ymin, Math.min(st.ymax, st.yaw));
      st.dist = Math.max(st.min, Math.min(st.max, st.dist));
      var c = v.camera, t = st.target;
      c.position.set(t.x + Math.sin(st.yaw) * Math.cos(st.pitch) * st.dist, t.y + Math.sin(st.pitch) * st.dist, t.z + Math.cos(st.yaw) * Math.cos(st.pitch) * st.dist);
      c.lookAt(t);
    }
    st.apply = apply;
    function down(e) {
      if (e.target !== canvas) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      st.idle = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (er) { }
    }
    function move(e) {
      var p0 = ptrs[e.pointerId]; if (!p0) return;
      var ids = Object.keys(ptrs);
      if (ids.length === 1) {
        st.yaw -= (e.clientX - p0.x) * 0.008; st.pitch += (e.clientY - p0.y) * 0.006;
      } else if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        var d0 = Math.hypot(a.x - b.x, a.y - b.y);
        p0.x = e.clientX; p0.y = e.clientY;
        var d1 = Math.hypot(ptrs[ids[0]].x - ptrs[ids[1]].x, ptrs[ids[0]].y - ptrs[ids[1]].y);
        if (d0 > 0) st.dist *= d0 / Math.max(1, d1);
      }
      p0.x = e.clientX; p0.y = e.clientY;
      st.idle = 0; apply();
      e.preventDefault();
    }
    function up(e) { delete ptrs[e.pointerId]; }
    function wheel(e) { if (e.target !== canvas) return; st.dist *= e.deltaY > 0 ? 1.1 : 0.9; apply(); e.preventDefault(); }
    v.onShow = (function (prev) { return function () {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', down); window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', wheel, { passive: false });
      if (prev) prev();
    }; })(v.onShow);
    v.onHide = (function (prev) { return function () {
      canvas.style.touchAction = '';
      canvas.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel); ptrs = {};
      if (prev) prev();
    }; })(v.onHide);
    st.tick = function (dt) { st.idle += dt; if (st.auto && st.idle > 2.5) { st.yaw += st.auto * dt; apply(); } };
    apply();
    return st;
  };

  /* 화면 좌표 라벨(HTML) — 한글 글꼴 그대로, 선명하게 */
  R3D.labels = function (v) {
    var box = document.createElement('div'); box.className = 'r3d-labels';
    v.labels = box; v.labelList = [];
    return box;
  };
  R3D.addLabel = function (v, obj, html, cls, yoff) {
    var el = document.createElement('div'); el.className = 'r3d-lb ' + (cls || '');
    el.innerHTML = html; v.labels.appendChild(el);
    var L = { el: el, obj: obj, yoff: yoff || 0 };
    v.labelList.push(L);
    return L;
  };
  var _pv = null;
  R3D.placeLabels = function (v) {
    if (!v.labelList || !v.w) return;
    _pv = _pv || new T.Vector3();
    v.labelList.forEach(function (L) {
      L.obj.getWorldPosition(_pv); _pv.y += L.yoff;
      _pv.project(v.camera);
      var vis = _pv.z < 1 && _pv.z > -1 && Math.abs(_pv.x) < 1.2 && Math.abs(_pv.y) < 1.2;
      L.el.style.display = vis ? '' : 'none';
      if (vis) L.el.style.transform = 'translate(-50%,-100%) translate(' + ((_pv.x + 1) / 2 * v.w + (L.dx || 0)).toFixed(1) + 'px,' + ((1 - _pv.y) / 2 * v.h).toFixed(1) + 'px)';
    });
  };
})();
