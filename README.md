# Tab Book

작업 중인 탭들을 단축키 하나로 저장하고 쉽게 불러올 수 있는 Chrome 확장 프로그램

## 주요 기능

### 탭 저장
- `Alt+S` : 현재 탭 저장
- `Alt+Shift+S` : 현재 창의 모든 탭 저장
- `Alt+N` : 팝업 열기
- 팝업 UI의 버튼을 통한 저장
- 중복 URL 자동 방지 (같은 URL은 한 번만 저장)

### 카테고리 관리
- 카테고리 생성 / 이름 변경 / 삭제
- 드래그 앤 드롭으로 카테고리 순서 변경
- 활성 카테고리 드롭다운 선택 (단축키 저장 시 사용될 카테고리)
- 기본 카테고리: "기본"
- 카테고리 삭제 시 저장된 링크는 휴지통으로 이동 (원래 카테고리가 없으면 활성 카테고리로 복구)

### URL 관리
- 클릭으로 새 탭에서 열기
- 연필 버튼으로 제목/URL 편집
- 드래그 앤 드롭으로 URL 순서 변경 및 카테고리 간 이동
- 삭제 시 휴지통으로 이동 / 복원 가능
- "전체 열기" 버튼으로 카테고리 내 모든 URL 한번에 열기

### 데이터 저장
- Chrome Sync Storage 사용 (기기 간 동기화)
- 카테고리별로 키를 나눠 저장 (sync 저장소의 키당 8KB 제한 회피). 저장 실패 시 안내 후 화면을 저장소 값으로 되돌림

## 기술 스택

- Vanilla JavaScript (ES6 Modules)
- Chrome Extensions API (Manifest V3)
- Chrome Storage Sync API
- 커스텀 상태관리 (단일 스토어 + 구독)

## 프로젝트 구조

```
tab_book/
├── popup.html / popup.js   # 팝업 UI / 진입점 (단축키 카테고리 선택 화면 포함)
├── background.js           # 서비스 워커 (단축키 처리, 탭 열기, 알림)
├── loadData.js             # 메인 화면 초기화 (한 번만 등록) 및 저장소 변경 구독
├── build.js                # manifest 생성 + 웹스토어 zip 빌드
├── manifest.template.json  # manifest 원본 (version 은 여기서 수정)
├── css/popup.css           # 라이트/다크 테마 (CSS 변수)
├── _locales/{ko,en}/       # manifest 다국어 (확장 이름·설명·단축키 설명). 브라우저 언어를 따르고 기본은 en
└── src/
    ├── constants.js        # "기본", "휴지통" 등 고정 카테고리 이름
    ├── storage.js          # chrome.storage.sync 접근 (읽기/쓰기/이전) — popup·background 공용
    ├── store.js            # commit(): 화면 상태 갱신 + 저장 + 실패 시 롤백
    ├── useState.js         # 단일 상태 스토어
    ├── activeCategory/     # 활성 카테고리 드롭다운, 저장 버튼
    ├── category/           # 카테고리 렌더링/CRUD/설정 메뉴/전체 열기·삭제/휴지통
    ├── saveurl/            # URL 목록 렌더링 및 CRUD
    ├── common/             # 모달(confirm.js), 드래그앤드롭, 토스트, 공통 버튼
    ├── i18n/               # 팝업 화면 다국어 (ko/en, 설정에서 직접 전환 가능)
    └── user/toolTip.js     # 설정 패널 (가이드, 언어, 빠른 저장, 다크 모드)
```

## 빌드 및 실행

Node.js만 있으면 됩니다 (npm 설치 불필요).

```bash
node build.js
```

- `manifest.json` 생성 → 개발용. `chrome://extensions` → 개발자 모드 → **압축해제된 확장 프로그램 로드**로 프로젝트 폴더를 엽니다.
  - `secrets.json`(`{ "EXTENSION_KEY": "..." }`)이 있으면 key를 넣어 확장 ID를 고정하고, 없으면 key 없이 만듭니다.
- `dist/tab-book-<버전>.zip` 생성 → **Chrome 웹스토어 업로드용**. key는 넣지 않습니다 (스토어가 ID 관리).
  - 배포에 필요한 파일만 담고(README·템플릿·빌드 스크립트·secrets 제외), import 경로·아이콘·`_locales` 키가 빠지지 않았는지 검사합니다.

### 웹스토어 배포 순서
1. `manifest.template.json`의 `version`을 올립니다 (이미 올라간 버전보다 높아야 함).
2. `node build.js`
3. [개발자 대시보드](https://chrome.google.com/webstore/devconsole)에서 `dist/` 의 zip을 업로드하고 심사를 제출합니다.

## 데이터 구조 (Chrome Storage Sync)

```json
{
  "categories": ["기본", "카테고리명"],
  "activeCategory": "기본",
  "urls:기본": [{ "title": "Google", "url": "https://google.com" }],
  "urls:카테고리명": [],
  "urls:휴지통": [{ "title": "Old Site", "url": "...", "beforeCategory": "기본" }],
  "locale": "ko",
  "quickSave": false,
  "darkMode": false
}
```

- 예전 형식(`savedUrls` 한 키)은 팝업/백그라운드가 처음 읽을 때 자동으로 위 형식으로 이전됩니다.
- 제한: 카테고리 하나당 약 8KB(긴 URL 기준 50~80개), 전체 약 100KB.
- 휴지통이 8KB에 가까워지면 오래된 항목부터 자동으로 비워집니다 (휴지통이 꽉 차서 삭제가 막히지 않도록).
- 여러 기기에서 쓰는 경우 모든 기기를 같은 버전으로 업데이트해야 합니다. 예전 버전 기기가 저장한 내용은 새 형식 데이터를 덮어쓰지 않도록 무시됩니다.
