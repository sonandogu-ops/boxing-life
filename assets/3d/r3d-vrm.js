/* R3D.Hero — VRM 캐릭터 (@pixiv/three-vrm, MToon)
   모델: assets/characters/main.vrm 이 있으면 그것, 없으면 sample.vrm (VRoid 공식 샘플, docs/vrm/LICENSE-SAMPLE.md).
   기존 계약(root · body · j.* · rest · cur · setPose · expr · flash · mouth · downK · aura · shadow · set · update)은 그대로,
   내부만 VRM humanoid 로 바꿨다. 포즈는 예전 관절 오일러 표(R3D.POSES)를 humanoid 본으로 옮겨 절차적으로 재생한다.
   저장 데이터(S.look / S.gear)는 읽기만 한다. 헤드기어·글러브·트렁크 메시는 VRM 에 없어 look/gear 는 색조로만 반영. */
(function () {
  'use strict';
  var R3D = window.R3D;
  var JOINTS = ['hips', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'gloveL', 'gloveR', 'legL', 'legR', 'kneeL', 'kneeR'];
  var TARGET_H = 1.45;     // 머리 꼭대기 높이(월드). 링(사각 4.3)에 사람 비율로 선다. 카메라 구도는 R3D.HERO_H 를 읽는다.
  R3D.HERO_H = TARGET_H;
  var CB = window.R3D_BASE ? String(window.R3D_BASE).replace(/3d\/?$/, 'characters/') : 'assets/characters/';   // tools/preview-3d.html 은 ../assets/
  var MODELS = [CB + 'main.vrm', CB + 'sample.opt.vrm'];   // sample.opt.vrm = sample.vrm(원본) 을 tools/vrm-opt.mjs 로 예산에 맞춘 것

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

  /* ---------------- 모델 로드: main.vrm → sample.vrm ---------------- */
  // 있는지 먼저 본다(HEAD). main.vrm 을 넣기만 하면 코드 수정 없이 그 모델로 바뀐다.
  function exists(url) {
    return fetch(url, { method: 'HEAD', cache: 'no-cache' }).then(function (r) { return r.ok; }, function () { return false; });
  }
  function pickModel() {
    return exists(MODELS[0]).then(function (ok) { return ok ? MODELS[0] : MODELS[1]; });
  }
  R3D.vrmURL = null;

  // MToon 을 따뜻한 셀 톤 화풍으로: 또렷한 명암 경계(toony), 따뜻한 그늘색, 어두운 갈색 외곽선
  var WARM_SHADE = null, OUTLINE = null, OUTLINE_W = window.R3D_OUTLINE_W || 0.005;
  function tuneMToon(m) {
    if (!m || !m.isMToonMaterial) return;
    var T = R3D.T();
    WARM_SHADE = WARM_SHADE || new T.Color('#b07a62');
    OUTLINE = OUTLINE || new T.Color('#3a2418');
    var n = String(m.name || '');
    var isFace = /FACE|EYE/i.test(n) && !/SKIN/.test(n);
    m.shadingToonyFactor = 0.92;
    m.shadingShiftFactor = /SKIN/.test(n) ? -0.12 : -0.05;
    if (m.shadeColorFactor && m.color) m.shadeColorFactor.copy(m.color).multiply(WARM_SHADE);
    if (m.giEqualizationFactor != null) m.giEqualizationFactor = 0.7;
    if (m.rimLightingMixFactor != null) m.rimLightingMixFactor = 0.6;
    // 헤어(앞머리·뒷머리)·눈썹: 얇은 카드에 외곽선 쉘 + 알파가 겹치면 검은 가시처럼 깨진다 → 외곽선 끄고 알파 컷 불투명으로
    var hairy = /Hair|Brow/i.test(n);
    if (hairy) {
      m.outlineWidthFactor = 0;
      if (m.isOutline) m.visible = false;
      if (/HAIR/i.test(n) && m.transparent) { m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; }
      if (m.matcapFactor) m.matcapFactor.setScalar(0.25);   // 원본의 주황 림 매트캡이 흑발을 붉게 물들인다
      if (m.parametricRimColorFactor) m.parametricRimColorFactor.setScalar(0);
    }
    if (m.isOutline && !hairy) {
      m.outlineWidthMode = 'worldCoordinates';
      m.outlineWidthFactor = OUTLINE_W * (isFace ? 0.4 : 1) / R3D.vrmScale;
      m.outlineColorFactor.copy(OUTLINE);
      m.outlineLightingMixFactor = 0.4;
    }
    m.needsUpdate = true;
  }

  // 쓰는 표정(눈 깜빡임·입·기쁨·화남·슬픔)의 모프 타깃만 남긴다. VRoid 얼굴은 모프가 50개가 넘어
  // 정점 셰이더가 매 프레임 전부 훑는다(소프트웨어 렌더 기준 fps 26 → 36). 인덱스는 mesh.userData.mmap 으로 옮긴다.
  var USED_EX = ['blink', 'aa', 'happy', 'angry', 'sad'];
  function trimMorphs(vrm) {
    var em = vrm.expressionManager; if (!em) return;
    var used = new Map();
    em.expressions.forEach(function (e) {
      if (USED_EX.indexOf(e.expressionName) < 0) return;
      (e._binds || []).forEach(function (b) {
        (b.primitives || []).forEach(function (m) { if (!used.has(m)) used.set(m, new Set()); used.get(m).add(b.index); });
      });
    });
    vrm.scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry.morphAttributes || !o.geometry.morphAttributes.position) return;
      var keep = Array.from(used.get(o) || []).sort(function (a, b) { return a - b; });
      var g = o.geometry, mm = new Map();
      keep.forEach(function (i, k) { mm.set(i, k); });
      Object.keys(g.morphAttributes).forEach(function (key) { g.morphAttributes[key] = keep.map(function (i) { return g.morphAttributes[key][i]; }); });
      if (!keep.length) { g.morphAttributes = {}; g.morphTargetsRelative = false; }
      o.userData.mmap = mm;
      o.morphTargetDictionary = undefined; o.morphTargetInfluences = undefined;
      o.updateMorphTargets();
    });
  }

  var protoP = null;
  /* 옷(셔츠·바지)·머리 텍스처를 회색조로 바꾸고 밝기를 끌어올린다(로드 때 한 번, 복제본이 같이 쓴다).
     원본 색(짙은 남색 조끼·주황 머리)에 곱하기만 해선 티어 색·상대 파랑이 안 읽혀서, 명암만 남기고 색은 재질 color 로 준다. */
  function neutralize(root) {
    var T = R3D.T(), done = new Map();
    function gray(tex, lo, gam) {
      if (!tex || !tex.image) return tex;
      if (done.has(tex)) return done.get(tex);
      var im = tex.image, w = im.width, h = im.height, cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0);
      var d = cx.getImageData(0, 0, w, h), a = d.data;
      for (var i = 0; i < a.length; i += 4) {
        var L = (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114) / 255;
        var v = Math.round(255 * (lo + (1 - lo) * Math.pow(L, gam)));
        a[i] = a[i + 1] = a[i + 2] = v;
      }
      cx.putImageData(d, 0, 0);
      var t = new T.CanvasTexture(cv);
      t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
      t.magFilter = tex.magFilter; t.minFilter = tex.minFilter; t.anisotropy = tex.anisotropy; t.channel = tex.channel;
      t.needsUpdate = true;
      done.set(tex, t);
      return t;
    }
    root.traverse(function (o) {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        var n = String(m.name || '');
        var cloth = /Tops|Bottoms|Accessory/i.test(n), hair = /HAIR/i.test(n);
        if (!(cloth || hair) || !m.map) return;
        var lo = hair ? 0.2 : 0.3, gam = hair ? 0.9 : 0.75;
        var src = m.map;
        m.map = gray(src, lo, gam);
        if (m.shadeMultiplyTexture === src) m.shadeMultiplyTexture = m.map;
        else if (m.shadeMultiplyTexture) m.shadeMultiplyTexture = gray(m.shadeMultiplyTexture, lo * 0.8, gam);
        if (m.color) m.color.setRGB(1, 1, 1);
        m.needsUpdate = true;
      });
    });
  }

  R3D.heroProto = function () {
    if (protoP) return protoP;
    var T = R3D.T(), VR = T.VRM;
    R3D.animLoad();
    protoP = pickModel().then(function (url) {
      R3D.vrmURL = url;
      var L = new T.GLTFLoader();
      L.register(function (p) { return new VR.VRMLoaderPlugin(p); });
      return L.loadAsync(url);
    }).then(function (g) {
      var vrm = g.userData.vrm;
      if (!vrm) throw new Error('VRM 아님: ' + R3D.vrmURL);
      VR.VRMUtils.removeUnnecessaryVertices(g.scene);
      VR.VRMUtils.combineSkeletons(g.scene);
      var v0 = vrm.meta && vrm.meta.metaVersion === '0';
      VR.VRMUtils.rotateVRM0(vrm);           // VRM0 은 -Z 를 본다 → +Z 로
      trimMorphs(vrm);
      // 정규화 본 루트는 원본 전용(복제본은 자기 것을 만든다)
      g.scene.remove(vrm.humanoid.normalizedHumanBonesRoot);
      vrm.scene.updateMatrixWorld(true);
      var box = new T.Box3();
      vrm.scene.traverse(function (o) { if (o.isMesh) { o.geometry.computeBoundingBox(); var b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); box.union(b); } });
      var h = Math.max(0.5, box.max.y - Math.min(0, box.min.y));
      R3D.vrmScale = TARGET_H / h;
      vrm.scene.traverse(function (o) {
        if (!o.isMesh) return;
        o.frustumCulled = false;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(tuneMToon);
      });
      neutralize(vrm.scene);
      // 통계(예산 기록용)
      var st = { tris: 0, meshes: 0, mats: new Set(), tex: new Set(), drawCalls: 0 };
      vrm.scene.traverse(function (o) {
        if (!o.isMesh) return;
        st.meshes++;
        var gi = o.geometry, ic = gi.index ? gi.index.count : gi.attributes.position.count;
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        st.drawCalls += gi.groups.length ? gi.groups.length : 1;
        st.tris += ic / 3 * (mats.length > 1 ? 1 : 1);
        mats.forEach(function (m) { st.mats.add(m); ['map', 'shadeMultiplyTexture', 'normalMap', 'emissiveMap', 'matcapTexture', 'rimMultiplyTexture', 'outlineWidthMultiplyTexture'].forEach(function (k) { if (m[k]) st.tex.add(m[k]); }); });
      });
      R3D.vrmStats = { url: R3D.vrmURL, height: +h.toFixed(3), scale: +R3D.vrmScale.toFixed(3), tris: st.tris, meshes: st.meshes, materials: st.mats.size, textures: st.tex.size, drawCalls: st.drawCalls, v0: v0 };
      return { vrm: vrm, scene: vrm.scene, v0: v0 };
    });
    protoP.catch(function (e) { console.warn('[r3d] vrm', e); protoP = null; });
    return protoP;
  };

  /* ---------------- Mixamo 클립(tools/mixamo/retarget.py 출력) ----------------
     assets/3d/anim/clips.json 에 적힌 클립만 읽는다. 목록이 비었거나 파일이 없으면 조용히 절차 포즈만 쓴다.
     GLB 의 노드 이름 = VRM humanoid 키. 노드 레스트·좌표 변환에 기대지 않으려고, 프레임마다 월드 회전 델타
     D = 월드(t)·월드(레스트)^-1 를 구해 정규화 국소 회전 q = D(부모)^-1·D(본) 으로 바꿔 둔다(three-vrm 정규화 본에 그대로).
     루트 모션은 엉덩이 높이(y)만 — 레스트 높이 대비 비율로 저장해 VRM 키에 맞춘다(제자리). */
  var ANIM_DIR = window.R3D_ANIM || (window.R3D_BASE ? String(window.R3D_BASE).replace(/\/?$/, '/') : 'assets/3d/') + 'anim/';
  var AKEYS = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand',
    'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToes',
    'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'rightToes'];
  function mirrorKey(k) { return /^left/.test(k) ? 'right' + k.slice(4) : /^right/.test(k) ? 'left' + k.slice(5) : k; }
  // 게임 포즈 → 클립. 없는 클립은 절차 포즈 그대로(hit 은 세기에 따라 둘 중 하나)
  var CLIPMAP = { idle: 'idle', stance: 'guard', guard: 'guard', step: 'step', back: 'step', weave: 'weave',
    jab: 'jab', cross: 'cross', hook: 'hook', upper: 'uppercut', down: 'down', win: 'win' };
  R3D.CLIPS = {};
  var animP = null;
  R3D.animLoad = function () {
    if (animP) return animP;
    var T = R3D.T();
    animP = fetch(ANIM_DIR + 'clips.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { clips: [] }; }, function () { return { clips: [] }; })
      .then(function (man) {
        var L = new T.GLTFLoader();
        return Promise.all((man.clips || []).map(function (info) {
          return L.loadAsync(ANIM_DIR + info.file).then(function (g) { R3D.CLIPS[info.name] = bakeClip(T, g, info); }, function (e) { console.warn('[r3d] anim', info.name, e && e.message); });
        }));
      }).then(function () { return Object.keys(R3D.CLIPS); }, function () { return []; });
    return animP;
  };
  function bakeClip(T, g, info) {
    var sc = g.scene, an = g.animations[0], nodes = {}, par = {};
    sc.traverse(function (o) { if (AKEYS.indexOf(o.name) >= 0) nodes[o.name] = o; });
    var keys = Object.keys(nodes);
    keys.forEach(function (k) { var p = nodes[k].parent; while (p && AKEYS.indexOf(p.name) < 0) p = p.parent; par[k] = p ? p.name : null; });
    sc.updateMatrixWorld(true);
    var restInv = {}, hipY0 = nodes.hips ? nodes.hips.getWorldPosition(new T.Vector3()).y : 1;
    keys.forEach(function (k) { restInv[k] = nodes[k].getWorldQuaternion(new T.Quaternion()).invert(); });
    var fps = info.fps || 30, n = Math.max(2, info.frames || Math.round(an.duration * fps) + 1);
    var mixer = new T.AnimationMixer(sc), act = mixer.clipAction(an);
    act.setLoop(T.LoopOnce, 1); act.clampWhenFinished = true; act.play();
    var Q = {}, hy = new Float32Array(n), D = {}, q = new T.Quaternion(), pv = new T.Vector3();
    keys.forEach(function (k) { Q[k] = new Float32Array(n * 4); D[k] = new T.Quaternion(); });
    for (var i = 0; i < n; i++) {
      mixer.setTime(Math.min(an.duration, i / fps));
      sc.updateMatrixWorld(true);
      keys.forEach(function (k) { nodes[k].getWorldQuaternion(D[k]).multiply(restInv[k]); });
      keys.forEach(function (k) {
        q.copy(D[k]); if (par[k]) q.premultiply(D[par[k]].clone().invert());
        q.normalize(); q.toArray(Q[k], i * 4);
      });
      hy[i] = nodes.hips ? nodes.hips.getWorldPosition(pv).y / hipY0 - 1 : 0;
    }
    return { name: info.name, n: n, fps: fps, dur: (n - 1) / fps, loop: !!info.loop, Q: Q, hy: hy };
  }
  var _qa = [0, 0, 0, 0];
  function sampleQ(c, k, t, out) {
    var arr = c.Q[k]; if (!arr) return false;
    var f = Math.max(0, Math.min(c.n - 1, t * c.fps)), i = Math.min(c.n - 2, Math.floor(f)), a = f - i;
    R3D.T().Quaternion.slerpFlat(_qa, 0, arr, i * 4, arr, (i + 1) * 4, a);
    out.fromArray(_qa);
    return true;
  }
  function sampleY(c, t) {
    var f = Math.max(0, Math.min(c.n - 1, t * c.fps)), i = Math.min(c.n - 2, Math.floor(f)), a = f - i;
    return c.hy[i] + (c.hy[i + 1] - c.hy[i]) * a;
  }
  function clipFor(H) {
    var nm = H.pose === 'hit' ? (H.hitHeavy ? 'hit_heavy' : 'hit_light') : CLIPMAP[H.pose];
    return (nm && R3D.CLIPS[nm]) || null;
  }
  // 포즈가 바뀌면 클립을 처음부터, 클립이 없는 포즈면 절차 포즈로 서서히 돌아간다(히트스톱 땐 update 가 안 불려 같이 멈춘다)
  function stepAnim(H, dt) {
    var c = clipFor(H), A = H.anim;
    if (c && (!A || A.c !== c || A.pose !== H.pose)) {
      if (!A || A.c !== c || !c.loop) { A = H.anim = { c: c, t: 0, w: A && A.c === c ? A.w : 0, pose: H.pose }; }
      else A.pose = H.pose;
    }
    if (!A) return;
    var fade = c && /jab|cross|hook|uppercut|hit/.test(c.name) ? 0.06 : 0.14;
    A.t += dt;
    if (A.c.loop) A.t %= A.c.dur; else A.t = Math.min(A.t, A.c.dur);
    if (c === A.c) A.w = Math.min(1, A.w + dt / fade);
    else { A.w -= dt / 0.12; if (A.w <= 0) H.anim = null; }
  }
  function applyAnim(H, T) {
    var A = H.anim; if (!A || A.w <= 0) return 0;
    var c = A.c, w = A.w, mir = !!H.mirror, q = H._aq || (H._aq = new T.Quaternion());
    for (var i = 0; i < AKEYS.length; i++) {
      var k = AKEYS[i], nd = H.humanoid.getNormalizedBoneNode(k); if (!nd) continue;
      if (!sampleQ(c, mir ? mirrorKey(k) : k, A.t, q)) continue;
      if (mir) { q.y = -q.y; q.z = -q.z; }       // 좌우 거울상(YZ 평면): 왼·오른 본을 바꾸고 y·z 회전 부호를 뒤집는다
      nd.quaternion.slerp(q, w);
    }
    // 링에서 얼굴을 카메라 쪽으로 돌리던 보정(faceCam)을 클립 위에 다시 얹는다
    var fa = H.faceAdd;
    if (fa) {
      var qa = H._aq2 || (H._aq2 = new T.Quaternion()), eu = H._ae || (H._ae = new T.Euler());
      qa.setFromEuler(eu.set(fa[0] * 0.5 * w, fa[1] * 0.5 * w, 0));
      ['neck', 'head'].forEach(function (k) { var nd = H.humanoid.getNormalizedBoneNode(k); if (nd) nd.quaternion.premultiply(qa); });
      qa.setFromEuler(eu.set(0, fa[2] * 0.5 * w, 0));
      ['spine', 'chest'].forEach(function (k) { var nd = H.humanoid.getNormalizedBoneNode(k); if (nd) nd.quaternion.premultiply(qa); });
    }
    return w;
  }

  function gearOf(id) { try { return (typeof gearById === 'function' && gearById(id)) || null; } catch (e) { return null; } }

  /* ---------------- 인스턴스: 장면 복제 + humanoid · lookAt · 표정 재구성 ---------------- */
  function pairs(a, b, out) {
    out.set(a, b);
    for (var i = 0; i < a.children.length; i++) if (b.children[i]) pairs(a.children[i], b.children[i], out);
    return out;
  }
  function cloneMat(m, cache) {
    if (cache.has(m)) return cache.get(m);
    var k = m.clone(); k.name = m.name;
    if (m.isMToonMaterial) { k.isOutline = m.isOutline; }
    cache.set(m, k);
    return k;
  }

  // 표정: 게임 표정 → VRM 표정 가중치 (얼굴 아틀라스 대신)
  var EXMAP = {
    neutral: {}, blink: { blink: 1 },
    attack: { angry: 0.75, aa: 0.15 },
    hurt: { sad: 0.55, angry: 0.25, aa: 0.25 },
    ko: { blink: 1, sad: 0.6, aa: 0.3 },
    happy: { happy: 1, aa: 0.25 }
  };
  var POSE_EXPR = { jab: 'attack', cross: 'attack', hook: 'attack', upper: 'attack', hit: 'hurt', stun: 'hurt', down: 'ko', win: 'happy', clap: 'happy', wave: 'happy' };

  R3D.Hero = function (proto, opt) {
    var T = R3D.T(), VR = T.VRM;
    opt = opt || {};
    var src = proto.vrm;
    var body = T.SkeletonUtils.clone(proto.scene);
    var map = pairs(proto.scene, body, new Map());
    // 재질 개별 복제(상대 선수·심판은 색만 다르게)
    var mc = new Map(), mats = [];
    body.traverse(function (o) {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) o.material = o.material.map(function (m) { return cloneMat(m, mc); });
      else o.material = cloneMat(o.material, mc);
    });
    mc.forEach(function (k, m) { k.userData.base = m.color ? m.color.clone() : null; mats.push(k); });
    // humanoid
    var hb = {};
    Object.keys(src.humanoid.humanBones).forEach(function (n) {
      var b = src.humanoid.humanBones[n]; if (b && b.node && map.get(b.node)) hb[n] = { node: map.get(b.node) };
    });
    var hum = new VR.VRMHumanoid(hb);
    body.add(hum.normalizedHumanBonesRoot);
    // lookAt (눈 본) — 카메라 응시
    var look = null, la0 = src.lookAt;
    if (la0 && la0.applier && la0.applier.rangeMapHorizontalInner && la0.applier.constructor === VR.VRMLookAtBoneApplier) {
      var a0 = la0.applier;
      var ap = new VR.VRMLookAtBoneApplier(hum, a0.rangeMapHorizontalInner, a0.rangeMapHorizontalOuter, a0.rangeMapVerticalDown, a0.rangeMapVerticalUp);
      look = new VR.VRMLookAt(hum, ap); look.offsetFromHeadBone.copy(la0.offsetFromHeadBone); look.autoUpdate = true;
    }
    // 표정: 원본의 모프 바인드를 복제 메시로 옮긴다
    var EX = {}, morphMeshes = new Set();
    if (src.expressionManager) src.expressionManager.expressions.forEach(function (e) {
      var list = [];
      (e._binds || []).forEach(function (b) {
        if (!b.primitives) return;
        b.primitives.forEach(function (m) {
          var k = map.get(m), mm = m.userData.mmap; if (!k || !mm || !mm.has(b.index)) return;
          morphMeshes.add(k); list.push({ ms: [k], i: mm.get(b.index), w: b.weight });
        });
      });
      EX[e.expressionName] = list;
      EX[e.expressionName.toLowerCase()] = list;
    });

    var wrap = new T.Group();
    var scaler = new T.Group(); scaler.scale.setScalar(R3D.vrmScale); scaler.add(body); wrap.add(scaler);
    var H = { root: wrap, body: scaler, vrmScene: body, humanoid: hum, lookAt: look, mats: mats, parts: {}, j: {}, rest: {}, cur: {},
      pose: 'idle', t: 0, speed: 10, yoff: 0, mouth: 0, flash: 0, v0: proto.v0, EX: EX, morphMeshes: morphMeshes };
    wrap.userData.hero = H;
    // 예전 관절 이름 = 오일러 프록시(링 코드가 rotation 을 직접 만진다) → commit() 에서 humanoid 본 쿼터니언으로
    JOINTS.forEach(function (n) { var o = new T.Object3D(); o.name = n; H.j[n] = o; H.rest[n] = o.rotation.clone(); H.cur[n] = [0, 0, 0]; });
    H.restHipY = 0;
    // 발 높이 기준(정지 자세에서 발 본의 높이)
    hum.resetNormalizedPose(); hum.update(); wrap.updateMatrixWorld(true);
    var fL = hum.getRawBoneNode('leftFoot'), fR = hum.getRawBoneNode('rightFoot');
    var _p = new T.Vector3();
    H.footRest = fL ? fL.getWorldPosition(_p).y : 0.06;
    H.footL = fL; H.footR = fR; H.footFix = 0;
    buildGear(H, hum);
    // 그림자: 발밑 진한 접지 그림자 + 키 라이트 반대쪽으로 늘어진 그림자
    var sg = new T.Group(); sg.position.y = 0.004; wrap.add(sg);
    var softBlack = function (op) { return new T.MeshBasicMaterial({ map: R3D.soft(), color: '#1a0c08', transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); };
    var contact = new T.Mesh(new T.PlaneGeometry(0.62, 0.5), softBlack(0.85)); contact.rotation.x = -Math.PI / 2; contact.renderOrder = 1; sg.add(contact);
    var cast = new T.Mesh(new T.PlaneGeometry(1, 1), softBlack(0.42)); cast.rotation.x = -Math.PI / 2; cast.renderOrder = 1; sg.add(cast);
    H.shadow = sg; H.shContact = contact; H.shCast = cast;
    H.shadowDir = opt.shadowDir || [0.32, -0.22];
    H.show = function () { };                       // 토글 메시 없음(VRM) — 호출부 호환
    H.color = function (n, c) { };                 // 예전 재질 이름 색 지정 — 호출부 호환
    H.set = function (lk, gear, extra) { applyLook(H, lk || {}, gear || {}, extra || opt); return H; };   // 색 옵션(상대·심판)은 생성 때 것을 유지
    H.setPose = function (name, speed) { if (P[name]) { H.pose = name; H.speed = speed || 10; } return H; };
    H.expr = function (ex, dur) { H.exprOv = ex; H.exprT = dur || 0.6; return H; };
    H.blinkT = 1 + Math.random() * 3;
    H.update = function (dt) { stepPose(H, dt); };
    H.fx = function (dt) { flashStep(H, dt || 0); };
    H.snap = function () { stepPose(H, 1, true); H.commit(); };
    H.commit = function () { commit(H); };
    H.set(opt.look, opt.gear, opt);
    H.setPose(opt.pose || 'idle'); H.snap();
    return H;
  };

  /* 복싱 글러브(VRM 에 없어 코드로 만든다). 손 raw 본의 자식이라 스키닝을 그대로 따라간다.
     크기는 월드 미터로 정하고 본의 월드 스케일로 나눈다(정지 자세에서 한 번). */
  function buildGear(H, hum) {
    var T = R3D.T(), mats = { glove: R3D.charMat('#c84a3a', { gloss: 0.55, rim: 0.5 }), cuff: R3D.charMat('#efe7d8', { gloss: 0.2, rim: 0.35 }) };
    var Y = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3(), sc = new T.Vector3();
    function along(node, toName, fallback) {   // node 국소 공간에서 다음 관절 쪽 방향과 길이
      var to = hum.getRawBoneNode(toName); node.getWorldPosition(a);
      if (to) to.getWorldPosition(b); else b.copy(a).add(fallback);
      var l = node.worldToLocal(b.clone()); return l;
    }
    var gloves = [];
    ['left', 'right'].forEach(function (sd) {
      var hand = hum.getRawBoneNode(sd + 'Hand'); if (!hand) return;
      var d = along(hand, sd + 'MiddleProximal', new T.Vector3(sd === 'left' ? 0.08 : -0.08, 0, 0));
      var ws = hand.getWorldScale(sc).x || 1, u = 1 / ws;
      var g = new T.Group(); g.quaternion.setFromUnitVectors(Y, d.clone().normalize());
      var ball = new T.Mesh(new T.SphereGeometry(0.062 * u, 18, 14), mats.glove); ball.scale.set(1, 1.22, 0.9); ball.position.y = 0.06 * u;
      var thumb = new T.Mesh(new T.SphereGeometry(0.03 * u, 12, 10), mats.glove); thumb.position.set((sd === 'left' ? -1 : 1) * 0.0 * u, 0.045 * u, 0.045 * u); thumb.scale.set(1, 1.5, 1);
      var cuff = new T.Mesh(new T.CylinderGeometry(0.047 * u, 0.044 * u, 0.075 * u, 16), mats.glove); cuff.position.y = -0.012 * u;
      var band = new T.Mesh(new T.CylinderGeometry(0.049 * u, 0.049 * u, 0.02 * u, 16), mats.cuff); band.position.y = -0.03 * u;
      g.add(ball, thumb, cuff, band);
      R3D.outline(g, '#3a2418', 0.0032);
      hand.add(g); gloves.push(g);
    });
    trunkShader(H, hum);
    H.gearMats = mats; H.gloves = gloves;
  }
  /* 트렁크: 긴 바지(Bottoms)를 높이로 칠한다. 정지 자세에서 정점마다 '무릎 0 · 엉덩이 1' 높이를 vertex color.r 에 넣고(지오메트리는
     복제본끼리 공유 — 값이 같으니 상관없다), 셰이더가 그 높이로 트렁크 색 / 밑단·허리 밴드 / 아래 다리(어두운 타이츠) 를 나눈다.
     통 메시를 덧씌우면 치마처럼 보여서 이 방식으로 몸에 딱 붙는 반바지를 만든다. 색은 재질별 uniform(선수마다 다름). */
  var TK_CUT = 0.56, TK_BW = 0.07;
  function trunkShader(H, hum) {
    var T = R3D.T(), hips = hum.getRawBoneNode('hips'), knee = hum.getRawBoneNode('leftLowerLeg');
    if (!hips || !knee) return;
    var hy = hips.getWorldPosition(new T.Vector3()).y, ky = knee.getWorldPosition(new T.Vector3()).y, span = (hy - ky) || 1;
    var v = new T.Vector3();
    H.vrmScene.traverse(function (o) {
      if (!o.isMesh) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      var mats = ms.filter(function (m) { return /Bottoms/i.test(m.name || '') && !m.isOutline && m.isMToonMaterial; });
      if (!mats.length) return;
      var g = o.geometry;
      if (!g.userData.tkTop) {
        var n = g.attributes.position.count, col = new Float32Array(n * 3), top = 0;
        o.updateMatrixWorld(true);
        for (var i = 0; i < n; i++) {
          if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(g.attributes.position, i);
          v.applyMatrix4(o.matrixWorld);
          var h = (v.y - ky) / span; col[i * 3] = h; col[i * 3 + 1] = col[i * 3 + 2] = 1;
        }
        // 바지 윗단 높이: Bottoms 그룹 정점만
        var idx = g.index, grp = g.groups.length ? g.groups.filter(function (gg) { return mats.indexOf(ms[gg.materialIndex]) >= 0; }) : [{ start: 0, count: idx ? idx.count : n }];
        grp.forEach(function (gg) { for (var k = gg.start; k < gg.start + gg.count; k++) { var vi = idx ? idx.getX(k) : k; if (col[vi * 3] > top) top = col[vi * 3]; } });
        g.setAttribute('color', new T.BufferAttribute(col, 3));
        g.userData.tkTop = top || 1.2;
      }
      mats.forEach(function (m) {
        if (m.userData.tk) return;
        var u = m.userData.tk = { uTkTrunk: { value: new T.Color('#3a4a7a') }, uTkBand: { value: new T.Color('#efe7d8') }, uTkLeg: { value: new T.Color('#25262c') },
          uTkCut: { value: TK_CUT }, uTkBw: { value: TK_BW }, uTkTop: { value: g.userData.tkTop } };
        Object.keys(u).forEach(function (k) { m.uniforms[k] = u[k]; });
        m.ignoreVertexColor = false; m.vertexColors = true;
        var ob = m.onBeforeCompile, ok = m.customProgramCacheKey;
        m.onBeforeCompile = function (sh, r) {
          if (ob) ob.call(this, sh, r);
          sh.fragmentShader = sh.fragmentShader
            .replace('uniform vec3 litFactor;', 'uniform vec3 litFactor;\nuniform vec3 uTkTrunk; uniform vec3 uTkBand; uniform vec3 uTkLeg; uniform float uTkCut; uniform float uTkBw; uniform float uTkTop;')
            .replace('// == main procedure', 'vec3 tkCol() {\n  float h = vColor.r;\n  float aa = max(fwidth(h), 1e-4);\n  float tr = smoothstep(uTkCut - aa, uTkCut + aa, h);\n  float hem = tr * (1.0 - smoothstep(uTkCut + uTkBw - aa, uTkCut + uTkBw + aa, h));\n  float wb = smoothstep(uTkTop - 0.075 - aa, uTkTop - 0.075 + aa, h);\n  return mix(mix(uTkLeg, uTkTrunk, tr), uTkBand, max(hem, wb));\n}\n// == main procedure')
            .split('*= vColor;').join('*= tkCol();');
        };
        m.customProgramCacheKey = function () { return (ok ? ok.call(this) : '') + '|tk'; };
        m.needsUpdate = true;
      });
      H.tkMats = (H.tkMats || []).concat(mats);
    });
  }
  var _gc = null;
  function tone(c, T) {   // 너무 튀는 원색을 살짝 죽인다(체력바·이펙트 톤과 맞게)
    _gc = _gc || new T.Color('#6a5448');
    return c.lerp(_gc, 0.16);
  }

  /* look/gear → 색조. 옷(상의) = 장비 티어 색(T1 회색 ~ T5 금색)과 장비 색을 섞는다. 상대는 opt 색으로 */
  // 머리색(장비 hair0~4 와 같은 순서): 기본 흑발 · 은발 언더컷 · 레드 브라운 · 블루 블랙 · 골드 블론드. 회색조 텍스처에 곱한다
  var HAIR = ['#4a4246', '#d9dbe2', '#9a4a30', '#2c3450', '#e6bf62'];
  var TIER = ['#9a9ea6', '#9a9ea6', '#7f9fc4', '#a07bc8', '#d36a4a', '#e0b445'];
  function applyLook(H, look, gear, ex) {
    var T = R3D.T();
    var robe = gearOf(gear.robe || 'robe0') || { t: 0, col: '#8d94a0' };
    var tier = Math.max(0, Math.min(5, robe.t | 0));
    var topTint = new T.Color(ex.shirt || ex.robeCol || robe.col || '#8d94a0').lerp(new T.Color(TIER[tier]), 0.45);
    var white = new T.Color(1, 1, 1);
    // 상대 선수(글러브 색을 받은 쪽): 상의를 그 색으로 확실히 갈라 놓는다
    if (ex.gloveCol && !ex.shirt) topTint = new T.Color(ex.gloveCol).lerp(new T.Color(TIER[tier]), 0.12);
    // 머리색: 헤어 장비(hair0~4)가 우선, 없으면 캐릭터 생성 때 고른 look.hair (예전 hero.glb 와 같은 규칙)
    var hidx = gear.hair ? (parseInt(String(gear.hair).replace('hair', ''), 10) || 0) : (look.hair | 0);
    var hairTint = new T.Color(ex.hairColor || HAIR[Math.max(0, Math.min(4, hidx))]);
    // 바지: 따로 준 색(상대·심판) 또는 상의 색을 어둡게
    var bottom = ex.trunk ? new T.Color(ex.trunk).multiplyScalar(0.55) : topTint.clone().multiplyScalar(0.42);   // 트렁크 아래 바지는 더 어둡게
    H.mats.forEach(function (m) {
      var b = m.userData.base; if (!b || !m.color) return;
      var n = m.name || '', c = b.clone();
      // 남자 샘플(Sakurada Fumiriya): Tops = 셔츠, Bottoms = 바지, AccessoryNeck = 목 장식. 신발은 그대로
      // 옷 텍스처는 회색조라 색을 그대로 곱한다(흰 셔츠 부분 = 그 색의 밝은 톤, 조끼 = 짙은 톤)
      if (/Bottoms/i.test(n)) c.multiply(bottom);
      else if (/CLOTH/i.test(n) && !/Shoes/i.test(n)) c.multiply(topTint);
      else if (/HAIR/i.test(n)) c.multiply(hairTint);
      m.color.copy(c);
      // 그림자색: 기본은 색 × 따뜻한 갈색. 머리는 짙은 색이라 그대로면 거의 검정이 돼 카드가 가시처럼 보인다 → 밝게
      if (m.shadeColorFactor && WARM_SHADE) {
        if (/HAIR/i.test(n)) m.shadeColorFactor.copy(c).multiplyScalar(0.72).lerp(WARM_SHADE, 0.08);
        else m.shadeColorFactor.copy(c).multiply(WARM_SHADE);
      }
      // 머리 하이라이트(_spe 텍스처를 emissiveMap 으로 쓴다): 원본은 주황이라 흑발에 붉은 줄이 뜬다 → 머리색을 밝힌 은은한 광택으로
      if (/HAIR/i.test(n) && m.emissive) {
        m.emissive.copy(hairTint).lerp(white, 0.45).multiplyScalar(0.32);
        m.userData.em0 = m.emissive.clone();
      }
    });
    // 글러브·트렁크 색: 내 선수 = 장비 글러브 색 · 트렁크 = 로브 색(+티어) · 밴드 = 로브 포인트 색. 상대·심판은 opt 색
    if (H.gearMats) {
      var gl = gearOf(gear.glove || 'glove0') || { col: '#d8412f' };
      tone(H.gearMats.glove.color.set(ex.gloveCol || gl.col || '#d8412f'), T);
      H.gearMats.cuff.color.set('#efe7d8');
      var noG = !!ex.noGloves;
      H.gloves.forEach(function (g) { g.visible = !noG; });
    }
    (H.tkMats || []).forEach(function (m) {
      var u = m.userData.tk, tr = tone(ex.trunk ? new T.Color(ex.trunk) : topTint.clone(), T);
      m.color.setRGB(1, 1, 1); if (m.shadeColorFactor) m.shadeColorFactor.copy(WARM_SHADE || white);
      u.uTkTrunk.value.copy(tr);
      u.uTkBand.value.set(ex.trunkBand || robe.acc || '#efe7d8');
      u.uTkLeg.value.copy(tr).multiplyScalar(0.22).lerp(new T.Color('#1e1f25'), 0.6);   // 아래 다리: 트렁크 색을 띤 짙은 타이츠
    });
    // 오라(이펙트)
    var style = gearOf(gear.style || 'style0') || {};
    if (H.aura) { H.root.remove(H.aura); H.aura = null; }
    if (H.auraPts) { H.root.remove(H.auraPts); H.auraPts = null; }
    if (style.aura && !ex.noAura) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: R3D.soft(), color: style.aura, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      sp.scale.set(1.3, 1.5, 1); sp.position.set(0, 0.6, -0.15); sp.renderOrder = -2;
      H.root.add(sp); H.aura = sp;
      var pts = R3D.points(40, style.aura, 0.05); H.root.add(pts); H.auraPts = pts;
    }
    H.look = look; H.gear = gear;
  }

  /* ---------------- 포즈: 예전 오일러 표 → humanoid 본 ----------------
     예전 리그는 팔을 내린 자세가 기준(오프셋 0)이고, VRM 정규화 본은 T 포즈가 기준이다.
     팔은 기준 회전 B(T → 팔 내림)를 곱하고, 그 아래 관절은 B 로 켤레(B⁻¹·q·B)를 취해 같은 축으로 굽힌다. */
  var Q = null, BL = null, BR = null, BLi = null, BRi = null, _e = null, _q = null, _q2 = null, I = null;
  function initQ() {
    var T = R3D.T();
    _e = new T.Euler(); _q = new T.Quaternion(); _q2 = new T.Quaternion(); I = new T.Quaternion();
    BL = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -1.42)); BLi = BL.clone().invert();
    BR = new T.Quaternion().setFromEuler(new T.Euler(0, 0, 1.42)); BRi = BR.clone().invert();
    Q = true;
  }
  function qOf(o) { _e.set(o.rotation.x, o.rotation.y, o.rotation.z, 'XYZ'); return _q.setFromEuler(_e); }
  function put(H, bone, q) {
    var nd = H.humanoid.getNormalizedBoneNode(bone); if (!nd) return;
    nd.quaternion.copy(q);
    if (H.v0 && FLIP0) { nd.quaternion.x *= -1; nd.quaternion.z *= -1; }
  }
  function split(H, a, b, q, wa) {   // 한 관절 회전을 두 본에 나눈다(척추·목)
    _q2.copy(I).slerp(q, wa); put(H, a, _q2);
    if (H.humanoid.getNormalizedBoneNode(b)) { put(H, b, _q2); } else { put(H, a, q); }
  }
  function commit(H) {
    if (!Q) initQ();
    if (H.playback) { H.humanoid.update(); return; }   // KO 리플레이: 링이 녹화한 정규화 본을 그대로 쓴다
    var j = H.j, T = R3D.T();
    put(H, 'hips', qOf(j.hips));
    split(H, 'spine', 'chest', qOf(j.chest).clone(), 0.5);
    split(H, 'neck', 'head', qOf(j.head).clone(), 0.5);
    put(H, 'leftUpperArm', qOf(j.armL).clone().multiply(BL));
    put(H, 'rightUpperArm', qOf(j.armR).clone().multiply(BR));
    put(H, 'leftLowerArm', BLi.clone().multiply(qOf(j.foreL)).multiply(BL));
    put(H, 'rightLowerArm', BRi.clone().multiply(qOf(j.foreR)).multiply(BR));
    put(H, 'leftHand', BLi.clone().multiply(qOf(j.gloveL)).multiply(BL));
    put(H, 'rightHand', BRi.clone().multiply(qOf(j.gloveR)).multiply(BR));
    put(H, 'leftUpperLeg', qOf(j.legL)); put(H, 'rightUpperLeg', qOf(j.legR));
    put(H, 'leftLowerLeg', qOf(j.kneeL)); put(H, 'rightLowerLeg', qOf(j.kneeR));
    // 주먹: 손가락을 말아 쥔다
    FIST.forEach(function (n) { var nd = H.humanoid.getNormalizedBoneNode(n.b); if (nd) { nd.quaternion.setFromEuler(_e.set(0, n.y || 0, n.z)); } });
    var aw = applyAnim(H, T), down = H.anim && H.anim.c.name === 'down' ? 1 - aw : 1;   // 다운 클립이 몸을 눕히면 절차 눕히기는 뺀다
    var hipN = H.humanoid.getNormalizedBoneNode('hips');
    if (hipN) { if (H.hip0 == null) H.hip0 = hipN.position.y; hipN.position.y = H.hip0 + H.yoff / R3D.vrmScale + (aw ? aw * sampleY(H.anim.c, H.anim.t) * H.hip0 : 0); }
    H.humanoid.update();
    // 발 접지: 실제 발 본 높이를 재서 몸 전체를 캔버스(0)에 붙인다(점프·다운 자세는 제외)
    if (H.footL && !GROUND_SKIP[H.pose] && (H.downK || 0) < 0.05) {
      H.root.updateMatrixWorld(true);
      var ry = H.root.getWorldPosition(_v).y;
      var lo = Math.min(H.footL.getWorldPosition(_v2).y, H.footR ? H.footR.getWorldPosition(_v3).y : 1e9) - ry;
      var want = H.footRest * R3D.vrmScale - lo + H.body.position.y;
      H.footFix += (want - H.footFix) * 0.35;
    } else H.footFix += (0 - H.footFix) * 0.2;
    H.body.position.y = H.footFix + (H.downK || 0) * 0.1 * down;
    H.body.position.z = -(H.downK || 0) * 0.25 * down;
    H.body.rotation.x = -(H.downK || 0) * 1.45 * down;
    // 시선: 지금 화면의 카메라
    if (H.lookAt) {
      var cv = R3D.current && R3D.current();
      if (cv && cv.camera) { H.lookAt.target = cv.camera; H.lookAt.update(H._dt || 0.016); }
    }
  }
  var FLIP0 = false;   // three-vrm 정규화 본은 VRM0 도 같은 축(rotateVRM0 후) — 뒤집지 않는다
  var FIST = [];
  ['Index', 'Middle', 'Ring', 'Little'].forEach(function (f) {
    ['Proximal', 'Intermediate', 'Distal'].forEach(function (s) {
      FIST.push({ b: 'left' + f + s, z: -1.35 }); FIST.push({ b: 'right' + f + s, z: 1.35 });
    });
  });
  // 엄지: 주먹 앞으로 접어 넣는다(엄지척처럼 서지 않게)
  ['Metacarpal', 'Proximal', 'Intermediate', 'Distal'].forEach(function (s, i) {
    FIST.push({ b: 'leftThumb' + s, z: -0.35, y: i ? 0.75 : 0.45 }); FIST.push({ b: 'rightThumb' + s, z: 0.35, y: i ? -0.75 : -0.45 });
  });
  var _v = null, _v2 = null, _v3 = null;
  var GROUND_SKIP = { run: 1, walk: 1, win: 1, rope: 1, down: 1, sit: 1 };

  function setFace(H, ex, mouth) {
    var w = EXMAP[ex] || {};
    var key = ex + '|' + (mouth ? 1 : 0);
    if (H._fk === key) return; H._fk = key;
    H.morphMeshes.forEach(function (m) { if (m.morphTargetInfluences) for (var i = 0; i < m.morphTargetInfluences.length; i++) m.morphTargetInfluences[i] = 0; });
    function add(name, wt) {
      var list = H.EX[name] || H.EX[name.toLowerCase()]; if (!list) return;
      list.forEach(function (b) { b.ms.forEach(function (m) { if (m.morphTargetInfluences && m.morphTargetInfluences[b.i] != null) m.morphTargetInfluences[b.i] = Math.min(1, m.morphTargetInfluences[b.i] + b.w * wt); }); });
    }
    Object.keys(w).forEach(function (k) { add(k, w[k]); });
    if (mouth && !w.aa) add('aa', 0.45);
  }

  var _tmp = [0, 0, 0];
  var GUARDISH = { stance: 1, guard: 1, step: 1, back: 1, weave: 1, stun: 1 };
  function stepPose(H, dt, snap) {
    if (!_v) { var T = R3D.T(); _v = new T.Vector3(); _v2 = new T.Vector3(); _v3 = new T.Vector3(); }
    H.t += dt; H._dt = dt;
    stepAnim(H, dt);
    var tgt = P[H.pose] || P.idle;
    var k = snap ? 1 : Math.min(1, dt * H.speed);
    var t = H.t;
    var dyn = H.dyn || {};
    JOINTS.forEach(function (n) {
      var j = H.j[n];
      var a = tgt[n] || [0, 0, 0];
      _tmp[0] = a[0]; _tmp[1] = a[1]; _tmp[2] = a[2];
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
        if (n === 'armR') _tmp[0] += (Math.sin(t * 6.3) > 0 ? -0.15 : 0.95);
        if (n === 'foreR') _tmp[0] += (Math.sin(t * 6.3) > 0 ? 0 : -0.3);
      } else if (H.pose === 'ref') {
        if (n === 'chest') _tmp[1] += Math.sin(t * 1.7) * 0.06;
      } else if (H.pose === 'wave') {
        if (n === 'foreR') _tmp[1] += Math.sin(t * 8) * 0.5;
      } else if (n === 'chest') _tmp[0] += Math.sin(t * 2) * 0.03;
      // VRM 은 SD 피규어보다 팔다리가 길다: 가드 자세에선 팔을 덜 들어 주먹이 턱 높이에, 다리 벌림은 줄인다
      if (GUARDISH[H.pose] && (n === 'armL' || n === 'armR')) { _tmp[0] *= 0.58; _tmp[2] *= 0.3; }   // 팔꿈치를 몸에 붙인다
      if (n === 'legL' || n === 'legR') _tmp[0] *= 0.55;
      if (dyn[n]) { _tmp[0] += dyn[n][0]; _tmp[1] += dyn[n][1]; _tmp[2] += dyn[n][2]; }
      var c = H.cur[n];
      c[0] += (_tmp[0] - c[0]) * k; c[1] += (_tmp[1] - c[1]) * k; c[2] += (_tmp[2] - c[2]) * k;
      var r = H.rest[n];
      j.rotation.set(r.x + c[0], r.y + c[1], r.z + c[2]);
    });
    var yt = (tgt._y || 0);
    if (H.pose === 'stance' || H.pose === 'guard') yt += Math.abs(Math.sin(t * 3.1)) * 0.018 - 0.02;
    if (H.pose === 'run') yt += Math.abs(Math.sin(t * 11)) * 0.04;
    if (H.pose === 'rope') yt += Math.abs(Math.sin(t * 12)) * 0.06;
    if (H.pose === 'win') yt += Math.abs(Math.sin(t * 6)) * 0.05;
    H.yoff += (yt - H.yoff) * k;
    var down = tgt._down ? 1 : 0;
    H.downK = (H.downK || 0) + (down - (H.downK || 0)) * Math.min(1, dt * (down ? 5 : 3));
    if (H.mouth > 0) H.mouth -= dt;
    var ex = POSE_EXPR[H.pose] || 'neutral';
    if (H.mouth > 0 && ex === 'neutral') ex = 'hurt';
    if (H.exprT > 0) { H.exprT -= dt; ex = H.exprOv; }
    H.blinkT -= dt;
    if (H.blinkT < 0) { H.blinkT = 2.2 + Math.random() * 2.8; }
    if (ex === 'neutral' && H.blinkT < 0.12) ex = 'blink';
    setFace(H, ex, H.mouth > 0 || !!tgt._mouth);
    if (H.shadow) {
      var ry = H.root.rotation.y; H.shadow.rotation.y = -ry;
      var dK = H.downK, dir = H.shadowDir;
      var bx = -Math.sin(ry) * dK * 0.45, bz = -Math.cos(ry) * dK * 0.45;
      H.shContact.position.set(bx, 0, bz); H.shContact.scale.set(1 + dK * 0.8, 1 + dK * 1.6, 1);
      H.shCast.position.set(bx + dir[0] * 0.55, 0, bz + dir[1] * 0.55);
      var dl = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1]);
      H.shCast.scale.set(0.5 + dl * 1.3 + dK * 0.6, 0.42 + dK * 0.6, 1);
      H.shCast.rotation.z = Math.atan2(-dir[1], dir[0]);
    }
    if (H.aura) { H.aura.material.opacity = 0.42 + Math.sin(t * 3) * 0.12; }
    if (H.auraPts) {
      if (Math.random() < dt * 14) R3D.burst(H.auraPts, { x: (Math.random() - 0.5) * 0.5, y: 0.1 + Math.random() * 0.6, z: (Math.random() - 0.5) * 0.3 }, 1, 0.15, 0.5, 1.1);
      R3D.stepPoints(H.auraPts, dt, -0.2);
    }
    flashStep(H, dt);
    if (snap) commit(H);
  }
  // 피격 순간 번쩍임(MToon emissive): 히트스톱 동안에도 링이 dt=0 으로 불러 맞는 순간부터 켜진다
  function flashStep(H, dt) {
    if (H.flash > 0 || H._flashOn) {
      H.flash -= dt;
      var f2 = Math.max(0, H.flash) * 2.5;
      H.mats.forEach(function (m) {
        if (!m.emissive) return;
        if (!m.userData.em0) m.userData.em0 = m.emissive.clone();
        // 맞은 첫 순간은 하얗게, 이어서 붉게 식는다
        var hot = Math.max(0, Math.min(1, (H.flash - 0.14) / 0.12));
        m.emissive.copy(m.userData.em0); m.emissive.r += f2 * 0.62; m.emissive.g += f2 * (0.14 + 0.5 * hot); m.emissive.b += f2 * (0.1 + 0.48 * hot);
      });
      H._flashOn = H.flash > 0;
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
