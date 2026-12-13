// three.js + GLTFLoader + SkeletonUtils + @pixiv/three-vrm 을 클래식 스크립트(IIFE) 한 파일로 묶는다 → window.THREE
// (three-vrm 은 npm 에 UMD 빌드가 없어 CDN 대신 여기서 번들한다. three 인스턴스는 하나만: three-vrm 의 'three' import 도 같은 모듈로 묶인다)
// 결과물은 커밋해서 런타임엔 빌드가 필요 없다. 사용: node tools/build-three.mjs
import { build } from 'esbuild';
import path from 'node:path';
const threeDir = path.resolve('node_modules/three');
const r = await build({
  stdin: {
    contents: "import * as T from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';\n" +
      "import * as SU from 'three/examples/jsm/utils/SkeletonUtils.js';\n" +
      "import * as VRM from '@pixiv/three-vrm';\n" +
      "window.THREE = Object.assign({}, T, { GLTFLoader, SkeletonUtils: SU, VRM });",
    resolveDir: process.cwd(), loader: 'js'
  },
  bundle: true, minify: true, format: 'iife', target: ['es2019'],
  // 어떤 경로에서 'three' 를 불러도 루트의 node_modules/three 하나로 (중복 three 금지)
  alias: { three: threeDir },
  metafile: true,
  outfile: 'assets/3d/lib/three.min.js', legalComments: 'inline'
});
const threeCopies = new Set(Object.keys(r.metafile.inputs).filter(f => /node_modules\/three\/build\//.test(f)).map(f => f.split('node_modules/three/')[0]));
if (threeCopies.size !== 1) throw new Error('three 가 ' + threeCopies.size + '벌 묶였다: ' + [...threeCopies].join(', '));
console.log('ok assets/3d/lib/three.min.js (three 1벌, three-vrm 포함)');
