// three.js + GLTFLoader 를 IIFE 한 파일로 묶는다 (window.THREE). 결과물은 커밋해서 런타임엔 빌드가 필요 없다.
// 사용: node tools/build-three.mjs
import { build } from 'esbuild';
await build({
  stdin: {
    contents: "import * as T from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';\n" +
      "import * as SU from 'three/examples/jsm/utils/SkeletonUtils.js';\n" +
      "window.THREE = Object.assign({}, T, { GLTFLoader, SkeletonUtils: SU });",
    resolveDir: process.cwd(), loader: 'js'
  },
  bundle: true, minify: true, format: 'iife', target: ['es2019'],
  outfile: 'assets/3d/lib/three.min.js', legalComments: 'inline'
});
console.log('ok assets/3d/lib/three.min.js');
