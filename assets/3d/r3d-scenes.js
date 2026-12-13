/* R3D 씬 조립 (하이브리드): 3D는 캐릭터와 링 시합만.
   · buildShowcase: 상점 미리보기 — 원목 받침 + 드래그 회전
   · buildFigure  : 로비·집 — 2D 일러스트 위에 투명 배경으로 캐릭터만 얹는다(받침·배경판 없음)
   · 링 시합은 r3d-ring.js (R3D.buildArena · arenaTier · gapOf) */
(function () {
  'use strict';
  var R3D = window.R3D;
  function T() { return R3D.T(); }

  /* ============================== 상점 미리보기 ============================== */
  R3D.buildShowcase = function (v, opt) {
    opt = opt || {};
    R3D.light(v, opt.preset || 'char');
    return R3D.heroProto().then(function (proto) {
      var T3 = T();
      var base = new T3.Mesh(new T3.CylinderGeometry(0.62, 0.68, 0.1, 40), R3D.toon('#b98a5a'));
      base.position.y = -0.05; v.scene.add(base);
      var rim = new T3.Mesh(new T3.TorusGeometry(0.64, 0.02, 8, 48), R3D.toon('#f4e2c0'));
      rim.rotation.x = Math.PI / 2; v.scene.add(rim);
      R3D.outline(base, '#5a3a26', 0.003);
      var me = R3D.myLook();
      var H = R3D.Hero(proto, { look: me.look, gear: me.gear, pose: opt.pose || 'stance' });
      H.root.rotation.y = opt.yaw == null ? -0.35 : opt.yaw;
      v.scene.add(H.root); v.hero = H;
      v.camera.fov = 30; v.camera.updateProjectionMatrix();
      var orb = R3D.orbit(v, { target: new T3.Vector3(0, (R3D.HERO_H || 1.15) * 0.46, 0), dist: opt.dist || 3.0 * (R3D.HERO_H || 1.15) / 1.15, pitch: 0.16, yaw: 0, min: 1.8, max: 4.2, pmin: 0.02, pmax: 0.5, auto: opt.auto || 0 });
      v.update = function (dt) { H.update(dt); orb.tick(dt); };
      v.refresh = function () { var m = R3D.myLook(); H.set(m.look, m.gear); };
    });
  };

  /* ============================== 2D 배경 위 캐릭터 ==============================
     호스트 박스를 채우도록(발끝 = 박스 아래, 머리 위 여백 조금) 카메라 거리를 맞춘다.
     캔버스는 투명 — 뒤의 2D 체육관·방 그림이 그대로 보인다. 터치는 받지 않는다(로비 말걸기 탭 유지). */
  R3D.buildFigure = function (v, opt) {
    opt = opt || {};
    R3D.light(v, 'char');
    if (opt.dim) {   // 어두운 2D 방 위에선 캐릭터만 환하게 뜨지 않도록 조명을 낮추고 따뜻하게
      v.lights.hemi.intensity *= opt.dim; v.lights.sun.intensity *= opt.dim;
      v.lights.sun.color.lerp(new (T().Color)('#ffb070'), 0.25);
    }
    return R3D.heroProto().then(function (proto) {
      var me = R3D.myLook();
      var H = R3D.Hero(proto, { look: me.look, gear: me.gear, pose: opt.pose || 'idle' });
      var yaw = opt.yaw == null ? -0.3 : opt.yaw, sway = 0;
      H.root.rotation.y = yaw;
      v.scene.add(H.root); v.hero = H; v.me = H;
      // 접지 그림자: 발밑에 진한 접촉 그림자 + 넓고 옅은 그림자(카메라를 조금 내려다보게 해서 바닥 면이 보인다)
      var T3 = T(), sm = R3D.soft();
      [[0.5, 0.2, 1], [0.62, 0.3, 0.9], [1.1, 0.5, 0.5]].forEach(function (q) {
        var m = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: sm, color: '#000000', transparent: true, opacity: q[2], depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.scale.set(q[0], q[1], 1); m.position.set(0.04, 0.004, 0.02); m.renderOrder = -1;
        v.scene.add(m);
      });
      var cam = v.camera, top = (R3D.HERO_H || 1.15) + 0.15, foot = -0.13, fov = 24;
      cam.fov = fov; cam.updateProjectionMatrix();
      function fit() {
        var a = cam.aspect || 0.6, tn = Math.tan(fov * Math.PI / 360);
        var d = Math.max((top - foot) / 0.94 / 2 / tn, 0.9 / 2 / (tn * a));
        var cy = (top + foot) / 2;
        cam.position.set(0, cy + d * 0.14, d); cam.lookAt(0, cy, 0);
      }
      v.onResize = fit; fit();
      v.update = function (dt) {
        H.update(dt);
        sway += dt;
        H.root.rotation.y += (yaw + Math.sin(sway * 0.45) * 0.07 - H.root.rotation.y) * Math.min(1, dt * 3);
      };
      v.refresh = function () { var m = R3D.myLook(); H.set(m.look, m.gear); };
      v.setPose = function (p, y) { H.setPose(p); if (y != null) yaw = y; };
    });
  };
})();
