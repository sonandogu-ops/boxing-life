/* R3D.Hero — SD 복서 캐릭터 (hero.glb) : 커스텀 1:1 반영 + 관절 포즈 블렌딩
   기존 2D 커스텀과 같은 데이터(S.look, S.gear / GEAR 표)를 그대로 읽는다. 저장 형식은 건드리지 않는다. */
(function () {
  'use strict';
  var R3D = window.R3D;
  var SKIN = ['#ffe0c8', '#f0bf98', '#c88a60'];
  var JOINTS = ['hips', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'gloveL', 'gloveR', 'legL', 'legR', 'kneeL', 'kneeR'];
  var TOPS = { robe0: 'hood', robe1: 'tank', robe2: 'tank', robe3: 'robe', robe4: 'robe', robe5: 'tank', robe6: 'hood', robe7: 'hood', robe8: 'robe' };
  var FX = { face1: 'fx_bandage', face2: 'fx_eyeblack', face3: 'fx_scar', face4: 'fx_star', face5: 'fx_sun' };
  var TOGGLE = ['top_hood', 'top_tank', 'top_robe', 'collar_fur', 'chain', 'shirt_ref', 'sleeveL', 'sleeveR', 'fsleeveL', 'fsleeveR',
    'mittL', 'mittR', 'hair0', 'hair1', 'hair2', 'hair3', 'hair4', 'hair_long', 'eyes0', 'eyes1', 'mouth', 'mouth_open',
    'fx_bandage', 'fx_eyeblack', 'fx_scar', 'fx_star', 'fx_sun', 'hb_band', 'crown', 'headgear', 'cap', 'card', 'belt'];

  /* ---- 포즈 표: 관절별 [x, y, z] 회전 오프셋(라디안). 캐릭터 정면 = +Z, 왼쪽 = +X ---- */
  var P = {};
  P.idle = { armL: [-0.15, 0, 0.12], armR: [-0.15, 0, -0.12], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] };
  P.stance = {
    hips: [0, -0.35, 0], chest: [0.12, 0.25, 0], head: [-0.05, 0.12, 0],
    armL: [-1.25, 0.1, 0.32], foreL: [-1.75, 0, 0], armR: [-0.95, -0.2, -0.38], foreR: [-2.05, 0, 0],
    legL: [-0.3, 0, 0.1], legR: [0.3, 0, -0.08], kneeL: [0.22, 0, 0], kneeR: [0.22, 0, 0], _y: -0.012
  };
  P.guard = {
    hips: [0, -0.3, 0], chest: [0.3, 0.15, 0], head: [0.15, 0.1, 0],
    armL: [-1.05, 0.15, 0.2], foreL: [-2.35, 0, 0], armR: [-1.05, -0.15, -0.2], foreR: [-2.35, 0, 0],
    legL: [-0.3, 0, 0.08], legR: [0.3, 0, -0.06], kneeL: [0.45, 0, 0], kneeR: [0.5, 0, 0]
  };
  P.jab = {
    hips: [0, -0.55, 0], chest: [0.12, -0.35, 0], head: [0, 0.3, 0],
    armL: [-1.6, 0.0, 0.05], foreL: [-0.08, 0, 0], armR: [-0.95, -0.2, -0.38], foreR: [-2.1, 0, 0],
    legL: [-0.45, 0, 0.08], legR: [0.38, 0, -0.06], kneeL: [0.3, 0, 0], kneeR: [0.15, 0, 0]
  };
  P.cross = {
    hips: [0, 0.25, 0], chest: [0.15, 0.55, 0], head: [0, -0.3, 0],
    armL: [-1.05, 0.15, 0.25], foreL: [-2.2, 0, 0], armR: [-1.6, 0, -0.05], foreR: [-0.08, 0, 0],
    legL: [-0.4, 0, 0.08], legR: [0.45, 0, -0.06], kneeL: [0.35, 0, 0], kneeR: [0.1, 0, 0]
  };
  P.hook = {
    hips: [0, -0.1, 0], chest: [0.15, -0.75, 0], head: [0, 0.4, 0],
    armL: [-1.45, 0.0, 1.25], foreL: [-1.55, 0.0, 0], armR: [-0.95, -0.2, -0.38], foreR: [-2.1, 0, 0],
    legL: [-0.32, 0, 0.08], legR: [0.3, 0, -0.06], kneeL: [0.4, 0, 0], kneeR: [0.35, 0, 0]
  };
  P.upper = {
    hips: [0, 0.2, 0], chest: [-0.05, 0.45, 0], head: [-0.1, -0.2, 0],
    armL: [-1.05, 0.15, 0.25], foreL: [-2.2, 0, 0], armR: [-0.55, 0, -0.15], foreR: [-2.5, 0, 0],
    legL: [-0.32, 0, 0.08], legR: [0.3, 0, -0.06], kneeL: [0.55, 0, 0], kneeR: [0.6, 0, 0]
  };
  P.weave = {
    hips: [0, -0.3, 0], chest: [0.55, 0.15, 0.25], head: [0.2, 0, 0.1],
    armL: [-1.05, 0.15, 0.2], foreL: [-2.3, 0, 0], armR: [-1.05, -0.15, -0.2], foreR: [-2.3, 0, 0],
    legL: [-0.35, 0, 0.1], legR: [0.3, 0, -0.08], kneeL: [0.8, 0, 0], kneeR: [0.85, 0, 0], _y: -0.07
  };
  P.hit = {
    hips: [0, -0.35, 0], chest: [-0.3, 0.3, 0], head: [-0.45, 0.35, 0.1],
    armL: [-0.7, 0.2, 0.55], foreL: [-1.2, 0, 0], armR: [-0.5, -0.2, -0.6], foreR: [-1.2, 0, 0],
    legL: [-0.2, 0, 0.1], legR: [0.35, 0, -0.06], kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0], _mouth: 1
  };
  P.stun = {
    hips: [0, -0.2, 0.08], chest: [0.2, 0.1, -0.12], head: [0.3, 0.2, 0.25],
    armL: [-0.3, 0, 0.3], foreL: [-0.6, 0, 0], armR: [-0.3, 0, -0.3], foreR: [-0.6, 0, 0],
    legL: [-0.1, 0, 0.15], legR: [0.1, 0, -0.15], kneeL: [0.5, 0, 0], kneeR: [0.45, 0, 0], _y: -0.05, _mouth: 1
  };
  P.down = {
    hips: [0, 0, 0], chest: [-0.15, 0, 0], head: [-0.2, 0.3, 0],
    armL: [-0.2, 0, 1.3], foreL: [-0.3, 0, 0], armR: [-0.2, 0, -1.4], foreR: [-0.4, 0, 0],
    legL: [-0.2, 0, 0.25], legR: [-0.05, 0, -0.2], kneeL: [0.4, 0, 0], kneeR: [0.1, 0, 0], _down: 1, _mouth: 1
  };
  P.win = {
    chest: [-0.15, 0, 0], head: [-0.25, 0, 0],
    armL: [-2.85, 0, 0.35], foreL: [-0.2, 0, 0], armR: [-2.85, 0, -0.35], foreR: [-0.2, 0, 0],
    legL: [0, 0, 0.12], legR: [0, 0, -0.12], _mouth: 1
  };
  P.run = { chest: [0.25, 0, 0], head: [-0.1, 0, 0], armL: [-0.2, 0, 0.15], foreL: [-1.6, 0, 0], armR: [-0.2, 0, -0.15], foreR: [-1.6, 0, 0] };
  P.walk = { armL: [-0.1, 0, 0.12], foreL: [-0.5, 0, 0], armR: [-0.1, 0, -0.12], foreR: [-0.5, 0, 0] };
  P.sit = { legL: [-1.5, 0, 0.08], legR: [-1.5, 0, -0.08], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], armL: [-0.5, 0, 0.15], foreL: [-0.9, 0, 0], armR: [-0.5, 0, -0.15], foreR: [-0.9, 0, 0], _y: -0.12 };
  P.cross_arms = { chest: [-0.05, 0, 0], armL: [-0.55, 0.3, 0.1], foreL: [-1.6, 0.9, 0], armR: [-0.6, -0.3, -0.1], foreR: [-1.6, -0.9, 0] };
  P.mitt = { chest: [0.05, 0.1, 0], armL: [-1.4, 0.3, 0.5], foreL: [-1.3, 0, 0], armR: [-1.3, -0.3, -0.5], foreR: [-1.3, 0, 0] };
  P.point = { armR: [-1.5, 0, -0.3], foreR: [-0.1, 0, 0], armL: [-0.15, 0, 0.12], foreL: [-0.3, 0, 0], head: [0, -0.2, 0] };
  P.wave = { armR: [-2.6, 0, -0.5], foreR: [-0.6, 0, 0], armL: [-0.15, 0, 0.12], foreL: [-0.3, 0, 0] };
  P.clap = { armL: [-1.2, -0.5, 0.2], foreL: [-1.0, 0, 0], armR: [-1.2, 0.5, -0.2], foreR: [-1.0, 0, 0] };
  P.rope = { armL: [-0.4, 0, 0.5], foreL: [-1.2, 0, 0], armR: [-0.4, 0, -0.5], foreR: [-1.2, 0, 0], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0] };
  P.step = {
    hips: [0, -0.4, 0], chest: [0.3, 0.2, 0], head: [0.1, 0.1, 0],
    armL: [-1.15, 0.1, 0.28], foreL: [-1.9, 0, 0], armR: [-1.0, -0.2, -0.35], foreR: [-2.1, 0, 0],
    legL: [-0.6, 0, 0.08], legR: [0.45, 0, -0.06], kneeL: [0.5, 0, 0], kneeR: [0.3, 0, 0], _y: -0.03
  };
  P.back = {
    hips: [0, -0.3, 0], chest: [-0.12, 0.3, 0], head: [-0.1, 0.15, 0],
    armL: [-1.1, 0.15, 0.25], foreL: [-2.2, 0, 0], armR: [-1.0, -0.15, -0.3], foreR: [-2.25, 0, 0],
    legL: [-0.1, 0, 0.08], legR: [0.55, 0, -0.06], kneeL: [0.25, 0, 0], kneeR: [0.6, 0, 0], _y: -0.02
  };
  P.ref = { chest: [0.08, 0, 0], head: [0.05, 0, 0], armL: [-0.45, 0.2, 0.25], foreL: [-1.2, 0, 0], armR: [-0.45, -0.2, -0.25], foreR: [-1.2, 0, 0], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], legL: [-0.08, 0, 0.1], legR: [-0.08, 0, -0.1], _y: -0.015 };
  P.count = { chest: [0.35, 0, 0], head: [0.2, 0, 0], armR: [-2.2, 0, -0.3], foreR: [-0.3, 0, 0], armL: [-0.2, 0, 0.2], foreL: [-0.6, 0, 0], legL: [-0.5, 0, 0.12], kneeL: [0.6, 0, 0], legR: [0.2, 0, -0.1], kneeR: [0.4, 0, 0], _y: -0.06 };
  R3D.POSES = P;

  var protoP = null;
  R3D.heroProto = function () {
    if (protoP) return protoP;
    protoP = R3D.gltf('hero').then(function (g) {
      var sc = g.scene;
      R3D.charToonify(sc);
      return { hero: sc.getObjectByName('hero'), scene: sc };
    });
    protoP.catch(function () { protoP = null; });
    return protoP;
  };

  function cloneMat(m) {
    if (m.userData && m.userData.uni) {
      var c = R3D.charMat('#' + m.color.getHexString(), { gloss: m.userData.gloss, rim: m.userData.rim });
      c.name = m.name; if (m.emissive) { c.emissive.copy(m.emissive); c.emissiveIntensity = m.emissiveIntensity; }
      return c;
    }
    var k = m.clone();
    if (m.name === 'Face' && m.map) { k.map = m.map.clone(); k.map.needsUpdate = true; k.map.userData = { own: true }; }
    return k;
  }
  // 표정 아틀라스(face.png): 열 = 표정, 행 = 눈 모양(0 동그란 · 1 매서운)
  var EXPR = { neutral: 0, attack: 1, hurt: 2, ko: 3, blink: 4, happy: 5 };
  var POSE_EXPR = { jab: 'attack', cross: 'attack', hook: 'attack', upper: 'attack', hit: 'hurt', stun: 'hurt', down: 'ko', win: 'happy', clap: 'happy', wave: 'happy' };
  function setFace(H, ex) {
    var f = H.mats.Face; if (!f || !f.map) return;
    var col = EXPR[ex] == null ? 0 : EXPR[ex];
    var row = H.look && (H.look.eyes | 0) ? 1 : 0;
    if (H._fc === col && H._fr === row) return;
    H._fc = col; H._fr = row;
    f.map.offset.set(col / 6, row * 0.5);
  }

  function gearOf(id) { try { return (typeof gearById === 'function' && gearById(id)) || null; } catch (e) { return null; } }

  /* 인스턴스 생성: proto.hero 복제 + 재질 개별 복제 */
  R3D.Hero = function (proto, opt) {
    var T = R3D.T();
    opt = opt || {};
    var root = proto.hero.clone(true);
    var mats = {};
    root.traverse(function (o) {
      if (o.isMesh && o.material) {
        var n = o.material.name;
        if (!mats[n]) mats[n] = cloneMat(o.material);
        o.material = mats[n];
      }
    });
    var wrap = new T.Group(); wrap.add(root);
    root.position.set(0, 0, 0);
    var H = { root: wrap, body: root, mats: mats, parts: {}, j: {}, rest: {}, cur: {}, pose: 'idle', t: 0, speed: 10, yoff: 0, mouth: 0, flash: 0 };
    TOGGLE.forEach(function (n) { var o = root.getObjectByName(n); if (o) H.parts[n] = o; });
    JOINTS.forEach(function (n) {
      var o = root.getObjectByName(n); if (!o) return;
      H.j[n] = o; H.rest[n] = o.rotation.clone(); H.cur[n] = [0, 0, 0];
    });
    H.restHipY = H.j.hips ? H.j.hips.position.y : 0;
    if (opt.outline !== false) R3D.outline(root, opt.outlineColor || '#4a2a20', opt.outlineW || 0.0034);
    // 그림자: 발밑 진한 접지 그림자 + 키 라이트 반대쪽으로 늘어진 그림자 (월드 축 기준으로 방향 유지)
    var sg = new T.Group(); sg.position.y = 0.004; wrap.add(sg);
    var softBlack = function (op) { return new T.MeshBasicMaterial({ map: R3D.soft(), color: '#1a0c08', transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); };
    var contact = new T.Mesh(new T.PlaneGeometry(0.62, 0.5), softBlack(0.85)); contact.rotation.x = -Math.PI / 2; contact.renderOrder = 1; sg.add(contact);
    var cast = new T.Mesh(new T.PlaneGeometry(1, 1), softBlack(0.42)); cast.rotation.x = -Math.PI / 2; cast.renderOrder = 1; sg.add(cast);
    H.shadow = sg; H.shContact = contact; H.shCast = cast;
    H.shadowDir = opt.shadowDir || [0.32, -0.22];   // 키 라이트(앞 위 왼쪽) 반대쪽
    H.footFix = 0.036;   // 서 있을 때 밑창이 바닥(0)에 닿는 높이
    H.show = function (n, on) { var o = H.parts[n]; if (o) o.visible = !!on; };
    H.color = function (n, c) { if (mats[n] && c) mats[n].color.set(c); };
    H.set = function (look, gear, extra) { applyLook(H, look || {}, gear || {}, extra || {}); return H; };
    H.setPose = function (name, speed) { if (P[name]) { H.pose = name; H.speed = speed || 10; } return H; };
    H.expr = function (ex, dur) { H.exprOv = ex; H.exprT = dur || 0.6; return H; };
    H.blinkT = 1 + Math.random() * 3;
    if (!_v3) { _v3 = new T.Vector3(); _v3b = new T.Vector3(); _v3c = new T.Vector3(); }
    H.update = function (dt) { stepPose(H, dt); };
    H.snap = function () { stepPose(H, 1, true); };
    H.set(opt.look, opt.gear, opt);
    H.setPose(opt.pose || 'idle'); H.snap();
    return H;
  };

  function applyLook(H, look, gear, ex) {
    var skin = SKIN[Math.max(0, Math.min(2, look.skin | 0))];
    H.color('Skin', ex.skinColor || skin);
    var hidx = gear.hair ? (parseInt(String(gear.hair).replace('hair', ''), 10) || 0) : (look.hair | 0);
    hidx = Math.max(0, Math.min(4, hidx));
    for (var i = 0; i < 5; i++) H.show('hair' + i, !ex.noHair && !ex.longHair && i === hidx);
    H.show('hair_long', !!ex.longHair);
    if (ex.hairColor) { for (var k = 0; k < 5; k++) H.color('Hair' + k, ex.hairColor); }
    H.show('eyes0', (look.eyes | 0) === 0); H.show('eyes1', (look.eyes | 0) !== 0);
    var face = gear.face || 'face0';
    Object.keys(FX).forEach(function (f) { H.show(FX[f], f === face); });
    var robeId = gear.robe || 'robe0';
    var robe = gearOf(robeId) || { col: '#8d94a0', acc: '#c7ccd4' };
    var top = ex.top || TOPS[robeId] || 'hood';
    H.show('top_hood', top === 'hood'); H.show('top_tank', top === 'tank'); H.show('top_robe', top === 'robe');
    H.show('shirt_ref', top === 'shirt');
    var sleeves = top === 'hood' || top === 'robe' || top === 'shirt';
    ['sleeveL', 'sleeveR'].forEach(function (n) { H.show(n, sleeves); });
    ['fsleeveL', 'fsleeveR'].forEach(function (n) { H.show(n, top === 'hood' || top === 'robe'); });
    H.show('collar_fur', robeId === 'robe8'); H.show('chain', robeId === 'robe8');
    H.color('Robe', ex.robeCol || robe.col); H.color('RobeAcc', ex.robeAcc || robe.acc || '#efe2c6');
    H.color('Trunk', ex.trunk || (top === 'tank' ? robe.col : '#2b2630'));
    H.color('TrunkBand', ex.trunkBand || (top === 'tank' ? robe.acc : null) || '#d8412f');   // 후드티 차림이면 회색 대신 빨간 밴드·스트라이프
    if (top === 'shirt') H.color('Shirt', ex.shirt || '#f4f1e8');
    var glove = gearOf(gear.glove || 'glove0') || { col: '#d8412f' };
    H.color('Glove', ex.gloveCol || glove.col);
    H.color('GloveCuff', (gear.glove === 'glove2' || gear.glove === 'glove4' || gear.glove === 'glove8') ? '#e9c15c' : '#f4f1e8');
    var shoe = gearOf(gear.shoe || 'shoe0') || { col: '#f4f1e8', acc: '#d8412f' };
    H.color('Shoe', shoe.col); H.color('ShoeAcc', shoe.acc || '#d8412f');
    var style = gearOf(gear.style || 'style0') || {};
    H.show('hb_band', gear.style === 'style1' && !ex.cap);
    H.show('crown', (robeId === 'robe4' || gear.style === 'style4') && !ex.cap && !ex.noCrown);
    H.show('cap', !!ex.cap); if (ex.cap && ex.capCol) H.color('Cap', ex.capCol);
    H.show('headgear', !!ex.headgear);
    H.show('mittL', !!ex.mitts); H.show('mittR', !!ex.mitts);
    ['gloveL_m', 'gloveR_m'].forEach(function (n) { var o = H.body.getObjectByName(n); if (o) o.visible = !ex.mitts; });
    if (ex.noGloves) ['gloveL', 'gloveR'].forEach(function (n) { var g = H.j[n]; if (g) g.scale.setScalar(0.55); });
    H.show('card', false); H.show('belt', false);
    if (ex.noGloves) ['gloveL_m', 'gloveR_m'].forEach(function (n) {
      var o = H.body.getObjectByName(n); if (!o) return; o.visible = true;
      o.traverse(function (m) { if (m.isMesh && !m.userData.isOutline) m.material = H.mats.Skin; });
    });
    H.show('mouth', true); H.show('mouth_open', false);
    // 오라(이펙트)
    if (H.aura) { H.root.remove(H.aura); H.aura = null; }
    if (style.aura && !ex.noAura) {
      var T = R3D.T();
      var sp = new T.Sprite(new T.SpriteMaterial({ map: R3D.soft(), color: style.aura, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      sp.scale.set(1.3, 1.5, 1); sp.position.set(0, 0.55, -0.15); sp.renderOrder = -2;
      H.root.add(sp); H.aura = sp;
      var pts = R3D.points(40, style.aura, 0.05); H.root.add(pts); H.auraPts = pts;
    }
    H.look = look; H.gear = gear; H._fc = -1;
  }

  var _tmp = [0, 0, 0];
  var GROUND_SKIP = { run: 1, walk: 1, win: 1, rope: 1, down: 1, sit: 1 };
  var _v3 = null, _v3b = null, _v3c = null;
  function stepPose(H, dt, snap) {
    H.t += dt;
    var tgt = P[H.pose] || P.idle;
    var k = snap ? 1 : Math.min(1, dt * H.speed);
    var t = H.t;
    var dyn = H.dyn || {};
    JOINTS.forEach(function (n) {
      var j = H.j[n]; if (!j) return;
      var a = tgt[n] || [0, 0, 0];
      _tmp[0] = a[0]; _tmp[1] = a[1]; _tmp[2] = a[2];
      // 살아 있는 움직임(숨쉬기·스텝·뛰기)
      if (H.pose === 'run' || H.pose === 'walk') {
        var f = H.pose === 'run' ? 11 : 6, amp = H.pose === 'run' ? 0.9 : 0.45;
        var s = Math.sin(t * f);
        if (n === 'legL') _tmp[0] += -s * amp; if (n === 'legR') _tmp[0] += s * amp;
        if (n === 'kneeL') _tmp[0] += Math.max(0, s) * amp * 1.2; if (n === 'kneeR') _tmp[0] += Math.max(0, -s) * amp * 1.2;
        if (n === 'armL') _tmp[0] += s * amp * 0.8; if (n === 'armR') _tmp[0] += -s * amp * 0.8;
      } else if (H.pose === 'stance' || H.pose === 'guard') {
        if (n === 'chest') _tmp[1] += Math.sin(t * 3.1) * 0.05;
        if (n === 'armL') _tmp[0] += Math.sin(t * 3.1 + 1) * 0.05;
        if (n === 'armR') _tmp[0] += Math.sin(t * 3.1 + 2) * 0.05;
      } else if (H.pose === 'rope') {
        if (n === 'armL' || n === 'armR') _tmp[1] += Math.sin(t * 12) * 0.25 * (n === 'armL' ? 1 : -1);
      } else if (H.pose === 'clap') {
        if (n === 'armL') _tmp[1] += Math.sin(t * 14) * 0.2; if (n === 'armR') _tmp[1] -= Math.sin(t * 14) * 0.2;
      } else if (H.pose === 'count') {
        if (n === 'armR') _tmp[0] += (Math.sin(t * 6.3) > 0 ? -0.15 : 0.95);   // 1초에 한 번 팔을 내리꽂는다
        if (n === 'foreR') _tmp[0] += (Math.sin(t * 6.3) > 0 ? 0 : -0.3);
      } else if (H.pose === 'ref') {
        if (n === 'chest') _tmp[1] += Math.sin(t * 1.7) * 0.06;
      } else if (H.pose === 'wave') {
        if (n === 'foreR') _tmp[1] += Math.sin(t * 8) * 0.5;
      } else if (n === 'chest') _tmp[0] += Math.sin(t * 2) * 0.03;
      if (dyn[n]) { _tmp[0] += dyn[n][0]; _tmp[1] += dyn[n][1]; _tmp[2] += dyn[n][2]; }
      var c = H.cur[n];
      c[0] += (_tmp[0] - c[0]) * k; c[1] += (_tmp[1] - c[1]) * k; c[2] += (_tmp[2] - c[2]) * k;
      var r = H.rest[n];
      j.rotation.set(r.x + c[0], r.y + c[1], r.z + c[2]);
    });
    // 몸통 높이(바운스·웅크림)
    var yt = (tgt._y || 0);
    if (H.pose === 'stance' || H.pose === 'guard') yt += Math.abs(Math.sin(t * 3.1)) * 0.018 - 0.02;
    if (H.pose === 'run') yt += Math.abs(Math.sin(t * 11)) * 0.04;
    if (H.pose === 'rope') yt += Math.abs(Math.sin(t * 12)) * 0.06;
    if (H.pose === 'win') yt += Math.abs(Math.sin(t * 6)) * 0.05;
    H.yoff += (yt - H.yoff) * k;
    if (H.j.hips) H.j.hips.position.y = H.restHipY + H.yoff;
    // 다운: 몸 전체가 뒤로 눕는다
    var down = tgt._down ? 1 : 0;
    H.downK = (H.downK || 0) + (down - (H.downK || 0)) * Math.min(1, dt * (down ? 5 : 3));
    H.body.rotation.x = -H.downK * 1.45;
    // 발 접지: 전투 자세에선 실제 무릎 위치로 밑창 높이를 계산해 캔버스(0)에 붙인다
    var ft = 0.036;
    if (!GROUND_SKIP[H.pose] && H.downK < 0.05 && H.j.kneeL && H.j.kneeR) {
      H.root.updateMatrixWorld(true);
      var rootY = H.root.getWorldPosition(_v3).y;
      var yl = H.j.kneeL.localToWorld(_v3b.set(0, -0.15, 0.02)).y, yr = H.j.kneeR.localToWorld(_v3c.set(0, -0.15, 0.02)).y;
      ft = H.footFix - (Math.min(yl, yr) - rootY);
    }
    H.footFix += (ft - H.footFix) * Math.min(1, dt * 18);
    H.body.position.y = H.footFix + H.downK * 0.12;
    H.body.position.z = -H.downK * 0.25;
    if (H.mouth > 0) H.mouth -= dt;
    // 표정: 일시 표정(피격 등) > 포즈 표정 > 기본 + 깜빡임
    var ex = POSE_EXPR[H.pose] || 'neutral';
    if (H.mouth > 0 && ex === 'neutral') ex = 'hurt';
    if (H.exprT > 0) { H.exprT -= dt; ex = H.exprOv; }
    H.blinkT -= dt;
    if (H.blinkT < 0) { H.blinkT = 2.2 + Math.random() * 2.8; }
    if (ex === 'neutral' && H.blinkT < 0.12) ex = 'blink';
    setFace(H, ex);
    if (H.shadow) {
      var ry = H.root.rotation.y; H.shadow.rotation.y = -ry;
      var dK = H.downK, dir = H.shadowDir;
      // 다운: 누운 몸 쪽(캐릭터 뒤)으로 그림자를 늘린다
      var bx = -Math.sin(ry) * dK * 0.45, bz = -Math.cos(ry) * dK * 0.45;
      H.shContact.position.set(bx, 0, bz); H.shContact.scale.set(1 + dK * 0.8, 1 + dK * 1.6, 1);
      var air = Math.max(0, H.footFix - 0.036);   // 뛰면 그림자가 옅고 작아진다
      H.shContact.material.opacity = 0.85 * Math.max(0.35, 1 - air * 6);
      H.shCast.position.set(bx + dir[0] * 0.55, 0, bz + dir[1] * 0.55);
      var dl = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1]);
      H.shCast.scale.set(0.5 + dl * 1.3 + dK * 0.6, 0.42 + dK * 0.6, 1);
      H.shCast.rotation.z = Math.atan2(-dir[1], dir[0]);   // 평면 로컬 y = 월드 -z
    }
    if (H.aura) { H.aura.material.opacity = 0.42 + Math.sin(t * 3) * 0.12; }
    if (H.auraPts) {
      if (Math.random() < dt * 14) R3D.burst(H.auraPts, { x: (Math.random() - 0.5) * 0.5, y: 0.1 + Math.random() * 0.6, z: (Math.random() - 0.5) * 0.3 }, 1, 0.15, 0.5, 1.1);
      R3D.stepPoints(H.auraPts, dt, -0.2);
    }
    // 피격 순간 붉은 번쩍임
    if (H.flash > 0) {
      H.flash -= dt;
      var f2 = Math.max(0, H.flash) * 2.5;
      if (H.mats.Skin) { H.mats.Skin.emissive = H.mats.Skin.emissive || new (R3D.T().Color)(); H.mats.Skin.emissive.setRGB(f2 * 0.6, f2 * 0.15, f2 * 0.1); }
    }
  }

  /* 게임 데이터 → 캐릭터 옵션 */
  R3D.myLook = function () {
    var look = (window.S && S.look) || { skin: 0, hair: 0, eyes: 0 };
    var gear = null;
    try { gear = (typeof currentGear === 'function') ? currentGear() : (S.gear || {}); } catch (e) { gear = (window.S && S.gear) || {}; }
    return { look: look, gear: gear || {} };
  };
  // 상대·또래: 이름 해시로 결정적인 외형 (저장 데이터에 아무것도 추가하지 않는다)
  R3D.lookFor = function (name, tier) {
    var h = 0; name = String(name || '?');
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    tier = Math.max(0, Math.min(4, tier | 0));
    var pick = function (arr, k) { return arr[(h >>> k) % arr.length]; };
    var gl = ['glove0', 'glove1', 'glove2', 'glove3', 'glove5', 'glove6', 'glove7'];
    var rb = tier >= 3 ? ['robe3', 'robe5', 'robe8', 'robe2'] : tier >= 1 ? ['robe1', 'robe2', 'robe5', 'robe7'] : ['robe0', 'robe1', 'robe7', 'robe6'];
    return {
      look: { skin: h % 3, hair: (h >>> 3) % 5, eyes: (h >>> 6) % 2 },
      gear: { glove: pick(gl, 8), robe: pick(rb, 11), shoe: pick(['shoe0', 'shoe1', 'shoe2', 'shoe3', 'shoe6'], 13), hair: 'hair' + ((h >>> 3) % 5),
        face: pick(['face0', 'face0', 'face1', 'face2', 'face3'], 15), style: 'style0' }
    };
  };
})();
