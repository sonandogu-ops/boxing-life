/* R3D 링 — v10 하이브리드: 시합만 3D. 배경(관중·조명·벽)은 2D 일러스트(assets/arena-*.webp)가 캔버스 뒤에 깔린다.
   링 = 바닥에서 높이 올린 정사각 플랫폼(캔버스 매트 + 에이프런 + 링 스커트) + 코너 포스트 4개 + 사방 3줄 로프(처짐·장력).
   3D 관중·벽 메시는 없다. 경기 판정(V96)은 건드리지 않고 상태만 읽어 보여 준다. */
(function () {
  'use strict';
  var R3D = window.R3D;
  if (!R3D) return;
  function T() { return R3D.T(); }

  var A = 2.15;         // 로프 안쪽 반폭(포스트 중심) — 선수 키의 약 4배 폭
  var APR = 2.48;       // 에이프런 끝(플랫폼 반폭)
  var FLOOR = -0.62;    // 링 바닥 높이 (캔버스 = 0)
  var ROPE_Y = [0.3, 0.53, 0.77];
  var TURN = 0.78;     // 선수 몸통 회전(측면 기준 약 45°): 예전 24°에 20°를 더 틀어 둘 다 반측면 얼굴이 보인다
  var FZ = 0.3;         // 선수가 싸우는 줄(z): 링 중앙보다 카메라 쪽 → 앞쪽 빈 캔버스가 줄고 얼굴이 크게 보인다
  var TIER = {
    local: { bg: 'arena-local.webp', canvas: '#efe3c8', grain: '#d7c39c', logo: '#b84a36', apron: '#d9c7a2', skirt: '#2c4a7e', skirtTxt: '#f6e6c4',
      post: '#8a5a3a', ropes: ['#d0402e', '#f4ede0', '#2f5fb0'], pads: ['#c9372c', '#2f5fb0', '#f4ede0', '#f4ede0'], floor: '#3e2618',
      key: '#fff3dc', keyI: 2.0, hemi: ['#fff6ea', '#a07c62', 1.15], spot: '#ffe2b0', spotI: 18, rim: '#ffd9a6', text: '목포 시민 복싱' },
    pro: { bg: 'arena-pro.webp', canvas: '#f0e6d2', grain: '#d4c4a4', logo: '#a8302e', apron: '#cdb995', skirt: '#1b2742', skirtTxt: '#e9c15c',
      post: '#2b2f3a', ropes: ['#c62f2a', '#f4ede0', '#22427e'], pads: ['#c62f2a', '#22427e', '#f4ede0', '#f4ede0'], floor: '#24141a',
      key: '#fff0d8', keyI: 1.7, hemi: ['#ffe8d0', '#5a3a40', 1.0], spot: '#ffe6c0', spotI: 30, rim: '#ffc890', text: 'KBC 프로 복싱' },
    world: { bg: 'arena-world.webp', canvas: '#f3ead8', grain: '#d8c7a6', logo: '#c79a2e', apron: '#d8c08c', skirt: '#4a1022', skirtTxt: '#f0ca66',
      post: '#c79a2e', ropes: ['#c62f2a', '#f6efe2', '#22427e'], pads: ['#c62f2a', '#22427e', '#f0ca66', '#f0ca66'], floor: '#1c0c14',
      key: '#fff2e0', keyI: 1.7, hemi: ['#ffe6dc', '#4a2838', 1.0], spot: '#fff0d0', spotI: 34, rim: '#ffd0a0', text: 'WORLD TITLE MATCH' }
  };
  R3D.RING = { A: A, APR: APR, FLOOR: FLOOR, TIER: TIER };

  /* ---------------- 텍스처: 캔버스 매트(천 결 + 중앙 로고) · 링 스커트 ---------------- */
  var FONT = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic","WenQuanYi Zen Hei",system-ui,sans-serif';
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function matTex(cfg, title) {
    var N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
    var g = c.getContext('2d'), r = rng(7);
    g.fillStyle = cfg.canvas; g.fillRect(0, 0, N, N);
    // 천 결: 가는 가로·세로 실 + 얼룩
    g.globalAlpha = 0.06; g.strokeStyle = cfg.grain; g.lineWidth = 1;
    for (var i = 0; i < N; i += 3) { g.beginPath(); g.moveTo(0, i + r()); g.lineTo(N, i + r()); g.stroke(); g.beginPath(); g.moveTo(i + r(), 0); g.lineTo(i + r(), N); g.stroke(); }
    // 땀 자국: 적고 진하게, 선수 줄(z=FZ)보다 뒤쪽(텍스처 위쪽 = 링 안쪽 깊은 곳)에만
    g.fillStyle = '#6e4a30';
    for (var k = 0; k < 6; k++) {
      var x = N * (0.24 + r() * 0.52), y = N * (0.16 + r() * 0.26), rr = 7 + r() * 13;
      g.globalAlpha = 0.16 + r() * 0.08; g.beginPath(); g.ellipse(x, y, rr, rr * (0.45 + r() * 0.35), r() * 3, 0, 7); g.fill();
      g.globalAlpha = 0.1; g.beginPath(); g.ellipse(x + rr * 1.3, y + rr * 0.4, rr * 0.35, rr * 0.25, 0, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // 에이프런(로프 바깥) 띠 + 로프 안쪽 테두리선
    var e = Math.round(N * (APR - A) / (2 * APR));
    g.fillStyle = cfg.apron; g.globalAlpha = 0.55;
    g.fillRect(0, 0, N, e); g.fillRect(0, N - e, N, e); g.fillRect(0, 0, e, N); g.fillRect(N - e, 0, e, N);
    g.globalAlpha = 0.35; g.strokeStyle = '#7a5a40'; g.lineWidth = 3; g.strokeRect(e, e, N - 2 * e, N - 2 * e);
    g.globalAlpha = 1;
    // 중앙 로고: 링 문양 원 + 별 + 글자
    var cx = N / 2, cy = N / 2;
    g.globalAlpha = 0.85;
    g.strokeStyle = cfg.logo; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, 170, 0, 7); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 145, 0, 7); g.stroke();
    g.fillStyle = cfg.logo; g.beginPath();
    for (var s = 0; s < 10; s++) { var a = -Math.PI / 2 + s * Math.PI / 5, rad = s % 2 ? 34 : 82; g.lineTo(cx + Math.cos(a) * rad, cy - 26 + Math.sin(a) * rad); }
    g.closePath(); g.fill();
    g.font = '900 46px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    var txt = String(title || cfg.text);
    var tw = g.measureText(txt).width; if (tw > 250) g.font = '900 ' + Math.round(46 * 250 / tw) + 'px ' + FONT;
    g.fillText(txt, cx, cy + 92);
    g.globalAlpha = 0.5; g.font = '800 30px ' + FONT;
    // 코너 문양
    [[e + 60, e + 60], [N - e - 60, e + 60], [e + 60, N - e - 60], [N - e - 60, N - e - 60]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 18, 0, 7); g.fill(); });
    g.globalAlpha = 1;
    var t = new (T().CanvasTexture)(c); t.colorSpace = T().SRGBColorSpace; t.anisotropy = 4; t.userData.own = true;
    return t;
  }
  function skirtTex(cfg, title) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, cfg.skirt); gr.addColorStop(1, '#0c0a10');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 128);
    g.fillStyle = cfg.skirtTxt; g.fillRect(0, 0, 1024, 7);
    g.globalAlpha = 0.9; g.font = '900 44px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    var txt = String(title || cfg.text);
    g.fillText(txt, 256, 56); g.fillText(txt, 768, 56);
    g.globalAlpha = 0.6; g.beginPath(); g.arc(512, 56, 16, 0, 7); g.fill();
    var t = new (T().CanvasTexture)(c); t.colorSpace = T().SRGBColorSpace; t.anisotropy = 4; t.userData.own = true;
    return t;
  }
  function floorTex(col) {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    gr.addColorStop(0, col); gr.addColorStop(0.55, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    var t = new (T().CanvasTexture)(c); t.colorSpace = T().SRGBColorSpace; t.userData.own = true;
    return t;
  }

  /* ---------------- 로프: 처짐 + 장력(선수가 기대면 바깥으로 밀림) — 정점 셰이더 ---------------- */
  var ROPE_VS = 'float ru = uv.x; float rs = 4.0 * ru * (1.0 - ru);\n' +
    'transformed.y -= uSag * rs;\n' +
    'transformed += uOut * (uPush * exp(-pow((ru - uPU) / 0.2, 2.0)) * rs * 1.6);\n';
  function ropeMat(color, U) {
    var m = R3D.charMat(color, { gloss: 0.25, rim: 0.4 });
    var ob = m.onBeforeCompile;
    m.onBeforeCompile = function (sh) {
      ob(sh);
      sh.uniforms.uSag = U.uSag; sh.uniforms.uPush = U.uPush; sh.uniforms.uPU = U.uPU; sh.uniforms.uOut = U.uOut;
      sh.vertexShader = 'uniform float uSag; uniform float uPush; uniform float uPU; uniform vec3 uOut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + ROPE_VS);
    };
    m.customProgramCacheKey = function () { return 'rope'; };
    return m;
  }
  function ropeOutline(U, col) {
    return new (T().ShaderMaterial)({
      uniforms: { uSag: U.uSag, uPush: U.uPush, uPU: U.uPU, uOut: U.uOut, c: { value: new (T().Color)(col) } },
      vertexShader: 'uniform float uSag; uniform float uPush; uniform float uPU; uniform vec3 uOut;\nvoid main(){ vec3 transformed = position;\n' + ROPE_VS +
        'vec4 mv = modelViewMatrix * vec4(transformed + normal * 0.012, 1.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }',
      side: T().BackSide
    });
  }

  /* ---------------- 링 조립 ---------------- */
  function buildRing(v, cfg, title) {
    var T3 = T(), g = new T3.Group(); g.name = 'ring';
    var OL = '#4a2a20';
    // 바닥 그림자(링 아래) + 은은한 바닥
    var fl = new T3.Mesh(new T3.PlaneGeometry(14, 14), new T3.MeshBasicMaterial({ map: floorTex(cfg.floor), transparent: true, depthWrite: false }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = FLOOR - 0.005; fl.renderOrder = -5; g.add(fl);
    var sh = new T3.Mesh(new T3.PlaneGeometry(APR * 2.5, APR * 2.5), new T3.MeshBasicMaterial({ map: R3D.soft(), color: '#000000', transparent: true, opacity: 0.55, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = FLOOR; sh.renderOrder = -4; g.add(sh);
    // 플랫폼: 캔버스 윗면
    var top = new T3.Mesh(new T3.PlaneGeometry(APR * 2, APR * 2), R3D.charMat('#ffffff', { map: matTex(cfg, title), rim: 0 }));
    top.rotation.x = -Math.PI / 2; top.name = 'canvas'; g.add(top);
    // 캔버스 가장자리 패드(둥근 말림)
    var edgeM = R3D.charMat(cfg.apron, { rim: 0.3 });
    for (var s = 0; s < 4; s++) {
      var e = new T3.Mesh(new T3.CylinderGeometry(0.06, 0.06, APR * 2 + 0.12, 10), edgeM);
      e.rotation.z = Math.PI / 2; e.position.set(0, -0.045, APR);
      var pv = new T3.Group(); pv.rotation.y = s * Math.PI / 2; pv.add(e); g.add(pv);
    }
    // 링 스커트(옆면) — 글자 띠
    var skM = R3D.charMat('#ffffff', { map: skirtTex(cfg, title), rim: 0.25 });
    for (s = 0; s < 4; s++) {
      var sk = new T3.Mesh(new T3.PlaneGeometry(APR * 2 + 0.1, -FLOOR - 0.06), skM); if (!s) sk.name = 'skirt';
      sk.position.set(0, (FLOOR - 0.06) / 2 - 0.03, APR + 0.05);
      var p2 = new T3.Group(); p2.rotation.y = s * Math.PI / 2; p2.add(sk); g.add(p2);
    }
    // 코너 포스트 + 턴버클 패드
    var postM = R3D.charMat(cfg.post, { gloss: 0.5, rim: 0.4 });
    var corners = [[-A, A], [A, -A], [A, A], [-A, -A]];   // 빨강(나), 파랑(상대), 중립, 중립
    corners.forEach(function (c, i) {
      var p = new T3.Mesh(new T3.CylinderGeometry(0.055, 0.065, ROPE_Y[2] + 0.18 - FLOOR, 12), postM);
      p.position.set(c[0] * 1.02, (ROPE_Y[2] + 0.18 + FLOOR) / 2, c[1] * 1.02); g.add(p);
      var cap = new T3.Mesh(new T3.SphereGeometry(0.075, 12, 8), postM); cap.position.set(c[0] * 1.02, ROPE_Y[2] + 0.19, c[1] * 1.02); g.add(cap);
      var pad = new T3.Mesh(new T3.CapsuleGeometry(0.1, ROPE_Y[2] - ROPE_Y[0] + 0.02, 6, 12), R3D.charMat(cfg.pads[i], { gloss: 0.35, rim: 0.5 }));
      pad.scale.set(1, 1, 0.85);
      pad.position.set(c[0] * 0.985, (ROPE_Y[0] + ROPE_Y[2]) / 2, c[1] * 0.985); pad.rotation.y = Math.atan2(c[0], c[1]); g.add(pad);
    });
    // 계단(나의 코너 쪽 바깥)
    var stM = R3D.charMat('#8a5a3a', { rim: 0.3 });
    for (var k = 0; k < 3; k++) {
      var h = (-FLOOR) * (k + 1) / 3;
      var st = new T3.Mesh(new T3.BoxGeometry(0.62, h, 0.26), stM);
      st.position.set(-A + 0.2, FLOOR + h / 2, APR + 0.13 + (2 - k) * 0.24); g.add(st);
    }
    R3D.outline(g, OL, 0.0028);
    fl.remove(fl.userData.outline); sh.remove(sh.userData.outline); top.remove(top.userData.outline);
    // 로프 12줄 (변 4 × 높이 3) — 셰이더로 처짐·장력
    v.ropes = [];
    for (s = 0; s < 4; s++) {
      var ang = s * Math.PI / 2;
      var out = new T3.Vector3(Math.sin(ang), 0, Math.cos(ang));   // 바깥 방향
      var side = new T3.Vector3(Math.cos(ang), 0, -Math.sin(ang));
      var U = { uSag: { value: 0.035 }, uPush: { value: 0 }, uPU: { value: 0.5 }, uOut: { value: out.clone() } };
      ROPE_Y.forEach(function (y, k) {
        var a = out.clone().multiplyScalar(A * 0.985).add(side.clone().multiplyScalar(-A)).setY(y);
        var b = out.clone().multiplyScalar(A * 0.985).add(side.clone().multiplyScalar(A)).setY(y);
        var geo = new T3.TubeGeometry(new T3.LineCurve3(a, b), 40, 0.03, 8, false);
        var rmM = ropeMat(cfg.ropes[k], U), rmO = ropeOutline(U, OL);
        rmM.userData.front = rmO.userData.front = s === 3 ? 1 : s === 0 ? 0.6 : 0;   // OTS 카메라 앞을 지나는 변(내 등 뒤·관중석 쪽)
        (v.ropeMats = v.ropeMats || []).push(rmM, rmO);
        var m = new T3.Mesh(geo, rmM); g.add(m);
        var o = new T3.Mesh(geo, rmO); o.renderOrder = -1; g.add(o);
      });
      v.ropes.push({ U: U, out: out, side: side, push: 0, vel: 0, u: 0.5 });
    }
    return g;
  }

  /* ---------------- 장면 ---------------- */
  R3D.arenaTier = function (level) { return level >= 6 ? 'world' : level >= 3 ? 'pro' : 'local'; };
  R3D.buildArena = function (v, tier, opt) {
    opt = opt || {};
    var T3 = T(), cfg = TIER[tier] || TIER.local;
    v.tier = tier; v.cfg = cfg;
    // 조명: 반구(채움) + 키(앞 위 왼쪽) + 링 위 스폿. 하늘·안개 없음 — 2D 배경이 비친다.
    R3D.light(v, 'char');
    v.lights.hemi.color.set(cfg.hemi[0]); v.lights.hemi.groundColor.set(cfg.hemi[1]); v.lights.hemi.intensity = cfg.hemi[2];
    v.lights.sun.color.set(cfg.key); v.lights.sun.intensity = cfg.keyI; v.lights.sun.position.set(-3, 6, 6);
    v.scene.fog = null;
    v.bgImg = (window.R3D_BASE || 'assets/3d/') + '../' + cfg.bg; R3D.paintBg(v);
    return R3D.heroProto().then(function (proto) {
      v.ring = buildRing(v, cfg, opt.title); v.scene.add(v.ring);
      // 대회명이 바뀌면 매트 로고·스커트 글자만 다시 그린다
      v.title = opt.title || '';
      v.setTitle = function (tt) {
        if (tt === v.title) return; v.title = tt;
        var top = v.ring.getObjectByName('canvas'), sk = v.ring.getObjectByName('skirt');
        if (top) { var o1 = top.material.map; top.material.map = matTex(cfg, tt); top.material.needsUpdate = true; if (o1) o1.dispose(); }
        if (sk) { var o2 = sk.material.map; sk.material.map = skirtTex(cfg, tt); sk.material.needsUpdate = true; if (o2) o2.dispose(); }
      };
      v.half = A;
      var spot = new T3.SpotLight(cfg.spot, cfg.spotI, 16, 0.55, 0.6, 1.4);
      spot.position.set(0, 7, 1.5); spot.target.position.set(0, 0, 0);
      v.scene.add(spot); v.scene.add(spot.target); v.keyLight = spot; v.keyI = cfg.spotI;
      // 타격 이펙트
      v.sparks = R3D.points(90, '#ffe0a0', 0.07); v.scene.add(v.sparks);
      v.sweat = R3D.points(70, '#eef8ff', 0.035, false); v.scene.add(v.sweat);
      var ring = new T3.Mesh(new T3.RingGeometry(0.06, 0.13, 24), new T3.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide }));
      v.scene.add(ring); v.impact = ring;
      var star = new T3.Sprite(new T3.SpriteMaterial({ map: R3D.soft(), color: '#fff0c0', transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending }));
      v.scene.add(star); v.impactGlow = star;
      // 선수 · 심판
      var me = R3D.myLook();
      var oppL = opt.opp || R3D.lookFor(opt.oppName || '상대', tier === 'world' ? 4 : tier === 'pro' ? 2 : 0);
      v.me = R3D.Hero(proto, { look: me.look, gear: me.gear, pose: 'stance', headgear: !!opt.headgear });
      v.op = R3D.Hero(proto, { look: oppL.look, gear: oppL.gear, pose: 'stance', headgear: !!opt.headgear, gloveCol: oppGlove(opt.oppGlove || '#3b67b0'), trunk: '#2d3e6e', trunkBand: '#f4ead6' });
      v.me.root.rotation.y = Math.PI / 2 - TURN; v.op.root.rotation.y = -Math.PI / 2 + TURN;   // 카메라 쪽으로 몸을 틀어 반측면 얼굴
      v.me.root.position.set(-1.1, 0, FZ); v.op.root.position.set(1.1, 0, FZ);
      v.scene.add(v.me.root); v.scene.add(v.op.root);
      // 호스트가 시합마다 상대 색을 다시 넣어도(op.set) 같은 규칙을 거친다
      var opSet = v.op.set;
      v.op.set = function (lk, g, ex) { if (ex && ex.gloveCol) { ex = Object.assign({}, ex); ex.gloveCol = oppGlove(ex.gloveCol); } return opSet(lk, g, ex); };
      v.ref = R3D.Hero(proto, { look: { skin: 1, hair: 3, eyes: 1 }, gear: { hair: 'hair3' }, top: 'shirt', shirt: '#f4f1e8', trunk: '#2b2630', trunkBand: '#3a3440', noGloves: true, pose: 'idle', noAura: true });
      v.ref.root.position.set(0.8, 0, -A + 0.42); v.scene.add(v.ref.root);
      v.refS = { x: 0.8, z: -A + 0.42, count: 0, side: 1 };
      v.npcs = [];
      // 카메라: 눈높이보다 위, 3/4 측면
      v.camera.fov = 32; v.camera.near = 0.1; v.camera.far = 60; v.camera.updateProjectionMatrix();
      v.camS = { x: 0, d: 6.5, trauma: 0, zoom: 0, zx: 0, slow: 0, hs: 0, koFocus: null };
      v.rec = recorder(); v.replay = null; v.koAt = null; v.replayed = false;
      v.intro = tier === 'world' ? 1.6 : tier === 'pro' ? 1.0 : 0; v.introT = 0;
      v.hitstop = 0;
      v.fight = ringFight(v);
      v.update = function (dt, t) { ringTick(v, dt, t); };
    });
  };

  function ringFight(v) {
    return {
      D: 36, mid: 50, me: { cmd: null, t: 0, hurt: 0, ko: 0, guard: 0, duck: 0 }, op: { cmd: null, t: 0, hurt: 0, ko: 0, guard: 0, duck: 0 },
      act: function (who, cmd, ms) { var s = this[who]; s.cmd = cmd; s.t = (ms || 300) / 1000; },
      hit: function (who, strong) {
        var s = this[who]; s.hurt = strong ? 0.45 : 0.3;
        var H = who === 'me' ? v.me : v.op; H.hitHeavy = !!strong; H.flash = strong ? 0.36 : 0.24; H.mouth = 0.45; H.expr('hurt', strong ? 0.7 : 0.45);
        var P = H.root.position, dir = who === 'me' ? 1 : -1;   // dir: 맞은 선수에서 때린 선수 쪽
        var at = { x: P.x + dir * 0.12, y: (R3D.HERO_H || 1.15) * 0.86, z: P.z + 0.05 };
        impactFx(v, at, -dir, strong);
        v.rec.ev.push({ t: v.rec.now, at: at, dir: -dir, strong: !!strong });
        v.hitstop = strong ? 0.09 : 0.06;   // 약타 0.06초(4프레임) · 강타 0.09초
        var c = v.camS;
        c.trauma = Math.min(1, c.trauma + (strong ? 0.62 : 0.34));
        c.zoom = Math.max(c.zoom, strong ? 0.8 : 0.25); c.zx = at.x;
        if (strong) c.hs = Math.max(c.hs, 0.32);   // 강타: 히트스톱 뒤 짧은 슬로모션
      },
      ko: function (who) {
        this[who].ko = 1; v.camS.trauma = 1; v.camS.slow = 1.4; v.camS.koFocus = who;
        if (v.koAt == null) v.koAt = v.rec.now;
        v.refS.count = 0.001;
        var H = who === 'me' ? v.me : v.op; H.expr('ko', 99);
      }
    };
  }

  // 거리 매핑: 엔진 D(%) → 간격(키 H≈1 배수). 기본 스탠스도 링 안에 둘이 같이 크게 보이게 조였다. 최소 0.48 → 겹침 없음.
  var GAPK = [[0, 0.48], [7, 0.48], [13, 0.62], [18, 0.78], [24, 1.05], [30, 1.55], [36, 2.1], [50, 2.9], [70, 3.6]];
  R3D.gapOf = function (D) {
    for (var i = 1; i < GAPK.length; i++) {
      if (D <= GAPK[i][0]) { var a = GAPK[i - 1], b = GAPK[i]; return a[1] + (b[1] - a[1]) * (D - a[0]) / (b[0] - a[0]); }
    }
    return GAPK[GAPK.length - 1][1];
  };

  function ringTick(v, dt0, t) {
    var F = v.fight, c = v.camS;
    if (!F.me.ko && !F.op.ko) { v.koAt = null; v.replayed = false; }
    if (v.replay) { replayTick(v, dt0, t); return; }
    // 슬로모션: KO 0.3배, 강타 직후 0.42배
    var slow = c.slow > 0 ? 0.3 : c.hs > 0 ? 0.42 : 1;
    if (c.slow > 0) c.slow -= dt0;
    if (c.hs > 0 && !(v.hitstop > 0)) c.hs -= dt0;
    var dt = dt0 * slow;
    // 저품질: 심판을 뺀다(VRM 한 명 몫의 스키닝·드로콜)
    var lowQ = R3D.q === 'low';
    v.ref.root.visible = !lowQ;
    var R = window.V96 && V96.R;
    if (R && R.me && R.op) {
      F.D = Math.max(0, R.op.x - R.me.x); F.mid = (R.op.x + R.me.x) / 2;
      F.me.guard = R.me.guard ? 1 : 0; F.op.guard = R.op.guardT > R.w ? 1 : 0;
      F.me.duck = (V96.duckOn || R.me.weaveT > R.w) ? 1 : 0;
      F.me.stun = R.me.stunT > R.w; F.op.stun = R.op.stunT > R.w;
      F.op.wind = R.op.windup ? R.op.windup.cmd : null;
    } else if (F.demo) { F.demo(dt, t); }
    var gap = R3D.gapOf(F.D);
    var lim = A - 0.45;
    var cx = (F.mid - 50) * 0.035;
    cx = Math.max(-lim + gap / 2, Math.min(lim - gap / 2, cx));
    function lunge(s) {
      if (!s.cmd || s.t <= 0) return 0;
      if (s.cmd === 'jab' || s.cmd === 'hook' || s.cmd === 'upper' || s.cmd === 'cross' || s.cmd === 'straight' || s.cmd === 'counter') return Math.max(0, Math.min(0.32, gap - 0.62));
      if (s.cmd === 'step') return 0.28;
      if (s.cmd === 'back') return -0.3;
      return 0;
    }
    // 히트스톱: 선수 애니메이션·이동을 잠깐 멈춘다(카메라·이펙트는 계속)
    var frozen = v.hitstop > 0;
    if (frozen) v.hitstop -= dt0;
    var adt = frozen ? 0 : dt;
    ['me', 'op'].forEach(function (w) { var s = F[w]; if (s.t > 0) { s.t -= adt; if (s.t <= 0) s.cmd = null; } if (s.hurt > 0) s.hurt -= adt; });
    var lm = lunge(F.me), lo = lunge(F.op);
    var mx = cx - gap / 2 + lm, ox = cx + gap / 2 - lo;
    if (ox - mx < 0.46) { var mid = (ox + mx) / 2; mx = mid - 0.23; ox = mid + 0.23; }   // 충돌: 절대 겹치지 않음
    if (!frozen) {
      v.me.root.position.x += (mx - v.me.root.position.x) * Math.min(1, dt * 14);
      v.op.root.position.x += (ox - v.op.root.position.x) * Math.min(1, dt * 14);
    }
    function poseOf(s, isMe) {
      if (s.ko) return 'down';
      if (s.hurt > 0) return 'hit';
      if (s.stun) return 'stun';
      if (s.cmd === 'jab') return 'jab';
      if (s.cmd === 'hook') return 'hook';
      if (s.cmd === 'upper') return 'upper';
      if (s.cmd === 'cross' || s.cmd === 'straight' || s.cmd === 'counter') return 'cross';
      if (s.cmd === 'back') return 'back';
      if (s.cmd === 'step') return 'step';
      if (s.cmd === 'weave' || s.duck) return 'weave';
      if (s.guard || s.cmd === 'guard') return 'guard';
      if (!isMe && s.wind) return 'guard';
      return 'stance';
    }
    var fast = { jab: 1, cross: 1, hook: 1, upper: 1 };
    var pm = poseOf(F.me, true), po = poseOf(F.op, false);
    if (F.op.ko) pm = 'win'; if (F.me.ko) po = 'win';
    v.me.setPose(pm, fast[pm] ? 24 : 12); v.op.setPose(po, fast[po] ? 24 : 12);
    if (!frozen) { v.me.update(dt); v.op.update(dt); } else { v.me.fx(0); v.op.fx(0); }
    v.me.faceK = v.op.faceK = v.faceK == null ? 1 : v.faceK;
    faceCam(v.me, 1); faceCam(v.op, -1);
    // 심판: 선수들 맞은편(카메라 반대쪽)에서 거리를 두고 따라다닌다. 다운 때만 다가가 카운트.
    var rs = v.refS, down = F.me.ko ? v.me : F.op.ko ? v.op : null;
    var tx, tz;
    if (down) {
      var dside = down === v.me ? -1 : 1;
      tx = down.root.position.x + dside * 0.7; tz = FZ - 1.15;   // 쓰러진 선수 머리맡 뒤쪽(이긴 선수와 반대편)
      rs.count += dt0;
      v.ref.setPose(rs.count > 0.6 ? 'count' : 'point', 9);
    } else {
      // 평소엔 링 뒤 로프 가까이 물러나 있고, 두 선수 사이(화면상 겹침)를 피해 한쪽 옆으로 비켜 선다
      var gapX = Math.abs(v.op.root.position.x - v.me.root.position.x);
      if (rs.side == null) rs.side = 1;
      if (Math.abs(rs.x - cx) < 0.3 && gapX < 1.4) rs.side = rs.x < cx ? -1 : 1;
      tx = cx + rs.side * (gapX / 2 + 0.85) + Math.sin(t * 0.35) * 0.12; tz = -A + 0.42 + Math.sin(t * 0.27) * 0.06;
      // OTS 카메라: 두 선수 사이 한가운데 뒤에 서면 시선을 뺏는다 → 내 등 뒤 쪽 먼 로프 앞(화면에선 내 몸 뒤로 가려지는 자리)
      if ((c.k || 0) > 0.5 && c.op) {
        var mp = v.me.root.position, ddx = mp.x - c.op[0], ddz = mp.z - c.op[2];
        tz = -A + 0.45; tx = mp.x + ddx * (tz - mp.z) / (ddz || -1) + Math.sin(t * 0.35) * 0.06;   // 카메라→내 선수 직선의 먼 로프 쪽 연장선
      }
      tx = Math.max(-A + 0.4, Math.min(A - 0.4, tx));
      v.ref.setPose(Math.abs(tx - rs.x) > 0.08 ? 'walk' : 'ref', 8);
    }
    var rk = Math.min(1, dt * (down ? 2.2 : 1.6));
    rs.x += (tx - rs.x) * rk; rs.z += (tz - rs.z) * rk;
    v.ref.root.position.set(rs.x, 0, rs.z);
    var look = down ? Math.atan2(down.root.position.x - rs.x, down.root.position.z - rs.z) : Math.atan2(cx - rs.x, FZ - rs.z);
    v.ref.root.rotation.y += (look - v.ref.root.rotation.y) * Math.min(1, dt * 5);
    if (!lowQ) v.ref.update(dt);
    // 로프 장력: 선수가 로프 가까이 가면 그 변이 바깥으로 밀린다(스프링)
    v.ropes.forEach(function (rp) {
      var tgt = 0, u = rp.u;
      [v.me, v.op].forEach(function (H) {   // 심판은 뒤 로프 앞에 서 있을 뿐 로프를 밀지 않는다
        var p = H.root.position;
        var dOut = p.x * rp.out.x + p.z * rp.out.z;          // 바깥 방향 거리
        var near = dOut - (A - 0.55);
        if (near > 0) { tgt = Math.max(tgt, near * 0.5); u = 0.5 + (p.x * rp.side.x + p.z * rp.side.z) / (2 * A); }
      });
      rp.vel += ((tgt - rp.push) * 90 - rp.vel * 9) * dt0;
      rp.push += rp.vel * dt0;
      rp.u += (u - rp.u) * Math.min(1, dt0 * 8);
      rp.U.uPush.value = rp.push; rp.U.uPU.value = rp.u;
      rp.U.uSag.value = 0.035 + Math.sin(t * 1.3 + rp.out.x * 2) * 0.004;
    });
    // 이펙트
    if (v.impact.material.opacity > 0) {
      v.impact.userData.t += dt0;
      v.impact.scale.setScalar((1 + v.impact.userData.t * 9) * (v.impact.userData.k || 1));
      v.impact.material.opacity = Math.max(0, 0.95 - v.impact.userData.t * 4.5);
      v.impact.lookAt(v.camera.position);
      v.impactGlow.material.opacity = Math.max(0, v.impactGlow.material.opacity - dt0 * 5);
    }
    R3D.stepPoints(v.sparks, dt, 3); R3D.stepPoints(v.sweat, dt, 6);
    // 등장 조명
    var intro = v.intro > 0 ? Math.min(1, v.introT / v.intro) : 1;
    v.introT += dt0;
    if (v.keyLight) v.keyLight.intensity = v.keyI * (intro < 1 ? (intro > 0.55 ? 1 : 0.15) : 1);
    // 카메라: 두 선수를 잇는 축(x)에 거의 수직인 측면, 살짝 위에서. 선수는 카메라 쪽으로 몸을 틀어 둘 다 반측면 얼굴이 보인다.
    // 화면비마다 (거리, 시선 높이)를 풀어서: 머리 꼭대기 ≤ 화면 위 1/3 선(위 1/3은 2D 배경),
    // 링 앞단(에이프런·스커트 윗단) ≥ 화면 아래 끝, 두 선수 좌우 여백 확보 — 를 만족하는 가장 가까운 구도.
    var focusX = cx;
    if (c.koFocus && (F.me.ko || F.op.ko)) { var kh = c.koFocus === 'me' ? v.me : v.op; focusX = kh.root.position.x * 0.5 + cx * 0.5; }
    if (c.zoom > 0.05 && !c.koFocus) focusX += (c.zx - focusX) * Math.min(0.5, c.zoom * 0.45);   // 강타 줌은 맞은 자리 쪽으로
    c.x += (focusX - c.x) * Math.min(1, dt0 * 3);
    c.solveT = (c.solveT || 0) - dt0;
    if (c.solveT <= 0 || !c.sol) { c.sol = solveCam(v, c.x, v.me.root.position.x, v.op.root.position.x); c.solveT = 0.12; }
    var want = c.sol.d, wantY = c.sol.y;
    if (c.koFocus && (F.me.ko || F.op.ko)) want *= 0.95;
    want *= 1 - c.zoom * 0.14;
    c.zoom = Math.max(0, c.zoom - dt0 * 1.4);
    c.d += (want - c.d) * Math.min(1, dt0 * 2.4);
    c.ly = c.ly == null ? wantY : c.ly + (wantY - c.ly) * Math.min(1, dt0 * 2.4);
    // 셰이크: 트라우마² 크기의 매끈한 흔들림(사인 합) + 살짝 기울기. 약타는 잔떨림, 강타·KO 는 크게
    c.trauma = Math.max(0, c.trauma - dt0 * 1.5);
    var tr = c.trauma * c.trauma;
    var sx = tr * 0.12 * (Math.sin(t * 47.3) + 0.6 * Math.sin(t * 29.1 + 1.7)) / 1.6;
    var sy = tr * 0.1 * (Math.sin(t * 41.7 + 0.5) + 0.6 * Math.sin(t * 23.9 + 2.9)) / 1.6;
    camAt(v.camera, c.x + sx * 0.3, c.ly + sy * 0.3, c.d + (1 - intro) * 3);
    // 어깨 너머 로우 앵글(OTS): 내 선수 오른쪽 어깨 뒤·어깨보다 조금 낮은 곳에서 상대를 본다.
    // 인트로와 KO 때는 위의 측면 카메라(얼굴이 보이는 구도)로 돌아간다. k = OTS 섞는 정도
    var otsOn = v.camMode !== 'side' && intro >= 1 && !(F.me.ko || F.op.ko);
    c.k = c.k == null ? (otsOn ? 1 : 0) : c.k + ((otsOn ? 1 : 0) - c.k) * Math.min(1, dt0 * (otsOn ? 1.8 : 3.2));
    if (c.k > 0.002) {
      c.otsT = (c.otsT || 0) - dt0;
      if (c.otsT <= 0 || !c.ots) { c.ots = otsCam(v, v.me.root.position.x, v.op.root.position.x); c.otsT = 0.12; }
      var o = c.ots, zk = 1 - c.zoom * 0.1;
      if (!c.op) { c.op = o.p.slice(); c.oq = o.q.slice(); }
      for (var ii = 0; ii < 3; ii++) { c.op[ii] += (o.p[ii] - c.op[ii]) * Math.min(1, dt0 * 3); c.oq[ii] += (o.q[ii] - c.oq[ii]) * Math.min(1, dt0 * 3); }
      var sp = v.camera.position, sq = c.sq || (c.sq = [0, 0, 0]);
      sq[0] = c.x + sx * 0.3; sq[1] = c.ly + sy * 0.3; sq[2] = FZ;
      var k = c.k * c.k * (3 - 2 * c.k);
      // 강타 줌: 카메라를 목표 쪽으로 살짝 당긴다
      var px = c.op[0] + (c.oq[0] - c.op[0]) * (1 - zk), py = c.op[1] + (c.oq[1] - c.op[1]) * (1 - zk), pz = c.op[2] + (c.oq[2] - c.op[2]) * (1 - zk);
      sp.set(sp.x + (px - sp.x) * k, sp.y + (py - sp.y) * k, sp.z + (pz - sp.z) * k);
      v.camera.lookAt(sq[0] + (c.oq[0] - sq[0]) * k, sq[1] + (c.oq[1] - sq[1]) * k, sq[2] + (c.oq[2] - sq[2]) * k);
      var fov = 32 + (OTS_FOV - 32) * k;
      if (Math.abs(v.camera.fov - fov) > 0.01) { v.camera.fov = fov; v.camera.updateProjectionMatrix(); }
      v.camera.updateMatrixWorld(true);
    } else if (v.camera.fov !== 32) { v.camera.fov = 32; v.camera.updateProjectionMatrix(); }
    // 몸 방향: OTS 에선 나는 등·어깨 3/4 뒷측면, 상대는 카메라 정면 쪽
    var kk = c.k || 0;
    v.me.root.rotation.y = Math.PI / 2 - (TURN + (OTS_TURN_ME - TURN) * kk);
    v.op.root.rotation.y = -Math.PI / 2 + (TURN + (OTS_TURN_OP - TURN) * kk);
    v.faceK = 1 - kk;
    // 앞 로프가 화면 아래에서 선수 몸·글러브를 가리지 않게 OTS 땐 조금 투명하게
    if (v.ropeMats) v.ropeMats.forEach(function (rm) { var op = 1 - 0.45 * kk * rm.userData.front; if (rm.isShaderMaterial) { rm.visible = op > 0.8; return; } if (rm.opacity !== op) { rm.opacity = op; rm.transparent = op < 0.999; rm.depthWrite = op > 0.999; } });
    v.camera.position.x += sx; v.camera.position.y += sy;
    if (tr > 0.001) { v.camera.rotateZ(tr * 0.045 * Math.sin(t * 37.3 + 4.1)); v.camera.updateMatrixWorld(true); }
    // 녹화(리플레이용) · KO 0.5초 뒤 리플레이 시작
    v.rec.push(v, dt);
    if (v.koAt != null && !v.replayed && v.rec.now - v.koAt >= 0.5) startReplay(v);
  }
  /* 포즈 표의 몸통 비틀기(y)는 왼쪽 선수 기준 → 오른쪽 선수는 좌우를 뒤집어 같은 반측면이 되게 하고,
     둘 다 머리를 카메라 쪽으로 조금 더 돌려 얼굴(눈·입)이 보이게 한다. update() 뒤에 매 프레임 덧씌운다. */
  var MIRROR = { armL: 'armR', armR: 'armL', foreL: 'foreR', foreR: 'foreL', legL: 'legR', legR: 'legL', kneeL: 'kneeR', kneeR: 'kneeL', gloveL: 'gloveR', gloveR: 'gloveL' };
  var GUARD_LOW = { stance: 1, guard: 1, step: 1, back: 1, weave: 1 };

  /* ---------------- 타격 이펙트 ----------------
     불꽃(맞은 방향으로 튀는 방사형) · 땀방울(주먹 진행 방향으로 뿌려짐) · 충격파 링 · 섬광. 강타는 더 크게. */
  function spray(p, at, k, spd, dir, spread, up, life) {
    var u = p.userData, pos = p.geometry.attributes.position.array;
    for (var j = 0; j < k; j++) {
      var i = u.i; u.i = (u.i + 1) % u.n;
      pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z;
      var s = spd * (0.5 + Math.random() * 0.8);
      u.vel[i * 3] = dir * s + (Math.random() - 0.5) * spread;
      u.vel[i * 3 + 1] = (Math.random() - 0.3) * spread + (up || 0);
      u.vel[i * 3 + 2] = (Math.random() - 0.5) * spread * 1.2;
      u.life[i] = (life || 0.5) * (0.7 + Math.random() * 0.6);
    }
    p.geometry.attributes.position.needsUpdate = true;
  }
  function impactFx(v, at, dir, strong) {
    R3D.burst(v.sparks, at, strong ? 26 : 12, strong ? 2.6 : 1.7, 0.4, 0.3);
    spray(v.sparks, at, strong ? 14 : 6, strong ? 3.2 : 2.2, dir, 1.2, 0.2, 0.22);
    spray(v.sweat, at, strong ? 22 : 9, strong ? 2.1 : 1.4, dir, 1.1, 0.9, 0.65);
    v.impact.position.set(at.x, at.y, at.z + 0.1); v.impact.material.opacity = 0.95; v.impact.userData.t = 0; v.impact.userData.k = strong ? 1.5 : 1;
    v.impact.scale.setScalar(v.impact.userData.k);
    v.impactGlow.position.copy(v.impact.position); v.impactGlow.scale.setScalar(strong ? 1.05 : 0.6); v.impactGlow.material.opacity = strong ? 1 : 0.85;
  }

  /* ---------------- KO 리플레이 ----------------
     매 틱 세 사람의 자세(루트·몸통·정규화 본 쿼터니언)를 게임 시간과 함께 링 버퍼(3초)에 담는다.
     KO 0.5초 뒤, KO 1.5초 전 ~ 지금(2초)을 0.5배속으로, 다른 각도(앞쪽 낮은 카메라)에서 다시 튼다. 끝나면 실시간으로 이어진다. */
  var REC_N = 240, REC_SPAN = 3;
  function recorder() {
    return {
      now: 0, ev: [], frames: [], head: 0, len: 0,
      heroes: function (v) { return [v.me, v.op, v.ref]; },
      nodes: function (H) {
        if (!H._recN) { var hum = H.humanoid, l = []; Object.keys(hum.humanBones).forEach(function (k) { var n = hum.getNormalizedBoneNode(k); if (n) l.push(n); }); H._recN = l; }
        return H._recN;
      },
      push: function (v, gdt) {
        this.now += gdt;
        var hs = this.heroes(v), self = this, fr = this.frames[this.head];
        if (!fr) { fr = this.frames[this.head] = { t: 0, s: hs.map(function (H) { return new Float32Array(8 + self.nodes(H).length * 4); }) }; }
        fr.t = this.now;
        hs.forEach(function (H, hi) {
          var a = fr.s[hi], r = H.root, b = H.body, ns = self.nodes(H);
          a[0] = r.position.x; a[1] = r.position.z; a[2] = r.rotation.y; a[3] = b.position.y; a[4] = b.position.z; a[5] = b.rotation.x;
          var hip = H.humanoid.getNormalizedBoneNode('hips'); a[6] = hip ? hip.position.y : 0; a[7] = r.visible ? 1 : 0;
          for (var i = 0; i < ns.length; i++) ns[i].quaternion.toArray(a, 8 + i * 4);
        });
        this.head = (this.head + 1) % REC_N; this.len = Math.min(REC_N, this.len + 1);
        var t0 = this.now - REC_SPAN; this.ev = this.ev.filter(function (e) { return e.t >= t0; });
      },
      at: function (k) { return this.frames[(this.head - this.len + k + REC_N * 2) % REC_N]; },   // k=0 이 가장 오래된 프레임
      find: function (t) {   // t 이하인 마지막 프레임 번호
        var lo = 0, hi = this.len - 1;
        while (lo < hi) { var m = (lo + hi + 1) >> 1; if (this.at(m).t <= t) lo = m; else hi = m - 1; }
        return lo;
      }
    };
  }
  function startReplay(v) {
    var r = v.rec; if (r.len < 4) return;
    v.replayed = true;
    var t1 = r.now, t0 = Math.max(r.at(0).t, v.koAt - 1.5);
    var victim = v.fight.me.ko ? v.me : v.op;
    v.replay = { t: t0, t0: t0, t1: t1, speed: 0.5, victim: victim, ev: r.ev.filter(function (e) { return e.t >= t0 && e.t <= t1; }), fired: 0, k: 0 };
    [v.me, v.op, v.ref].forEach(function (H) { H.playback = true; });
    var host = v.host || (v.renderer && v.renderer.domElement && v.renderer.domElement.parentElement);
    if (host && host.appendChild) {
      var b = document.createElement('div');
      b.className = 'r3d-replay';
      b.textContent = 'REPLAY ×0.5';
      b.style.cssText = 'position:absolute;left:10px;top:10px;z-index:3;pointer-events:none;padding:3px 9px;border-radius:4px;font:800 12px/1.3 system-ui,sans-serif;letter-spacing:.12em;color:#fff;background:rgba(200,30,30,.82);box-shadow:0 1px 4px rgba(0,0,0,.4)';
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(b); v.replay.badge = b;
    }
  }
  function endReplay(v) {
    var rp = v.replay; v.replay = null;
    [v.me, v.op, v.ref].forEach(function (H) { H.playback = false; });
    if (rp && rp.badge && rp.badge.parentNode) rp.badge.parentNode.removeChild(rp.badge);
    v.camS.c2 = null;
  }
  function applySnap(v, k, a) {
    var r = v.rec, fa = r.at(k), fb = r.at(Math.min(r.len - 1, k + 1));
    var w = fb.t > fa.t ? Math.max(0, Math.min(1, (a - fa.t) / (fb.t - fa.t))) : 0;
    [v.me, v.op, v.ref].forEach(function (H, hi) {
      var A = fa.s[hi], B = fb.s[hi], ns = r.nodes(H), L = function (i) { return A[i] + (B[i] - A[i]) * w; };
      H.root.position.x = L(0); H.root.position.z = L(1); H.root.rotation.y = L(2);
      H.body.position.y = L(3); H.body.position.z = L(4); H.body.rotation.x = L(5);
      var hip = H.humanoid.getNormalizedBoneNode('hips'); if (hip) hip.position.y = L(6);
      H.root.visible = A[7] > 0.5;
      for (var i = 0; i < ns.length; i++) R3D.T().Quaternion.slerpFlat(ns[i].quaternion._qa || (ns[i].quaternion._qa = [0, 0, 0, 1]), 0, A, 8 + i * 4, B, 8 + i * 4, w), ns[i].quaternion.fromArray(ns[i].quaternion._qa);
    });
  }
  function replayTick(v, dt0, t) {
    var rp = v.replay, r = v.rec;
    rp.t += dt0 * rp.speed;
    if (rp.t >= rp.t1) { applySnap(v, r.find(rp.t1), rp.t1); endReplay(v); return; }
    applySnap(v, r.find(rp.t), rp.t);
    // 녹화된 타격 순간이 오면 이펙트·셰이크를 다시
    while (rp.fired < rp.ev.length && rp.ev[rp.fired].t <= rp.t) {
      var e = rp.ev[rp.fired++];
      impactFx(v, e.at, e.dir, e.strong); v.camS.trauma = Math.min(1, v.camS.trauma + (e.strong ? 0.5 : 0.25));
    }
    if (v.impact.material.opacity > 0) {
      v.impact.userData.t += dt0 * rp.speed;
      v.impact.scale.setScalar((1 + v.impact.userData.t * 9) * (v.impact.userData.k || 1));
      v.impact.material.opacity = Math.max(0, 0.95 - v.impact.userData.t * 4.5);
      v.impact.lookAt(v.camera.position);
      v.impactGlow.material.opacity = Math.max(0, v.impactGlow.material.opacity - dt0 * rp.speed * 5);
    }
    R3D.stepPoints(v.sparks, dt0 * rp.speed, 3); R3D.stepPoints(v.sweat, dt0 * rp.speed, 6);
    // 카메라: 맞은 선수 앞쪽 낮은 각도에서 천천히 돈다(실시간 측면 카메라와 다른 구도)
    var u = (rp.t - rp.t0) / Math.max(0.01, rp.t1 - rp.t0);
    var vx = rp.victim.root.position.x, mid = (v.me.root.position.x + v.op.root.position.x) / 2;
    var x = mid * 0.4 + vx * 0.6, ang = (rp.victim === v.op ? -1 : 1) * (0.62 - 0.3 * u);
    var d = 3.4 - 0.5 * u, ly = (R3D.HERO_H || 1.15) * 0.62, pitch = 0.16;
    v.camera.position.set(x - Math.sin(ang) * d * Math.cos(pitch), ly + d * Math.sin(pitch), FZ + Math.cos(ang) * d * Math.cos(pitch));
    v.camera.lookAt(x, ly, FZ);
    var c = v.camS; c.trauma = Math.max(0, c.trauma - dt0 * 1.5);
    var tr = c.trauma * c.trauma;
    v.camera.position.x += tr * 0.08 * Math.sin(t * 47.3); v.camera.position.y += tr * 0.07 * Math.sin(t * 41.7 + 0.5);
    v.camera.updateMatrixWorld(true);
  }

  function faceCam(H, side) {
    if (!H.j || H.downK > 0.3) return;
    H.mirror = side < 0;   // Mixamo 클립도 거울상으로(r3d-vrm.js applyAnim)
    var fk = H.faceK == null ? 1 : H.faceK;   // OTS 카메라에선 얼굴을 카메라로 돌리는 보정을 뺀다(나는 상대를 본다)
    H.faceAdd = [-0.14 * fk, -side * (side > 0 ? 0.57 : 0.34) * fk, -side * 0.12 * fk];   // 클립 위에 다시 얹는 얼굴·가슴 돌림
    if (side < 0 && H.cur && H.rest) {
      // 오른쪽 선수는 포즈 전체를 거울상으로: 좌우 관절을 맞바꾸고 y·z 회전 부호를 뒤집는다(앞손이 얼굴을 가리지 않게)
      for (var n in H.j) {
        var j = H.j[n], pn = MIRROR[n] || n, cp = H.cur[pn], r = H.rest[n];
        if (!j || !cp || !r) continue;
        j.rotation.set(r.x + cp[0], r.y - cp[1], r.z - cp[2]);
      }
    }
    // 포즈의 가슴·머리 비틀기가 얼굴을 카메라 반대로 돌리므로, 두 선수 모두 머리·가슴을 카메라 쪽으로 더 돌린다
    var hd = H.j.head, ch = H.j.chest;
    // 내 선수(왼쪽)는 카메라가 대각선 위에서 보는 쪽이라 더 돌린다(+13°). 턱을 살짝 들어 앞머리가 눈을 덮지 않게 한다.
    if (hd) { hd.rotation.y -= side * (side > 0 ? 0.57 : 0.34) * fk; hd.rotation.x -= 0.14 * fk; }
    if (ch) ch.rotation.y -= side * 0.12 * fk;
    // 가드(기본 자세·가드·스텝): 글러브를 턱 아래로 내려 눈 위를 가리지 않게
    if (GUARD_LOW[H.pose]) {
      ['armL', 'armR'].forEach(function (n) { var a = H.j[n]; if (a) a.rotation.x += 0.26; });
      ['foreL', 'foreR'].forEach(function (n) { var f = H.j[n]; if (f) f.rotation.x += 0.12; });
    }
  }
  var CAM_ANG = 0.1, CAM_PITCH = 0.44;  // 측면에서 6° 앞쪽, 25° 내려다봄(앞 로프가 선수 발 아래로 지나가게)
  function camAt(cam, x, ly, d) {
    cam.position.set(x - Math.sin(CAM_ANG) * d * Math.cos(CAM_PITCH), ly + d * Math.sin(CAM_PITCH), FZ + Math.cos(CAM_ANG) * d * Math.cos(CAM_PITCH));
    cam.lookAt(x, ly, FZ);
    cam.updateMatrixWorld(true);
  }
  /* OTS 구도 풀이: 카메라 = 내 선수 뒤(b)·관중석 쪽 옆(s)·높이 h, 시선 = 내 어깨 → 상대 가슴 사이(u).
     목표: 상대 전신이 오른쪽 가운데(머리 ≤ 타이머 아래 · 발 ≥ 아래 1/4 띠 위), 내 선수는 왼쪽 전경 35~40%,
     내 머리 꼭대기는 화면 위 끝 근처(살짝 잘려도 됨). 0.12초마다 격자로 찾는다(투영 몇 백 번). */
  var OTS_FOV = 50, OTS_TURN_ME = 0.2, OTS_TURN_OP = 0.42;
  var oc = null;
  /* 상대 글러브 = 파랑(청코너). 내 장갑이 푸른 계열이면 둘이 겹쳐 누가 누군지 안 읽히니 상대를 홍코너(차분한 빨강)로 */
  function oppGlove(col) {
    try {
      var T3 = T(), m = R3D.myLook(), g = (typeof gearById === 'function' && gearById(m.gear.glove)) || null;
      if (!g || !g.col) return col;
      var a = {}, b = {}; new T3.Color(g.col).getHSL(a); new T3.Color(col).getHSL(b);
      var blue = function (h) { return h.s > 0.25 && h.h > 0.5 && h.h < 0.72; };
      return blue(a) && blue(b) ? '#b8463a' : col;
    } catch (e) { return col; }
  }
  function otsCam(v, mx, ox) {
    var T3 = T();
    if (!scratch) { scratch = new T3.PerspectiveCamera(); P3 = new T3.Vector3(); }
    oc = oc || new T3.PerspectiveCamera();
    oc.fov = OTS_FOV; oc.aspect = v.camera.aspect || 1; oc.near = 0.1; oc.far = 80; oc.updateProjectionMatrix();
    if (!P3) P3 = new T3.Vector3();
    var HH = R3D.HERO_H || 1.45, best = null, bs = 1e9;
    for (var hi = 0; hi < 3; hi++) for (var b = 0.4; b <= 2.6; b += 0.15) for (var sd = 0.4; sd <= 2.6; sd += 0.15) for (var u = 0.45; u <= 0.9; u += 0.075) {
      var h = HH * (0.62 + 0.08 * hi);
      var px = mx - b, py = h, pz = FZ + sd;
      var qx = mx + (ox - mx) * u, qy = HH * (0.62 - 0.08 * u), qz = FZ;
      oc.position.set(px, py, pz); oc.lookAt(qx, qy, qz); oc.updateMatrixWorld(true);
      P3.set(ox, HH + 0.04, FZ).project(oc); var oh = P3.y, ohx = P3.x;
      P3.set(ox, 0, FZ).project(oc); var of = P3.y;
      P3.set(ox, HH * 0.55, FZ).project(oc); var ocx = P3.x;
      P3.set(mx, HH * 0.82, FZ).project(oc); var msx = P3.x, msz = P3.z;
      P3.set(mx, HH + 0.04, FZ).project(oc); var mh = P3.y;
      if (msz > 1 || msz < -1) continue;
      var sc = 0;
      sc += Math.max(0, oh - 0.68) * 12 + Math.max(0, -0.6 - of) * 12;     // 상대 전신: 머리는 타이머(캔버스 위 10%) 아래, 발은 로프 띠 위
      sc += Math.abs(ocx - 0.3) * 4;                                       // 상대는 오른쪽 가운데
      sc += Math.abs(msx + 0.52) * 3;                                      // 내 어깨는 왼쪽 전경(화면 왼쪽 35~40%)
      sc += Math.max(0, 0.9 - mh) * 7 + Math.max(0, mh - 1.12) * 3;       // 내 머리 꼭대기 = 위 끝 근처(살짝 잘려도 됨)
      sc += Math.max(0, 0.75 - (oh - of)) * 4;                             // 상대가 너무 작지 않게
      // 링 앞 로프(관중석 쪽 변 z = A, 맨 윗줄)가 화면 아래 1/4 띠에 사선으로 걸리는지
      var rp = 0;
      for (var rx = -A; rx <= A + 0.01; rx += A / 3) { P3.set(rx, ROPE_Y[2], A).project(oc); if (P3.z > -1 && P3.z < 1 && P3.y > -1 && P3.y < -0.5 && Math.abs(P3.x) < 1) rp++; }
      sc += rp >= 2 ? 0 : (2 - rp) * 1.1;
      sc += b * 0.12;
      if (sc < bs) { bs = sc; best = { p: [px, py, pz], q: [qx, qy, qz], s: sc }; }
    }
    return best;
  }
  var scratch = null, P3 = null;
  function ndcY(cam, x, y, z) { P3.set(x, y, z).project(cam); return P3.y; }
  function ndcX(cam, x, y, z) { P3.set(x, y, z).project(cam); return P3.x; }
  function solveCam(v, x, mx, ox) {
    var T3 = T();
    if (!scratch) { scratch = new T3.PerspectiveCamera(); P3 = new T3.Vector3(); }
    var cam = scratch; cam.fov = v.camera.fov; cam.aspect = v.camera.aspect || 1; cam.near = 0.1; cam.far = 80; cam.updateProjectionMatrix();
    var HEAD = (R3D.HERO_H || 1.14) - 0.01, TOP = 0.3, BOT = -0.97, SIDE = 0.86;
    var lo = Math.min(mx, ox) - 0.45, hi = Math.max(mx, ox) + 0.45;
    var best = null;
    for (var d = 3.8; d < 16; d *= 1.045) {
      // 머리 꼭대기가 TOP에 오는 시선 높이(시선을 올릴수록 장면은 아래로)
      var a = -1.5, b = 2.5;
      for (var k = 0; k < 14; k++) {
        var m = (a + b) / 2; camAt(cam, x, m, d);
        if (Math.max(ndcY(cam, mx, HEAD, FZ), ndcY(cam, ox, HEAD, FZ)) > TOP) a = m; else b = m;
      }
      camAt(cam, x, b, d);
      best = { d: d, y: b };
      var apron = ndcY(cam, x, -0.2, APR);                       // 링 앞단(에이프런 끝 바로 아래 = 스커트 윗단)
      var side = Math.max(Math.abs(ndcX(cam, lo, 0.6, FZ)), Math.abs(ndcX(cam, hi, 0.6, FZ)));
      if (apron >= BOT && side <= SIDE) break;
    }
    return best;
  }
})();
