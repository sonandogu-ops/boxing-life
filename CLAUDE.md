# 링 위의 계절 (boxing-life) — Claude Code 작업 가이드

모바일 세로 전용(390×844) 복싱 인생 시뮬레이션 게임입니다. 별도 빌드 없이 `index.html` 하나로 실행됩니다.

## 바로 게임 실행·확인하기

- **로컬 미리보기 서버**: `npm run serve` (`node tools/static-server.mjs . 8080` → `http://127.0.0.1:8080`)
- `.claude/launch.json`에 미리보기 설정이 들어 있어, Claude Code 미리보기 패널에서 **바로 게임을 띄워 플레이·확인**할 수 있습니다.
- 화면 확인 시 모바일 세로 비율(**390×844**) 기준으로 확인해 주세요.

## 수정 & 반영 규칙

- **레이어 구조**: 최신 기능은 `tools/v93x.css`, `tools/v93x.js`에 작성하고 해당 `tools/v93x-embed.py`를 실행해 `index.html`에 임베드합니다.
  - v9.37 (집안·부동산): `tools/v937.css`, `tools/v937.js`, `tools/v937-embed.py`
  - v9.36 (UI 통일·아이콘·미트 연동·PWA/광고 스텁): `tools/v936.css`, `tools/v936.js`, `tools/v936-embed.py`
  - v9.35 (애인 등급별 버프): `tools/v935.css`, `tools/v935.js`, `tools/v935-embed.py`
  - v9.34 (스토어급 비주얼·미트치기): `tools/v934.css`, `tools/v934.js`, `tools/v934-embed.py`
  - v9.33 (프로필·인연 도감·룰렛): `tools/v933.css`, `tools/v933.js`, `tools/v933-embed.py`
- **에셋**: `assets/v933/` ~ `assets/v937/` (각 폴더의 `manifest.json` 기준)
- **세이브 보존 필수**: 기존 `BOX96` / `S.v933` / `S.v934` / `S.v936` / `S.v937` 및 `localStorage` 키(`boxing-life.save.v1` 등)를 깨뜨리지 않습니다.
- **테스트**: `npm test` (단일 테스트 예: `node --test tests/e2e/v937.test.mjs`)
- **스크린샷**: `node tools/shots-v937.mjs` (390×844 확인용)
- **브랜치 규칙**: `main`에 직접 푸시·머지하지 말고 작업 브랜치에서 PR을 열어 확인 후 머지합니다.
