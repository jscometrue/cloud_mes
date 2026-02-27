# JSCORP MES Desktop (Electron)

이 폴더는 `web` 폴더에 있는 JSCORP MES 웹 애플리케이션을 **Electron 실행 파일(Windows .exe)** 로 감싸기 위한 프로젝트입니다.

## 1. 사전 조건

- Node.js (LTS 버전) 설치
- 이 프로젝트 루트: `C:\Cursor\MES`

## 2. 개발 실행 (브라우저 대신 데스크톱 창으로 실행)

```bash
cd C:\Cursor\MES\electron
npm install
npm run start
```

- 첫 실행 시 `npm install` 을 실행하여 `electron`, `electron-builder` 패키지를 설치합니다.
- `npm run start` 를 실행하면 Electron 창이 열리고, 내부에서 `../web/index.html` 을 로드합니다.

## 3. Windows 실행파일(.exe) 빌드

```bash
cd C:\Cursor\MES\electron
npm install
npm run dist
```

- `dist` 폴더 아래에 `JSCORP MES Setup x.y.z.exe` 와 같은 설치 파일이 생성됩니다.
- 생성된 설치 파일을 다른 PC로 복사하여 실행하면, JSCORP MES 데스크톱 앱을 설치할 수 있습니다.

> 참고: `build` 설정은 `package.json` 의 `"build"` 섹션에 정의되어 있으며, 기본적으로 Windows(NSIS) 인스톨러를 생성하도록 되어 있습니다.

## 4. 구조

- `main.js`  
  - Electron 메인 프로세스 진입점입니다.  
  - `BrowserWindow` 를 생성하고 `../web/index.html` 을 로드합니다.

- `preload.js`  
  - 렌더러(브라우저)와 메인 프로세스 사이의 브리지 역할을 위한 파일입니다.  
  - 현재는 최소한의 정보(`JSCORP_MES.version`)만 노출하고 있으며, 추후 필요 시 확장 가능합니다.

- `package.json`  
  - `npm run start` : 개발용 실행  
  - `npm run pack` : 폴더 기반 패키징(테스트용)  
  - `npm run dist` : 설치파일(.exe) 빌드

