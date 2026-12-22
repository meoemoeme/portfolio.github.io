# Portfolio Console

SolidJS + TypeScript + Vite로 만든 GitHub Pages용 프로젝트 관리 대시보드입니다.

## 주요 기능
- 프로젝트 추가 / 수정 / 삭제
- GitHub 저장소, 설명, 기술 스택, 배포 방식, 배포 URL, 인프라 메모 관리
- 배포 URL의 브라우저 HTTP 요청을 통한 온라인 / 오프라인 / 확인 필요 표시
- 검색 및 상태 필터
- 프로젝트 JSON 내보내기 / 가져오기
- 반응형 레이아웃

## 로컬 개발
```bash
npm install
npm run dev
```

## 프로덕션 빌드
```bash
npm run build
npm run preview
```

빌드 결과물은 `dist/`에 생성됩니다. Vite의 `base`는 이 저장소의 GitHub Pages 프로젝트 경로인 `/portfolio.github.io/`로 설정되어 있습니다.

## GitHub Pages 배포
`.github/workflows/dist.yml`이 `main` 브랜치 push 또는 수동 실행 시 의존성 설치, 프로덕션 빌드, `dist/` 업로드 및 Pages 배포를 수행합니다.

저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정하세요.

## 데이터 및 상태 확인 주의사항
프로젝트 데이터는 현재 브라우저의 `localStorage`에 저장되며 브라우저/기기 간 자동 동기화되지 않습니다. JSON 내보내기/가져오기로 백업할 수 있습니다.

상태 확인은 브라우저에서 대상 URL로 직접 요청하므로 CORS 또는 네트워크 제한으로 확인이 불가능할 수 있습니다. 이 경우 오프라인으로 단정하지 않고 ‘확인 필요’로 표시합니다. 실제 모니터링에는 서버 측 헬스체크 API가 필요합니다.
