# 한민석 HAN MINSEOK — Portfolio

영상감독·편집자 한민석의 포트폴리오 정적 웹사이트. 빌드 도구 없이 그대로 정적 호스팅(GitHub Pages, Netlify, Vercel, S3 등)에 올려 서비스할 수 있다.

## 구조

```
index.html                 페이지 (HTML + 링크: CSS/JS/데이터)
assets/
  css/style.css            Cinematic Editorial 스타일 (다크 모노크롬, 반응형)
  js/app.js                작품 렌더 · 필터 · 점진 로드 · 작품 모달 · 히어로 슬라이드
  data/works.json          작품 61개 · 영상 링크 148개 (YouTube 57 · Drive 91)
  hero/hero-1..5.jpg       히어로 배경 스틸 (1600px, 교차 페이드 + 켄번즈)
  thumbs/01..61.jpg        작품 썸네일 (960×540 전부 실제 프레임)
  logos/*                  공식 클라이언트 로고 17종 (SVG/투명 PNG; SM 산하 아티스트는 SM 1개로 통합, PARABLE 포함)
  favicon.svg
.nojekyll                  GitHub Pages Jekyll 비활성화
```

## 고치기

- 원천 데이터는 `work/portfolio/projects.py`(61개 작품·148개 링크, 5카테고리: artist/brand/interview/public/wedding). 손댄 뒤 `work/portfolio/rebuild_portfolio.py` → `python3 work/portfolio/src/build.py`를 실행하면
  - `work/portfolio-site/` (이 사이트)
  - `mini-apps/portfolio/index.html` (Pickle 미니앱)
  - `downloads/hanminseok-portfolio.html` (이미지 data URI 내장 단독 HTML)
  세 가지가 한 번에 다시 만들어진다.
- 로고 교체: `work/portfolio/logos/`의 파일을 바꾸고 `work/portfolio/src/build.py`의 `LOGOS` 목록(광학 크기 `s` 포함)을 수정한 뒤 빌드.
- 썸네일 수동 보완: `work/portfolio/custom_thumbs/<작품 제목>.jpg`를 넣으면 `rebuild_portfolio.py`가 그 프레임을 우선 사용한다.
- YouTube 링크 우선: `projects.py`의 링크 ID가 `yt:<videoId>`면 유튜브 URL, 아니면 Drive file id. 모달은 유튜브 링크가 있는 작품에 임베드 플레이어를 띄운다(미니앱은 네트워크 차단이라 썸네일+YouTube 링크만).
- 히어로 스틸: `work/portfolio/assets/hero/hero-1..5.jpg` 교체(16:9, 1600px 권장).

## 배포

GitHub Pages 루트 사이트: <https://gksalstjr122-art.github.io/> (저장소 `gksalstjr122-art.github.io`, `main` 브랜치 루트).
다른 호스팅에 올릴 때는 이 폴더 전체를 그대로 업로드하면 된다.

## 접근성 · 성능 메모

- 모든 인터랙션은 키보드로 동작(카드 Enter/Space, 모달 Esc·←/→, 필터 버튼 aria-pressed).
- `prefers-reduced-motion`이면 자동 슬라이드·켄번즈·리빌을 끈다.
- 썸네일은 `loading="lazy"`, 히어로 첫 컷만 `fetchpriority="high"`.
- 외부 의존: Google Fonts(Inter Tight, Instrument Serif, JetBrains Mono) + Pretendard CDN. 네트워크가 없으면 시스템 폰트로 자연스럽게 대체된다.
