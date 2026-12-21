# NEON DRIFT (`demo-game`)

별도 빌드나 패키지 설치 없이 브라우저에서 바로 실행하고 정적 호스팅으로 즉시 배포할 수 있는 웹 아케이드 게임입니다.

## 바로 실행하기

1. `index.html` 파일을 브라우저로 직접 열기
2. 또는 로컬 서버로 실행:

```powershell
npx serve .
```

## 조작 방법

- **이동**: `WASD` / 방향키 / 마우스 또는 터치 드래그
- **펄스 노바 스킬**: `Space` 또는 상단 `NOVA` 버튼 (에너지 오브를 모아 게이지 100% 달성 시 사용)
- **일시정지**: `P` 또는 상단 `PAUSE` 버튼

## 배포 방법

정적 파일(`index.html`, `style.css`, `game.js`)만으로 구성되어 있어 아래 플랫폼 어디든 바로 배포할 수 있습니다.

- **Cloudflare Pages**: `npx wrangler pages deploy . --project-name demo-game`
- **Vercel**: `npx vercel --prod`
- **Netlify**: `npx netlify deploy --prod --dir .`
- **GitHub Pages**: 저장소에 푸시 후 Settings > Pages에서 브랜치 선택
