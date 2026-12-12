// Electron preload — 지금은 최소 정보만 노출한다 (Node API 는 페이지에 절대 넘기지 않는다).
// 세이브 백업 파일(userData/saves/backup.json) 미러는 다음 단계에서 ipc 로 추가한다.
'use strict';
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('BoxDesktop', {
  desktop: true,
  platform: process.platform,
  version: '9.8.0'
});
