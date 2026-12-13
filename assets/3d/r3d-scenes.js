/* R3D 씬 조립: 쇼케이스(캐릭터) · 경기장 3단계 · 체육관 · 야외(시간대/날씨) · 방 6단계 · 동네 지도 */
(function () {
  'use strict';
  var R3D = window.R3D;
  function T() { return R3D.T(); }
  function clone(g) { return g.scene.clone(true); }
  function crowdFill(q, base) { return base * (q === 'low' ? 0.35 : q === 'mid' ? 0.7 : 1); }

  /* ============================== 거리 매핑 (항목 6) ==============================
     엔진 거리 D(% 단위, 기본 36) → 화면 간격(캐릭터 키 H=1 배수).
     D=36(기본 스탠스) ≈ 2.8H, 잽 사거리 24 ≈ 1.05H(+런지로 닿음), 훅 18 ≈ 0.78H, 어퍼 13 ≈ 0.62H, 클린치 7 ≈ 0.48H.
     → 사거리 밖 펀치는 눈에 보이게 허공을 친다. 최소 간격 0.48H 라 몸이 겹치거나 통과하지 않는다. */
  var GAPK = [[0, 0.48], [7, 0.48], [13, 0.62], [18, 0.78], [24, 1.05], [30, 1.9], [36, 2.8], [50, 3.9], [70, 5.0]];
  R3D.gapOf = function (D) {
    for (var i = 1; i < GAPK.length; i++) {
      if (D <= GAPK[i][0]) { var a = GAPK[i - 1], b = GAPK[i]; return a[1] + (b[1] - a[1]) * (D - a[0]) / (b[0] - a[0]); }
    }
    return GAPK[GAPK.length - 1][1];
  };

  /* ============================== 쇼케이스 (로비·선수 탭·꾸미기) ============================== */
  R3D.buildShowcase = function (v, opt) {
    opt = opt || {};
    R3D.light(v, opt.preset || 'stage');
    return Promise.all([R3D.heroProto(), R3D.gltf('rooms').catch(function () { return null; })]).then(function (r) {
      var proto = r[0];
      var T3 = T();
      // 둥근 원목 받침 + 크림 링
      var base = new T3.Mesh(new T3.CylinderGeometry(0.62, 0.68, 0.1, 40), R3D.toon('#b98a5a'));
      base.position.y = -0.05; v.scene.add(base);
      var rim = new T3.Mesh(new T3.TorusGeometry(0.64, 0.02, 8, 48), R3D.toon('#f4e2c0'));
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.0; v.scene.add(rim);
      R3D.outline(base, '#5a3a26', 0.003);
      var me = R3D.myLook();
      var H = R3D.Hero(proto, { look: me.look, gear: me.gear, pose: opt.pose || 'stance' });
      H.root.rotation.y = opt.yaw == null ? -0.35 : opt.yaw;
      v.scene.add(H.root); v.hero = H;
      // 배경 원판(부드러운 노을빛)
      var bgm = new T3.Mesh(new T3.CircleGeometry(3, 40), new T3.MeshBasicMaterial({ map: R3D.soft(), color: '#ffd9a8', transparent: true, opacity: 0.6, depthWrite: false }));
      bgm.position.set(0, 0.7, -1.2); v.scene.add(bgm);
      v.camera.fov = 30; v.camera.updateProjectionMatrix();
      var orb = R3D.orbit(v, { target: new T3.Vector3(0, 0.52, 0), dist: opt.dist || 3.0, pitch: 0.16, yaw: 0, min: 1.8, max: 4.2, pmin: 0.02, pmax: 0.5, auto: opt.auto || 0 });
      v.update = function (dt) { H.update(dt); orb.tick(dt); };
      v.refresh = function () { var m = R3D.myLook(); H.set(m.look, m.gear); };
    });
  };

  /* ============================== 경기장 ==============================
     M.level 1~2 → local(학생·아마추어) / 3~5 → pro / 6~7 → world */
  R3D.arenaTier = function (level) { return level >= 6 ? 'world' : level >= 3 ? 'pro' : 'local'; };
  R3D.buildArena = function (v, tier, opt) {
    opt = opt || {};
    var T3 = T();
    var preset = tier === 'world' ? 'arenaWorld' : tier === 'pro' ? 'arenaPro' : 'arenaLocal';
    R3D.light(v, preset);
    v.tier = tier;
    return Promise.all([R3D.gltf('arena_' + tier), R3D.heroProto()]).then(function (r) {
      var g = r[0], proto = r[1];
      var env = clone(g); R3D.toonify(env); v.scene.add(env); v.env = env;
      var data = env.getObjectByName('arena_data');
      var seats = R3D.ud(data, 'seats') || [], spots = R3D.ud(data, 'spots') || [], lasers = R3D.ud(data, 'lasers') || [];
      var info = R3D.ud(data, 'info') || {};
      v.half = info.half || 3;
      // 관중
      var fill = tier === 'local' ? 0.75 : tier === 'pro' ? 0.85 : 0.95;
      var crowd = R3D.crowd(proto.crowd, seats, { fill: crowdFill(R3D.q, fill), amp: tier === 'world' ? 0.06 : 0.035, scale: 1.35, yoff: tier === 'local' ? 0.0 : 0 });
      v.scene.add(crowd); v.crowd = crowd;
      // 스폿 빔 + 실제 스폿 조명(품질 high만 1~2개)
      v.beams = [];
      spots.forEach(function (s, i) {
        var from = R3D.vec(s.p), to = new T3.Vector3((i % 2 ? 0.8 : -0.8), 0, (i % 3 - 1) * 0.6);
        var b = R3D.beam(from, to, s.c, tier === 'world' ? 1.6 : 1.3, tier === 'world' ? 0.1 : 0.085);
        v.scene.add(b); v.beams.push(b);
      });
      // 링 위 따뜻한 키 라이트(빔 방향) — 툰이 또렷해지도록
      v.keyI = tier === 'local' ? 14 : tier === 'pro' ? 24 : 20;
      var key = new T3.SpotLight(tier === 'local' ? '#fff0d6' : '#ffe6c0', v.keyI, 30, 0.6, 0.5, 1.2);
      key.position.set(0, 9, 3); key.target.position.set(0, 0.5, 0);
      v.scene.add(key); v.scene.add(key.target); v.keyLight = key;
      // 레이저 (world)
      v.lasers = [];
      if (tier === 'world') {
        lasers.forEach(function (L, i) {
          var g2 = new T3.CylinderGeometry(0.02, 0.02, 40, 4, 1, true); g2.translate(0, -20, 0);
          var m = new T3.Mesh(g2, new T3.MeshBasicMaterial({ color: L.c, transparent: true, opacity: 0.0, blending: T3.AdditiveBlending, depthWrite: false, fog: false }));
          m.position.copy(R3D.vec(L.p)); m.userData.ph = i * 0.8; v.scene.add(m); v.lasers.push(m);
        });
      }
      // 링 연기 (pro / world)
      v.smoke = [];
      if (tier !== 'local' && R3D.q !== 'low') {
        for (var i = 0; i < (tier === 'world' ? 10 : 6); i++) {
          var sp = new T3.Sprite(new T3.SpriteMaterial({ map: R3D.soft(), color: tier === 'world' ? '#ffc8b0' : '#f0d6c0', transparent: true, opacity: 0.12, depthWrite: false }));
          var a = i / 6 * Math.PI * 2;
          sp.position.set(Math.cos(a) * (v.half + 1.5), 0.3 + (i % 3) * 0.3, Math.sin(a) * (v.half + 1.5));
          sp.scale.set(4, 2.2, 1); sp.userData.a = a; v.scene.add(sp); v.smoke.push(sp);
        }
      }
      // 카메라 플래시 (pro: 조금 / world: 많이)
      v.flash = null;
      if (tier !== 'local') {
        var n = tier === 'world' ? 260 : 80;
        var pts = R3D.points(n, '#fff6e0', tier === 'world' ? 0.5 : 0.35);
        v.scene.add(pts); v.flash = pts;
      }
      // 타격 불꽃 · 땀
      v.sparks = R3D.points(80, '#ffd890', 0.09); v.scene.add(v.sparks);
      v.sweat = R3D.points(60, '#e8f4ff', 0.04, false); v.scene.add(v.sweat);
      // 선수 · 심판 · 코너 · 닥터 · 라운드 카드 요원(성인 대회만, 단정한 스태프 복장)
      var me = R3D.myLook();
      var oppL = opt.opp || R3D.lookFor(opt.oppName || '상대', tier === 'world' ? 4 : tier === 'pro' ? 2 : 0);
      v.me = R3D.Hero(proto, { look: me.look, gear: me.gear, pose: 'stance', headgear: !!opt.headgear });
      v.op = R3D.Hero(proto, { look: oppL.look, gear: oppL.gear, pose: 'stance', headgear: !!opt.headgear, gloveCol: opt.oppGlove || '#3b67b0', trunk: '#2d3e6e', trunkBand: '#f4ead6' });
      v.me.root.rotation.y = Math.PI / 2; v.op.root.rotation.y = -Math.PI / 2;
      v.scene.add(v.me.root); v.scene.add(v.op.root);
      v.ref = R3D.Hero(proto, { look: { skin: 1, hair: 0, eyes: 1 }, gear: { hair: 'hair0' }, top: 'shirt', shirt: '#f4f1e8', trunk: '#2b2630', noGloves: true, pose: 'idle', noAura: true });
      v.ref.root.position.set(0, 0, -v.half + 0.7); v.scene.add(v.ref.root);
      var cornerY = 0;
      v.npcs = [];
      [[-1, '#c9473a'], [1, '#3b67b0']].forEach(function (c, i) {
        var n = R3D.Hero(proto, { look: { skin: (i + 1) % 3, hair: i * 2, eyes: 1 }, gear: { hair: 'hair' + (i * 2) }, top: 'hood', robeCol: c[1], robeAcc: '#f4ead6', trunk: '#2b2630', noGloves: true, cap: true, capCol: c[1], pose: 'clap', noAura: true });
        n.root.position.set(c[0] * (v.half + 0.75), -(info.floor ? -info.floor : 0.55), v.half + 0.6);
        n.root.rotation.y = c[0] < 0 ? 0.6 : -0.6; v.scene.add(n.root); v.npcs.push(n);
      });
      if (tier !== 'local') {
        var doc = R3D.Hero(proto, { look: { skin: 0, hair: 3, eyes: 0 }, gear: { hair: 'hair3' }, top: 'shirt', shirt: '#fbf6ee', trunk: '#6a5a50', noGloves: true, pose: 'idle', noAura: true });
        doc.root.position.set(-(v.half + 1.6), (info.floor || -0.6), -(v.half + 1.2)); doc.root.rotation.y = 0.7; v.scene.add(doc.root); v.npcs.push(doc);
        var cg = R3D.Hero(proto, { look: { skin: 1, hair: 3, eyes: 0 }, gear: { hair: 'hair3' }, top: 'hood', robeCol: '#5a2a32', robeAcc: '#e9c15c', trunk: '#3a2a30', noGloves: true, pose: 'idle', noAura: true });
        cg.root.position.set(v.half + 1.4, (info.floor || -0.6), -(v.half + 1.0)); cg.root.rotation.y = -0.7;
        cg.show('card', true); v.scene.add(cg.root); v.npcs.push(cg); v.cardGirl = cg;
      }
      // 벨트 (world: 단상 위)
      var bs = env.getObjectByName('belt_stand');
      if (bs) {
        var belt = proto.hero.getObjectByName('belt').clone(true);
        belt.visible = true; belt.position.copy(bs.position); belt.position.y += 0.18; belt.rotation.y = 0.5;
        v.scene.add(belt); v.belt = belt;
      }
      // 카메라
      v.camera.fov = 38; v.camera.near = 0.1; v.camera.far = tier === 'world' ? 200 : 90; v.camera.updateProjectionMatrix();
      v.camS = { x: 0, d: 4.6, y: 1.25, shake: 0 };
      v.intro = tier === 'world' ? 2.4 : tier === 'pro' ? 1.2 : 0;  // 암전 → 점등
      v.introT = 0;
      v.fight = arenaFight(v);
      v.update = function (dt, t) { arenaTick(v, dt, t); };
      v.onQuality = function (q) { if (v.smoke) v.smoke.forEach(function (s) { s.visible = q !== 'low'; }); };
      // 대회 이름 LED
      if (opt.title) {
        ['led_0', 'led_1', 'led_2', 'led_3', 'led_wall', 'bigscreen_0', 'bigscreen_1', 'bigscreen_2', 'bigscreen_3', 'banner_main'].forEach(function (n) { R3D.setSign(env, n, opt.title); });
      }
    });
  };
  function arenaFight(v) {
    return {
      D: 36, mid: 50, me: { cmd: null, t: 0, hurt: 0, ko: 0, guard: 0, duck: 0 }, op: { cmd: null, t: 0, hurt: 0, ko: 0, guard: 0, duck: 0 },
      act: function (who, cmd, ms) { var s = this[who]; s.cmd = cmd; s.t = (ms || 300) / 1000; },
      hit: function (who, strong) {
        var s = this[who]; s.hurt = strong ? 0.45 : 0.3;
        var H = who === 'me' ? v.me : v.op; H.flash = 0.25; H.mouth = 0.4;
        var P = H.root.position;
        var at = { x: P.x + (who === 'me' ? 0.1 : -0.1), y: 0.78, z: P.z };
        R3D.burst(v.sparks, at, strong ? 26 : 14, strong ? 2.6 : 1.8, 0.4, 0.35);
        R3D.burst(v.sweat, at, strong ? 14 : 6, 1.2, 0.6, 0.6);
        v.camS.shake = Math.max(v.camS.shake, strong ? 0.12 : 0.05);
        if (v.flash) for (var i = 0; i < (strong ? 30 : 10); i++) flashOne(v);
      },
      ko: function (who) { this[who].ko = 1; v.camS.shake = 0.2; if (v.flash) for (var i = 0; i < 60; i++) flashOne(v); }
    };
  }
  function flashOne(v) {
    var seats = v.crowd ? v.crowd.count : 0;
    if (!seats) return;
    var m = new (T().Matrix4)(); var p = new (T().Vector3)();
    v.crowd.getMatrixAt(Math.floor(Math.random() * seats), m); p.setFromMatrixPosition(m); p.y += 0.7;
    R3D.burst(v.flash, p, 1, 0.01, 0, 0.12 + Math.random() * 0.1);
  }
  function arenaTick(v, dt, t) {
    var T3 = T(), F = v.fight;
    // 엔진 상태 읽기 (V96 실시간 경기)
    var R = window.V96 && V96.R;
    if (R && R.me && R.op) {
      F.D = Math.max(0, R.op.x - R.me.x); F.mid = (R.op.x + R.me.x) / 2;
      F.me.guard = R.me.guard ? 1 : 0; F.op.guard = R.op.guardT > R.w ? 1 : 0;
      F.me.duck = (V96.duckOn || R.me.weaveT > R.w) ? 1 : 0;
      F.me.stun = R.me.stunT > R.w; F.op.stun = R.op.stunT > R.w;
      F.op.wind = R.op.windup ? R.op.windup.cmd : null;
    } else if (F.demo) { F.demo(dt, t); }
    var gap = R3D.gapOf(F.D);
    var lim = v.half - 0.4;
    var cx = (F.mid - 50) * 0.04;
    cx = Math.max(-lim + gap / 2, Math.min(lim - gap / 2, cx));
    // 펀치 런지: 사거리 밖이면 0.35만 나가고 허공을 친다, 안이면 접촉 지점까지만
    function lunge(s) {
      if (!s.cmd || s.t <= 0) return 0;
      if (s.cmd === 'jab' || s.cmd === 'hook' || s.cmd === 'upper' || s.cmd === 'cross' || s.cmd === 'straight') {
        return Math.max(0, Math.min(0.35, gap - 0.62));
      }
      if (s.cmd === 'step') return 0.3;
      if (s.cmd === 'back') return -0.3;
      return 0;
    }
    ['me', 'op'].forEach(function (w) { var s = F[w]; if (s.t > 0) { s.t -= dt; if (s.t <= 0) s.cmd = null; } if (s.hurt > 0) s.hurt -= dt; });
    var lm = lunge(F.me), lo = lunge(F.op);
    var mx = cx - gap / 2 + lm, ox = cx + gap / 2 - lo;
    if (ox - mx < 0.46) { var mid = (ox + mx) / 2; mx = mid - 0.23; ox = mid + 0.23; }  // 충돌: 절대 겹치지 않음
    v.me.root.position.x += (mx - v.me.root.position.x) * Math.min(1, dt * 14);
    v.op.root.position.x += (ox - v.op.root.position.x) * Math.min(1, dt * 14);
    function poseOf(s, H, isMe) {
      if (s.ko) return 'down';
      if (s.hurt > 0) return 'hit';
      if (s.stun) return 'stun';
      if (s.cmd === 'jab') return 'jab';
      if (s.cmd === 'hook') return 'hook';
      if (s.cmd === 'upper') return 'upper';
      if (s.cmd === 'cross' || s.cmd === 'straight' || s.cmd === 'counter') return 'cross';
      if (s.cmd === 'weave' || s.duck) return 'weave';
      if (s.guard || s.cmd === 'guard') return 'guard';
      if (!isMe && s.wind) return 'guard';
      return 'stance';
    }
    var pm = poseOf(F.me, v.me, true), po = poseOf(F.op, v.op, false);
    v.me.setPose(pm, pm === 'jab' || pm === 'cross' || pm === 'hook' || pm === 'upper' ? 22 : 12);
    v.op.setPose(po, po === 'jab' || po === 'cross' || po === 'hook' || po === 'upper' ? 22 : 12);
    if (F.me.ko && v.win === undefined) { v.op.setPose('win'); }
    if (F.op.ko) { v.me.setPose('win'); }
    v.me.update(dt); v.op.update(dt); if (v.ref) v.ref.update(dt);
    v.npcs.forEach(function (n) { n.update(dt); });
    // 심판: 두 선수 사이 뒤쪽을 따라다닌다
    if (v.ref) { v.ref.root.position.x += (cx - v.ref.root.position.x) * dt * 2; v.ref.root.rotation.y = 0; }
    // 군중·빔·레이저·연기·플래시
    if (v.crowd) v.crowd.userData.uni.uT.value = t;
    var intro = v.intro > 0 ? Math.min(1, v.introT / v.intro) : 1;
    v.introT += dt;
    if (v.lights) { var p = R3D.PRESETS[v.preset]; v.lights.hemi.intensity = p.hemi * (0.15 + 0.85 * intro); }
    if (v.keyLight) v.keyLight.intensity = v.keyI * (intro < 1 ? (intro > 0.6 ? 1 : 0.2) : 1);
    v.beams.forEach(function (b, i) {
      b.material.opacity = (v.tier === 'world' ? 0.1 : 0.085) * (intro >= 1 ? 1 : (intro > 0.55 + i * 0.03 ? 1 : 0)) * (0.85 + 0.15 * Math.sin(t * 2 + i));
      if (v.tier !== 'local') b.rotation.z = Math.sin(t * 0.6 + i) * 0.05;
    });
    v.lasers.forEach(function (L, i) {
      L.material.opacity = intro >= 1 ? 0.35 + 0.25 * Math.sin(t * 3 + i) : 0;
      L.rotation.z = Math.sin(t * 0.7 + L.userData.ph) * 0.9; L.rotation.x = Math.cos(t * 0.5 + L.userData.ph) * 0.6;
    });
    v.smoke.forEach(function (s, i) { s.userData.a += dt * 0.05; s.position.x = Math.cos(s.userData.a) * (v.half + 1.5); s.position.z = Math.sin(s.userData.a) * (v.half + 1.5); s.material.opacity = 0.1 + 0.04 * Math.sin(t + i); });
    if (v.flash) {
      if (Math.random() < dt * (v.tier === 'world' ? 30 : 6)) flashOne(v);
      R3D.stepPoints(v.flash, dt, 0);
    }
    R3D.stepPoints(v.sparks, dt, 3); R3D.stepPoints(v.sweat, dt, 6);
    if (v.belt) v.belt.rotation.y += dt * 0.6;
    // 카메라: 두 선수 중점을 따라가고, 간격이 벌어지면 줌 아웃. 화면 비율(세로 폰)에 맞춰 둘 다 들어오게.
    var c = v.camS;
    var aspect = Math.max(0.4, v.camera.aspect || 1.5);
    var tanH = Math.tan(v.camera.fov * Math.PI / 360) * aspect;
    var ang = 0.42;                                   // 3/4 측면 (정측면보다 거리감이 잘 보인다)
    var span = gap * Math.cos(ang) / 2 + 0.5;
    var want = Math.max(aspect < 1.4 ? 5.4 : 4.2, span / tanH + gap * Math.sin(ang) * 0.5);   // 폰(링 칸이 정사각형에 가까움): 붙어 있어도 관중·무대가 보이게
    if (F.me.ko || F.op.ko) want *= 0.85;
    c.d += (want - c.d) * Math.min(1, dt * 2.2); c.x += (cx - c.x) * Math.min(1, dt * 3);
    c.shake = Math.max(0, c.shake - dt * 0.6);
    var sx = (Math.random() - 0.5) * c.shake, sy = (Math.random() - 0.5) * c.shake;
    var introPull = (1 - intro) * 5;
    var dd = c.d + introPull;
    v.camera.position.set(c.x - Math.sin(ang) * dd + sx, 1.7 + dd * 0.2 + sy, Math.cos(ang) * dd);
    v.camera.lookAt(c.x, 0.6, 0);
  }

  /* ============================== 체육관 ============================== */
  R3D.buildGym = function (v, kind, opt) {
    opt = opt || {};
    R3D.light(v, kind === 'old' ? 'gymOld' : 'gymPro');
    return Promise.all([R3D.gltf('gym_' + kind), R3D.heroProto()]).then(function (r) {
      var T3 = T();
      var env = clone(r[0]); R3D.toonify(env); v.scene.add(env); v.env = env; v.gymKind = kind;
      var data = env.getObjectByName('gym_data');
      var zones = R3D.ud(data, 'zones') || {};
      v.zones = zones;
      var proto = r[1];
      var me = R3D.myLook();
      v.me = R3D.Hero(proto, { look: me.look, gear: me.gear, pose: 'stance' });
      v.scene.add(v.me.root);
      var coachCol = kind === 'old' ? '#5a3a2a' : '#2d3e6e';
      v.coach = R3D.Hero(proto, { look: { skin: 1, hair: 1, eyes: 1 }, gear: { hair: 'hair1' }, top: 'hood', robeCol: kind === 'old' ? '#5a3a2a' : '#2d3e6e', robeAcc: '#e9c15c', trunk: '#3a2a26', cap: true, capCol: kind === 'old' ? '#6b3a26' : '#2d3e6e', noGloves: true, pose: 'cross_arms', noAura: true });
      v.coach.robeCol = coachCol;
      v.scene.add(v.coach.root);
      // 땀·먼지 입자
      v.dust = R3D.points(50, '#ffe2b0', 0.035); v.scene.add(v.dust);
      v.sparks = R3D.points(40, '#ffd890', 0.07); v.scene.add(v.sparks);
      // 노을빛 창 빛줄기
      var wins = kind === 'old' ? 4 : 3;
      for (var i = 0; i < wins; i++) {
        var b = R3D.beam(new T3.Vector3(-6 + i * 4, 3.3, -5.8), new T3.Vector3(-5 + i * 4, 0, -1.5), kind === 'old' ? '#ffb877' : '#ffe0b0', 1.4, kind === 'old' ? 0.08 : 0.05);
        v.scene.add(b);
      }
      v.camera.fov = 42; v.camera.updateProjectionMatrix();
      v.zone = null; v.camT = null;
      v.setZone = function (z, act) { gymZone(v, z, act); };
      v.setZone(opt.zone || 'coach', opt.act);
      v.update = function (dt, t) {
        v.me.update(dt); v.coach.update(dt);
        if (Math.random() < dt * 6) R3D.burst(v.dust, { x: (Math.random() - 0.5) * 12, y: 0.5 + Math.random() * 2.5, z: (Math.random() - 0.5) * 8 }, 1, 0.05, 0.02, 4);
        R3D.stepPoints(v.dust, dt, -0.01); R3D.stepPoints(v.sparks, dt, 3);
        if (v.act === 'bag' && v.bagT !== undefined) {
          v.bagT -= dt;
          if (v.bagT <= 0) {
            v.bagT = 0.42; v.punchI = (v.punchI || 0) + 1;
            v.me.setPose(v.punchI % 3 === 2 ? 'hook' : v.punchI % 2 ? 'jab' : 'cross', 22);
            setTimeout(function () { if (v.me) v.me.setPose('stance', 12); }, 180);
            if (v.bag) { v.bagSw = 0.22; R3D.burst(v.sparks, v.bag.position.clone().setY(1.1), 6, 1.2, 0.3, 0.25); }
          }
        }
        if (v.bag && v.bagSw) { v.bagSw *= Math.pow(0.04, dt); v.bag.rotation.z = Math.sin(t * 9) * v.bagSw; }
        if (v.camT) {
          var kf = R3D.fitK(v);
          v._cp = v._cp || new T3.Vector3();
          v._cp.copy(v.camT.p).sub(v.camT.l).multiplyScalar(kf).add(v.camT.l);
          v.camera.position.lerp(v._cp, Math.min(1, dt * 2.5));
          v.camL.lerp(v.camT.l, Math.min(1, dt * 2.5)); v.camera.lookAt(v.camL);
        }
      };
    });
  };
  function gymZone(v, z, act) {
    var T3 = T();
    v.zone = z; v.act = act || null;
    var Zs = v.zones;
    var npc = Zs.coach ? R3D.vec(Zs.coach.npc) : new T3.Vector3();
    var V3 = function (x, y, zz) { return new T3.Vector3(x, y, zz); };
    var cam, look;
    v.coach.root.position.copy(npc); v.coach.root.rotation.y = 0; v.coach.setPose('cross_arms');
    v.coach.set(v.coach.look, v.coach.gear, { top: 'hood', robeCol: v.coach.robeCol, cap: true, capCol: v.coach.robeCol, noGloves: true, noAura: true });
    if (z === 'coach' || !Zs[z]) {
      // 코치석: 책상 뒤 코치, 책상 앞에 선 나. 열린 앞쪽에서 비스듬히.
      v.me.root.position.set(npc.x - 1.55, 0, npc.z + 1.3); v.me.root.rotation.y = 2.2; v.me.setPose('idle');
      v.coach.setPose(act === 'talk' ? 'point' : 'cross_arms'); v.coach.root.rotation.y = -0.5;
      look = V3(npc.x - 0.8, 0.8, npc.z + 0.7); cam = V3(npc.x - 1.9, 1.65, npc.z + 4.9);
    } else if (z === 'bag') {
      var bag = R3D.vec(Zs.bag.bag);
      if (v.gymKind === 'pro') bag.z = 1.0;   // 프로 체육관은 두 줄: 방 안쪽 줄을 써야 앞이 안 가린다
      v.me.root.position.set(bag.x + 0.72, 0, bag.z); v.me.root.rotation.y = -Math.PI / 2; v.me.setPose('stance');
      v.bag = findBag(v, bag); v.bagT = act === 'bag' ? 0.3 : undefined; v.act = act === 'bag' ? 'bag' : null;
      // 샌드백 줄은 거울 벽 쪽에 붙어 있다 → 방 안쪽에서 거울을 등지게 찍는다
      v.coach.root.position.set(bag.x + 1.8, 0, bag.z + 1.0); v.coach.root.rotation.y = -2.3; v.coach.setPose('cross_arms');
      look = V3(bag.x + 0.6, 0.85, bag.z + 0.2); cam = V3(bag.x + 2.9, 1.9, bag.z - 3.9);
    } else if (z === 'ring') {
      v.me.root.position.set(-0.7, 0, 0); v.me.root.rotation.y = Math.PI / 2; v.me.setPose(act === 'rope' ? 'rope' : 'stance');
      if (act === 'mitt' || act === 'spar') {
        v.coach.root.position.set(0.7, 0, 0); v.coach.root.rotation.y = -Math.PI / 2;
        v.coach.set(v.coach.look, v.coach.gear, { top: 'hood', robeCol: v.coach.robeCol, cap: !act || act === 'mitt', capCol: v.coach.robeCol, mitts: act === 'mitt', headgear: act === 'spar', noAura: true });
        v.coach.setPose(act === 'mitt' ? 'mitt' : 'guard');
      }
      look = V3(0, 0.7, 0); cam = V3(-1.2, 2.0, 5.6);
    } else if (z === 'locker') {
      var c = R3D.vec(Zs.locker.c);
      v.me.root.position.set(c.x, 0, c.z + 0.35); v.me.root.rotation.y = 0.2; v.me.setPose('sit');
      look = V3(c.x, 0.7, c.z); cam = V3(c.x - 1.8, 1.5, c.z + 3.4);
    } else {
      var l = R3D.vec(Zs.lobby.c);
      v.me.root.position.set(l.x, 0, l.z + 1.0); v.me.root.rotation.y = 0.2; v.me.setPose('wave');
      look = V3(l.x - 1.0, 0.9, l.z - 0.5); cam = V3(l.x + 1.5, 1.7, l.z + 4.6);
    }
    v.camT = { p: cam, l: look };
    if (!v.camL) { v.camL = look.clone(); v.camera.position.copy(cam); v.camera.lookAt(v.camL); }
  }
  function findBag(v, at) {
    // 정적 메시에 합쳐진 샌드백 대신, 그 자리에 흔들리는 샌드백을 하나 더 세운다(원본은 가려진다)
    if (v._bag) return v._bag;
    var T3 = T();
    var g = new T3.Group();
    var body = new T3.Mesh(new T3.CylinderGeometry(0.245, 0.245, 1.21, 14), R3D.toon('#a4442f'));
    body.position.y = -0.62; g.add(body);
    var tape = new T3.Mesh(new T3.CylinderGeometry(0.25, 0.25, 0.08, 14), R3D.toon('#e8dcc0')); tape.position.y = -0.95; g.add(tape);
    R3D.outline(g, '#3b2418', 0.003);
    g.position.set(at.x, 1.75, at.z); v.scene.add(g); v._bag = g;
    return g;
  }

  /* ============================== 야외 (훈련·일상) ==============================
     kind: river / street / track   tod: morning / day / evening / night / dawn   weather: clear / rain */
  R3D.buildOutdoor = function (v, kind, opt) {
    opt = opt || {};
    return Promise.all([R3D.gltf('out_' + kind), R3D.heroProto()]).then(function (r) {
      var T3 = T();
      var env = clone(r[0]); R3D.toonify(env); v.scene.add(env); v.env = env;
      var data = env.getObjectByName('out_data'); v.kind = kind;
      v.path = (R3D.ud(data, 'path') || []).map(R3D.vec);
      v.lampPos = (R3D.ud(data, 'lamps') || []).map(R3D.vec);
      var me = R3D.myLook();
      v.me = R3D.Hero(r[1].hero ? r[1] : r[1], { look: me.look, gear: me.gear, pose: opt.pose || 'run' });
      v.scene.add(v.me.root);
      v.rain = R3D.points(R3D.q === 'low' ? 300 : 900, '#cfe0f0', 0.05, false); v.rain.visible = false; v.scene.add(v.rain);
      v.lampLights = [];
      v.u = kind === 'river' ? 0.35 : 0.2;
      v.camera.fov = 45; v.camera.far = 220; v.camera.updateProjectionMatrix();
      v.setTime = function (tod, weather) { outdoorTime(v, tod, weather); };
      v.setTime(opt.tod || 'evening', opt.weather || 'clear');
      v.update = function (dt, t) { outdoorTick(v, dt, t); };
    });
  };
  function outdoorTime(v, tod, weather) {
    var preset = weather === 'rain' ? 'rain' : tod;
    R3D.light(v, preset);
    v.tod = tod; v.weather = weather;
    var night = tod === 'night' || weather === 'rain' ? 1 : tod === 'evening' ? 0.55 : tod === 'dawn' ? 0.4 : 0;
    R3D.setNight(v.env, night);
    v.rain.visible = weather === 'rain';
    if (weather === 'rain') {
      var pos = v.rain.geometry.attributes.position.array, u = v.rain.userData;
      for (var i = 0; i < u.n; i++) { u.life[i] = 0; pos[i * 3 + 1] = -999; }
    }
    // 가로등 불빛(밤·비·새벽): 품질에 따라 2~4개만 실제 PointLight
    v.lampLights.forEach(function (l) { v.scene.remove(l); }); v.lampLights = [];
    if (night > 0.3) {
      var T3 = T();
      var n = R3D.q === 'low' ? 0 : R3D.q === 'mid' ? 2 : 4;
      for (var k = 0; k < n; k++) {
        var pl = new T3.PointLight('#ffcf8a', 6 * night, 9, 1.6); v.scene.add(pl); v.lampLights.push(pl);
      }
      v.glows = v.glows || [];
      if (!v.glows.length) v.lampPos.forEach(function (p) {
        var s = new T3.Sprite(new T3.SpriteMaterial({ map: R3D.soft(), color: '#ffcf8a', transparent: true, opacity: 0.0, blending: T3.AdditiveBlending, depthWrite: false }));
        s.position.copy(p); s.scale.set(1.6, 1.6, 1); v.scene.add(s); v.glows.push(s);
      });
    }
    (v.glows || []).forEach(function (s) { s.material.opacity = night > 0.3 ? 0.55 * night : 0; });
  }
  function outdoorTick(v, dt, t) {
    var T3 = T();
    if (v.path.length > 1) {
      var spd = v.me.pose === 'run' ? 0.9 : v.me.pose === 'walk' ? 0.45 : 0;
      v.u += dt * spd / 4;
      var L = v.path.length - 1, f = (v.u % 1) * L, i = Math.floor(f), k = f - i;
      var a = v.path[i], b = v.path[Math.min(L, i + 1)];
      var p = new T3.Vector3().lerpVectors(a, b, k);
      v.me.root.position.copy(p);
      v.me.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      // 카메라: 옆에서 따라가는 로드워크 숏 (강·운동장 쪽 풍경이 뒤에 깔리게)
      var side = new T3.Vector3(b.z - a.z, 0, -(b.x - a.x)).normalize();
      var dir = new T3.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
      var cp, look = p.clone().add(new T3.Vector3(0, 0.85, 0));
      var portrait = (v.camera.aspect || 1.5) < 0.9;
      if (portrait) {
        // 세로 화면: 뒤 대각선에서 쫓아가는 체이스 숏 — 길이 화면 안쪽으로 뻗어 깊이감이 산다
        var sd = v.kind === 'street' ? 1 : v.kind === 'river' ? -1 : (p.x * side.x + p.z * side.z > 0 ? 1 : -1);
        // 앞에서 뒷걸음질치며 찍는 트래킹 숏: 얼굴이 보이고, 지나온 길이 뒤로 깊게 깔린다
        var pk = Math.min(1.5, Math.max(1, 0.62 / (v.camera.aspect || 0.6)));   // 길쭉한 폰일수록 조금 더 물러선다
        cp = p.clone().addScaledVector(dir, 3.6 * pk).addScaledVector(side, sd * 1.4 * pk).add(new T3.Vector3(0, 1.45 + 0.4 * pk, 0));
        look.addScaledVector(dir, -1.6).y += 0.15;
      } else {
        if (v.kind === 'track') { cp = p.clone().multiplyScalar(1.32).add(new T3.Vector3(0, 1.9, 0)); }
        else cp = p.clone().addScaledVector(side, v.kind === 'street' ? 3.6 : -4.2).add(new T3.Vector3(0, 1.8, 0)).addScaledVector(dir, -1.2);
        var kf = R3D.fitK(v); cp.sub(p).multiplyScalar(kf).add(p);
      }
      // 위치 대신 '선수 기준 오프셋'을 부드럽게 해서 빠르게 달려도 카메라가 뒤처지지 않는다
      var off = cp.sub(p), lo = look.sub(p);
      if (!v.camOff) { v.camOff = off.clone(); v.lookOff = lo.clone(); }
      v.camOff.lerp(off, Math.min(1, dt * 2.5)); v.lookOff.lerp(lo, Math.min(1, dt * 2.5));
      v.camera.position.copy(p).add(v.camOff);
      v.camera.lookAt(p.clone().add(v.lookOff));
      // 가까운 가로등에만 실제 조명
      if (v.lampLights.length) {
        var near = v.lampPos.slice().sort(function (x, y) { return x.distanceToSquared(p) - y.distanceToSquared(p); });
        v.lampLights.forEach(function (l, j) { if (near[j]) l.position.copy(near[j]); });
      }
    }
    v.me.update(dt);
    if (v.rain.visible) {
      var c = v.camera.position;
      for (var j = 0; j < 30; j++) R3D.burst(v.rain, { x: c.x + (Math.random() - 0.5) * 14, y: c.y + 6, z: c.z - Math.random() * 10 }, 1, 0.01, -9, 1.2);
      R3D.stepPoints(v.rain, dt, 4);
    }
    var water = v.env.getObjectByName('water');
    if (water && water.material) water.material.opacity = 0.86 + Math.sin(t * 1.3) * 0.05;
  }

  /* ============================== 집 (6단계) ============================== */
  R3D.buildRoom = function (v, tier, opt) {
    opt = opt || {};
    var hr = new Date().getHours();
    var night = opt.night != null ? opt.night : (hr >= 19 || hr < 6);
    R3D.light(v, night ? 'roomNight' : 'room');
    return Promise.all([R3D.gltf('rooms'), R3D.heroProto()]).then(function (r) {
      var T3 = T();
      var all = clone(r[0]); R3D.toonify(all);
      var data = all.getObjectByName('room_data');
      var slots = R3D.ud(data, 'slots') || {}, info = R3D.ud(data, 'info') || {};
      v.all = all; v.slots = slots; v.info = info;
      v.scene.add(all);
      v.setTier = function (t, deco) { roomTier(v, t, deco || []); };
      var me = R3D.myLook();
      v.me = R3D.Hero(r[1], { look: me.look, gear: me.gear, pose: 'idle' });
      v.scene.add(v.me.root);
      v.camera.fov = 36; v.camera.updateProjectionMatrix();
      v.orb = R3D.orbit(v, { target: new T3.Vector3(0, 0.9, 0), dist: 7, pitch: 0.55, yaw: 0.55, min: 3, max: 14, pmin: 0.2, pmax: 1.15, ymin: -0.35, ymax: 1.45 });
      v.setTier(tier, opt.deco);
      v.update = function (dt, t) { v.me.update(dt); v.orb.tick(dt); };
    });
  };
  function roomTier(v, t, deco) {
    var T3 = T();
    t = Math.max(0, Math.min(5, t | 0));
    v.tier = t;
    for (var i = 0; i < 6; i++) { var o = v.all.getObjectByName('room_t' + i); if (o) o.visible = i === t; }
    var deco0 = v.all.getObjectByName('deco'); if (deco0) deco0.visible = false;
    if (v.decoG) v.scene.remove(v.decoG);
    v.decoG = new T3.Group(); v.scene.add(v.decoG);
    var sl = v.slots[t] || v.slots[String(t)] || [];
    deco.forEach(function (kind, i) {
      var src = v.all.getObjectByName('deco_' + kind); if (!src || !sl[i]) return;
      var c = src.clone(true); c.visible = true; c.position.copy(R3D.vec(sl[i])); c.scale.setScalar(1.35);
      c.traverse(function (o) { o.visible = true; });
      v.decoG.add(c);
    });
    R3D.outline(v.decoG, '#4a2e1e', 0.003);
    var info = v.info[t] || v.info[String(t)] || { size: [5, 4, 2.6] };
    var W = info.size[0], D = info.size[1];
    // 내 캐릭터: 방 가운데 앞쪽
    v.me.root.position.set(W * 0.12, 0, D * 0.15); v.me.root.rotation.y = 0.35;
    v.me.setPose(t >= 4 ? 'stance' : 'idle');
    var o2 = v.orb; o2.dist = W * 1.25 + 3.2; o2.max = W * 2.4 + 4; o2.min = W * 0.6; o2.target.set(-W * 0.05, 0.75, 0); o2.apply();
  }

  /* ============================== 동네 지도 ==============================
     peers: [{name, tier(0~5), wealth(문자열), me:bool, rival:bool}] → 구역 부지에 집 프로토 복제 + 이름·재산 라벨 */
  /* ============================== 세계 · 나라 지도 ============================== */
  // 단계 'world'(세계: 나라 고르기) · 'country'(대한민국: 도시 기둥). 동네 단계는 buildTown 이 맡는다.
  // 라벨은 탭 대상(data-go)이라 한 손으로 누르기 쉽게 크게 그린다. 이동 처리는 index.html V10R 이 한다.
  R3D.buildAtlas = function (v, opt) {
    opt = opt || {};
    R3D.light(v, opt.night ? 'townNight' : 'town');
    return R3D.gltf('atlas').then(function (g) {
      var T3 = T();
      var env = clone(g); R3D.toonify(env); v.scene.add(env); v.env = env;
      var data = env.getObjectByName('atlas_data');
      v.cityPos = {}; var cp = R3D.ud(data, 'cities') || {};
      for (var k in cp) v.cityPos[k] = R3D.vec(cp[k]);
      v.countryPos = {}; var cn = R3D.ud(data, 'countries') || {};
      for (var k2 in cn) v.countryPos[k2] = R3D.vec(cn[k2]);
      v.koreaC = R3D.vec(R3D.ud(data, 'korea') || [127.8, 0.9, -38]);
      v.korea = env.getObjectByName('korea');
      if (v.korea) v.korea.traverse(function (o) { if (o.isMesh && !o.userData.isOutline) { o.material = o.material.clone(); v.koreaMat = o.material; } });   // 땅 재질과 나눠 써야 대한민국만 빛난다
      R3D.labels(v);
      v.pins = new T3.Group(); v.scene.add(v.pins);
      v.camera.fov = 38; v.camera.near = 0.5; v.camera.far = 2000; v.camera.updateProjectionMatrix();
      v.orb = R3D.orbit(v, { target: v.koreaC.clone(), dist: 300, pitch: 1.0, yaw: 0, min: 4, max: 900, pmin: 0.55, pmax: 1.4, ymin: -0.6, ymax: 0.6 });
      v.goal = { t: v.koreaC.clone(), d: 300 };
      v.level = null;
      v.setNight = function (on) { R3D.light(v, on ? 'townNight' : 'town'); v.night = on; };
      v.setNight(!!opt.night);
      v.setLevel = function (lv, info) { atlasLevel(v, lv, info || {}); };
      v.update = function (dt, t) { atlasTick(v, dt, t); };
      v.post = function () { R3D.placeLabels(v); };
    });
  };
  function atlasLevel(v, lv, info) {
    var T3 = T();
    var sig = lv + '|' + JSON.stringify(info);
    if (sig === v.levelSig) return;
    var first = !v.level, changed = v.level !== lv;
    v.levelSig = sig; v.level = lv;
    (v.labelList || []).forEach(function (L) { if (L.el.parentNode) L.el.parentNode.removeChild(L.el); });
    v.labelList = [];
    while (v.pins.children.length) v.pins.remove(v.pins.children[0]);
    var asp = v.camera.aspect || 1, tv = Math.tan(v.camera.fov * Math.PI / 360);
    if (lv === 'world') {
      // 아시아·태평양을 가운데 두고 유럽~미주가 끝에 걸리게(드래그·핀치로 더 볼 수 있다)
      var span = asp < 1 ? 120 : 210;
      v.goal.t = new T3.Vector3(105, 0, -25); v.goal.d = (span / 2) / (tv * asp) * 0.95; v.goal.p = 1.25;
      var cs = info.countries || {};
      for (var name in v.countryPos) {
        var c = cs[name], o = new T3.Object3D(); o.position.copy(v.countryPos[name]); v.pins.add(o);
        var on = c && c.n > 0;
        var L = R3D.addLabel(v, o, '<b>' + esc3(name) + '</b><span>' + (on ? '도전자 ' + c.n + '명 · ' + (c.rank || 1) + '위 ›' : '준비 중') + '</span>', 'tap ' + (on ? 'hot' : 'off'), 0);
        L.el.setAttribute('data-go', 'country:' + name);
        L.dx = { '대한민국': -18, '일본': 34, '중국': -34, '필리핀': 16 }[name] || 0;   // 동아시아 라벨끼리 안 겹치게
        if (on) L.el.style.zIndex = 2;
      }
      if (v.korea) v.korea.userData.pulse = 1;
    } else {
      // 나라 = 대한민국: 도시마다 기둥(사람 수 → 높이, 가장 센 OVR → 네온 색)
      var cities = info.cities || [];
      v.goal.t = v.koreaC.clone().add(new T3.Vector3(0.1, 0, 0.5)); v.goal.d = Math.max(3.3 / tv, 2.5 / (tv * asp)); v.goal.p = 1.05;   // 남북 ≈6.5 · 동서 ≈4.5 단위가 들어오게
      var dots = new T3.MeshBasicMaterial({ color: '#8a6142' });
      for (var cname in v.cityPos) {
        var p = v.cityPos[cname], row = null;
        for (var i = 0; i < cities.length; i++) if (cities[i].city === cname) row = cities[i];
        if (!row) {   // 도전자 없는 도시: 작은 점만
          var d = new T3.Mesh(new T3.CylinderGeometry(0.05, 0.05, 0.04, 10), dots); d.position.copy(p); v.pins.add(d);
          continue;
        }
        var h = 0.35 + row.n * 0.28;
        var col = row.me ? '#ffb347' : (row.rival ? '#ff7a5c' : '#f4e6c8');
        var bar = new T3.Mesh(new T3.CylinderGeometry(0.09, 0.11, h, 12), R3D.toon(col));
        bar.position.copy(p); bar.position.y += h / 2; v.pins.add(bar);
        var cap = new T3.Mesh(new T3.SphereGeometry(0.14, 14, 10), new T3.MeshBasicMaterial({ color: row.me ? '#fff0b0' : '#ffd9a0' }));
        cap.position.copy(p); cap.position.y += h + 0.08; cap.userData.bob = row.me ? 1 : 0.3; v.pins.add(cap);
        if (row.me) {
          var ring = new T3.Mesh(new T3.RingGeometry(0.22, 0.3, 28), new T3.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.85, side: T3.DoubleSide, depthWrite: false }));
          ring.rotation.x = -Math.PI / 2; ring.position.copy(p); ring.position.y += 0.03; v.pins.add(ring); v.meRing = ring;
        }
        var o2 = new T3.Object3D(); o2.position.copy(cap.position); o2.position.y += 0.12; v.pins.add(o2);
        var L2 = R3D.addLabel(v, o2, '<b>' + esc3(cname) + (row.me ? ' · 우리 동네' : '') + '</b><span>' + row.n + '명 · ' + row.rank + '위 ›</span>', 'tap ' + (row.me ? 'me' : 'hot'), 0);
        L2.el.setAttribute('data-go', 'region:' + cname);
        if (row.dx) L2.dx = row.dx;
      }
      if (v.korea) v.korea.userData.pulse = 0;
    }
    if (first || !changed) { v.orbit.target.copy(v.goal.t); v.orbit.dist = v.goal.d; v.orbit.pitch = v.goal.p; v.orbit.apply(); }
    v.flying = !first && changed; v.flyT = 0;
  }
  function atlasTick(v, dt, t) {
    var o = v.orbit;
    // 단계가 바뀌면 카메라가 날아간다. 사용자가 화면을 만지면 그 자리에서 멈춘다.
    // (라벨을 누른 그 클릭도 pointerup 으로 잡히므로 단계 전환 직후 0.5초는 무시)
    if (v.flying) v.flyT += dt;
    if (o.idle < (v.lastIdle || 0) && v.flyT > 0.5) v.flying = false;
    if (v.flying) {
      var k = Math.min(1, dt * 2.6);
      o.target.lerp(v.goal.t, k); o.dist += (v.goal.d - o.dist) * k; o.pitch += (v.goal.p - o.pitch) * k; o.apply();
      if (o.target.distanceTo(v.goal.t) < 0.01 && Math.abs(o.dist - v.goal.d) < 0.05) v.flying = false;
    }
    o.tick(dt); v.lastIdle = o.idle;
    var f = v.scene.fog; if (f) { f.near = o.dist * 0.9; f.far = o.dist * 3.2; }
    if (v.korea) {
      var m = v.koreaMat;
      if (m && m.emissive) { var pu = v.korea.userData.pulse ? 0.18 + 0.14 * Math.sin(t * 3) : 0.05; m.emissive.setRGB(pu, pu * 0.55, pu * 0.2); }
    }
    v.pins.children.forEach(function (c) { if (c.userData.bob) c.position.y += Math.sin(t * 3) * 0.002 * c.userData.bob; });
    if (v.meRing) v.meRing.material.opacity = 0.55 + 0.35 * Math.sin(t * 4);
  }

  R3D.buildTown = function (v, opt) {
    opt = opt || {};
    R3D.light(v, opt.night ? 'townNight' : 'town');
    return Promise.all([R3D.gltf('town'), R3D.heroProto()]).then(function (r) {
      var T3 = T();
      var env = clone(r[0]); R3D.toonify(env); v.scene.add(env); v.env = env;
      var data = env.getObjectByName('town_data');
      v.lots = R3D.ud(data, 'lots') || {}; v.roads = (R3D.ud(data, 'roads') || []).map(function (s) { return s.map(R3D.vec); });
      v.protos = {};
      for (var i = 0; i < 6; i++) { var p = env.getObjectByName('house_t' + i); if (p) { p.visible = false; v.protos[i] = p; } }
      v.carP = env.getObjectByName('car'); if (v.carP) v.carP.visible = false;
      v.markP = env.getObjectByName('marker'); if (v.markP) v.markP.visible = false;
      R3D.labels(v);
      v.houses = new T3.Group(); v.scene.add(v.houses);
      v.cars = [];
      var nCars = R3D.q === 'low' ? 4 : 10;
      var cols = ['#d8412f', '#f4ead6', '#3b67b0', '#e0a64a', '#6f9a4c', '#8a6142'];
      for (var c = 0; c < nCars && v.carP; c++) {
        var car = v.carP.clone(true); car.visible = true; car.position.set(0, 0, 0);
        car.traverse(function (o) { if (o.isMesh && o.material.name === 'Env') { /* 정점색 차체 */ } });
        var road = v.roads[c % v.roads.length];
        car.userData = { road: road, u: (c * 0.37) % 1, spd: 0.04 + (c % 3) * 0.015 };
        var tint = new T3.Mesh(new T3.BoxGeometry(1.55, 0.37, 0.72), R3D.toon(cols[c % cols.length]));
        tint.position.set(0, 0.3, 0); car.add(tint);
        v.scene.add(car); v.cars.push(car);
      }
      // 행인
      v.walkers = [];
      var nW = !r[1].crowd ? 0 : R3D.q === 'low' ? 6 : 16;   // 하이브리드: 캐릭터 glb에 군중 원형이 없으면 행인 생략
      for (var w = 0; w < nW; w++) {
        var pm = new T3.Mesh(r[1].crowd.geometry, R3D.toon('#ffffff', { vcol: true }));
        pm.scale.setScalar(1.6);
        pm.userData = { road: v.roads[w % v.roads.length], u: (w * 0.23) % 1, spd: 0.006 + (w % 4) * 0.002, off: (w % 2 ? 2.2 : -2.2) };
        v.scene.add(pm); v.walkers.push(pm);
      }
      v.camera.fov = 40; v.camera.far = 300; v.camera.updateProjectionMatrix();
      var portrait = (v.host ? v.host.clientHeight > v.host.clientWidth : true);
      v.orb = R3D.orbit(v, { target: new T3.Vector3(-4, 0, -8), dist: portrait ? 92 : 70, pitch: 0.95, yaw: portrait ? -Math.PI / 2 : 0, min: 26, max: 120, pmin: 0.45, pmax: 1.35, ymin: -Math.PI, ymax: Math.PI });
      v.setNight = function (on) {
        R3D.light(v, on ? 'townNight' : 'town'); R3D.setNight(env, on ? 1 : 0.15); v.night = on;
        v.cars.forEach(function (c2) { if (c2.userData.head) c2.userData.head.visible = on; });
      };
      v.setPeers = function (peers) {
        var sig = JSON.stringify(peers || []);
        if (sig === v.peerSig) return;          // 화면이 다시 그려질 때마다 집·라벨을 새로 세우지 않는다(줌·회전 유지)
        v.peerSig = sig; townPeers(v, peers || []);
      };
      v.setNight(!!opt.night);
      v.setPeers(opt.peers);
      v.update = function (dt, t) { townTick(v, dt, t); };
      v.post = function () { R3D.placeLabels(v); };
    });
  };
  var ZONE_OF = ['villa', 'villa', 'villa', 'apt', 'apt', 'rich'];
  function townPeers(v, peers) {
    var T3 = T();
    while (v.houses.children.length) v.houses.remove(v.houses.children[0]);
    (v.labelList || []).forEach(function (L) { if (L.el.parentNode) L.el.parentNode.removeChild(L.el); });
    v.labelList = [];
    var used = { villa: 0, apt: 0, rich: 0 };
    peers.forEach(function (p, i) {
      var t = Math.max(0, Math.min(5, p.tier | 0));
      var zone = ZONE_OF[t];
      var lot = (v.lots[zone] || [])[used[zone]++ % 10];
      if (!lot || !v.protos[t]) return;
      var h = v.protos[t].clone(true); h.visible = true; h.position.copy(R3D.vec(lot));
      h.traverse(function (o) { o.visible = true; });
      h.rotation.y = 0;
      v.houses.add(h);
      if (p.me) {
        var mk = v.markP.clone(true); mk.visible = true; mk.position.copy(h.position); mk.position.y += t >= 4 ? 19 : t === 3 ? 13 : 6.5;
        mk.traverse(function (o) { o.visible = true; });
        v.houses.add(mk); v.meMark = mk; v.meHouse = h;
        var ring = new T3.Mesh(new T3.RingGeometry(2.6, 3.1, 32), new T3.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.85, side: T3.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.copy(h.position); ring.position.y += 0.08; v.houses.add(ring); v.meRing = ring;
      }
      var anchor = new T3.Object3D(); anchor.position.copy(h.position);
      var k = used[zone] - 1;   // 같은 구역 이웃끼리 라벨이 겹치지 않게 높이를 엇갈린다
      anchor.position.y += (t >= 4 ? 18.5 : t === 3 ? 12.6 : 5.6) + (p.me ? 2.2 : 0) + (k % 3) * 3;
      v.houses.add(anchor);
      if (p.rival) {   // 라이벌 집: 지붕 위 붉은 깃발 + 붉은 테두리 — 내 집(금색 별·링)과 한눈에 갈린다
        var top = t >= 4 ? 17 : t === 3 ? 11.5 : 4.6;
        var pole = new T3.Mesh(new T3.CylinderGeometry(0.06, 0.06, 2.4, 6), R3D.toon('#5a3a2a')); pole.position.copy(h.position); pole.position.y += top + 1.2; v.houses.add(pole);
        var flag = new T3.Mesh(new T3.PlaneGeometry(1.3, 0.8), new T3.MeshBasicMaterial({ color: '#e0523a', side: T3.DoubleSide }));
        flag.position.copy(pole.position); flag.position.x += 0.68; flag.position.y += 0.7; flag.userData.flag = 1; v.houses.add(flag);
        var rr = new T3.Mesh(new T3.RingGeometry(2.6, 2.95, 32), new T3.MeshBasicMaterial({ color: '#e0523a', transparent: true, opacity: 0.7, side: T3.DoubleSide, depthWrite: false }));
        rr.rotation.x = -Math.PI / 2; rr.position.copy(h.position); rr.position.y += 0.08; v.houses.add(rr);
      }
      var L = R3D.addLabel(v, anchor, '<b>' + esc3(p.name) + '</b><span>' + esc3(p.wealth || '') + '</span>', 'tap ' + (p.me ? 'me' : p.rival ? 'rival' : '') + ' t' + t);
      if (p.key) L.el.setAttribute('data-go', 'card:' + p.key);
      if (!p.me && k > 0) L.dx = (k % 2 ? -1 : 1) * 46;   // 이웃 라벨은 좌우로 비켜 세운다
    });
    v.fitAsp = 0; fitTown(v);
  }
  // 또래 9명의 집이 모두 화면에 들어오게: 집들의 범위를 재서 중심·회전·거리를 잡는다 (화면 비율이 바뀌면 다시)
  function fitTown(v) {
    var asp = v.camera.aspect || 1;
    if (!v.houses.children.length || Math.abs(asp - v.fitAsp) < 0.01) return;
    v.fitAsp = asp;
    var T3 = T(), bb = new T3.Box3();
    v.houses.children.forEach(function (h) { bb.expandByPoint(h.position); });
    var c = bb.getCenter(new T3.Vector3()), sz = bb.getSize(new T3.Vector3());
    var portrait = asp < 1;
    var o = v.orbit;
    o.yaw = (portrait === (sz.x > sz.z)) ? -Math.PI / 2 : 0;           // 긴 쪽을 화면의 긴 쪽에
    var along = o.yaw ? sz.x : sz.z, across = o.yaw ? sz.z : sz.x;     // 세로(화면 위아래) / 가로
    var tv = Math.tan(v.camera.fov * Math.PI / 360);
    o.pitch = 1.12;   // 조금 더 내려다봐야 앞뒤 집이 겹치지 않는다
    var need = Math.max((along * Math.sin(o.pitch) / 2 + 22) / tv, (across / 2 + 8) / (tv * asp));   // 위아래는 라벨 높이만큼 여유
    o.target.copy(c); o.target.y = 4;
    o.max = Math.max(o.max, need * 1.25);
    o.dist = Math.min(o.max, Math.max(o.min, need));
    o.apply();
    v.fogFit = o.dist;
  }
  function esc3(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function townTick(v, dt, t) {
    fitTown(v);
    v.orb.tick(dt);
    var f = v.scene.fog; if (f) { var d = v.orbit.dist; f.near = d * 0.75; f.far = d * 2.1; }   // 멀리서 봐도 동네가 안개에 묻히지 않게
    function along(o, d) {
      var u = o.userData; if (!u.road) return;
      u.u = (u.u + dt * u.spd) % 1;
      var a = u.road[0], b = u.road[1];
      o.position.lerpVectors(a, b, u.u);
      if (d) { var n = new (T().Vector3)(b.z - a.z, 0, -(b.x - a.x)).normalize(); o.position.addScaledVector(n, d); }
      o.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2;
    }
    v.cars.forEach(function (c) { along(c, 0); });
    v.walkers.forEach(function (w) { along(w, w.userData.off); w.position.y = Math.abs(Math.sin(t * 8 + w.userData.u * 40)) * 0.08; w.rotation.y += Math.PI / 2; });
    if (v.meMark) { v.meMark.rotation.y += dt * 1.5; v.meMark.position.y += Math.sin(t * 3) * 0.01; }
    if (v.meRing) v.meRing.material.opacity = 0.6 + 0.3 * Math.sin(t * 4);
    v.houses.children.forEach(function (c) { if (c.userData.flag) c.rotation.y = Math.sin(t * 2.2 + c.position.x) * 0.35; });
  }
})();
