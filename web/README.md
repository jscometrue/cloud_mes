# JSCORP MES Web

MENU FILE(MES_MENU.json) 기반 웹 프로그램입니다.

## 실행 방법

- **배치 파일 (가장 간단):** `run.bat` 더블클릭  
  - Node.js(npx) 또는 Python 있으면 서버가 자동 실행되고, 수 초 후 브라우저가 열립니다.  
  - 서버 종료: 실행한 명령 창에서 `Ctrl+C`

- **수동 실행:** `file://` 로 직접 열면 `MES_MENU.json` 로드가 차단될 수 있으므로 로컬 서버 사용 권장.
  - VS Code / Cursor: `Live Server` 확장으로 `index.html` 실행
  - 터미널: `cd web` 후 `npx serve . -l 3050` 또는 `python -m http.server 8050` → 브라우저에서 `http://localhost:3050` 또는 `http://localhost:8050` 접속

## 구성

- **상단:** 회사명 JSCORP, 메뉴(대시보드, 생산관리, 품질관리 등) — MES_MENU.json 기준
- **스타일:** 검은색 배경, 흰색 글씨, Cursor 스타일 폰트(Segoe UI 등) 13px 기준
- **개인화(⚙ 개인화):** 레이아웃(기본/컴팩트/와이드), 폰트 색상, 폰트 크기, 배경 색상 — 적용/초기화 후 localStorage에 저장

## 파일

- `index.html` — 메인 페이지
- `styles.css` — 전역 스타일, 개인화 변수
- `app.js` — 메뉴 로드·렌더링, 화면 전환, 개인화 적용/저장
- `MES_MENU.json` — 메뉴/기능 정의(상위 폴더와 동기화 후 사용)
