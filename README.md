# 시바산 AI 피부 진단 앱

얼굴 사진을 찍거나 고르면 AI(Claude)가 피부 상태 7가지 항목을 분석하고, 결과에 맞는 시바산 제품을 추천하는 iOS/Android 앱입니다.

```
app/      Expo(React Native) 모바일 앱
server/   AI 분석 서버 (API 키를 앱에 넣지 않기 위해 따로 둠)
server/products.json   추천에 쓰는 시바산 제품 목록
```

## 1. 분석 서버 켜기

Node.js 20 이상이 필요해요. Anthropic API 키는 https://console.anthropic.com 에서 발급받아요.

```bash
cd server
npm install
cp .env.example .env        # .env 파일을 열어 ANTHROPIC_API_KEY= 뒤에 키 붙여넣기
npm start                   # http://localhost:8787
```

- `GET /health` 상태 확인, `GET /products` 제품 목록, `POST /analyze` 사진 분석
- 모델: `claude-opus-5-5`. 안전 필터가 요청을 거절하면 서버 측 대체 모델로 자동 재시도하도록(`fallbacks: "default"`) 켜 두었어요.
- 실제 서비스에서는 이 서버를 Render, Fly.io, Cloud Run 같은 곳에 올리고 HTTPS 주소를 앱에 넣어 주세요.

## 2. 앱 실행하기 (개발용)

```bash
cd app
npm install
cp .env.example .env        # EXPO_PUBLIC_API_URL 을 서버 주소로 바꾸기
npx expo start
```

휴대폰에 **Expo Go** 앱을 깔고 터미널의 QR 코드를 찍으면 바로 실행돼요. 서버 주소는 휴대폰에서 접속 가능한 주소여야 해요(같은 와이파이의 컴퓨터 IP, 예: `http://192.168.0.10:8787`). 서버 없이도 "예시 결과 먼저 보기"로 화면을 둘러볼 수 있어요.

## 3. 설치 파일 만들기 / 스토어 등록

[EAS Build](https://docs.expo.dev/build/introduction/)를 쓰면 Xcode나 Android Studio 없이 클라우드에서 빌드돼요. Expo 계정이 필요해요.

```bash
cd app
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform android   # 바로 설치 가능한 APK
npx eas-cli@latest build --profile production --platform all    # 스토어 제출용
npx eas-cli@latest submit --platform ios                         # App Store (Apple 개발자 계정 필요, 연 $99)
npx eas-cli@latest submit --platform android                     # Google Play (개발자 계정 필요, 1회 $25)
```

앱 ID는 `com.shibasan.skin`으로 잡아 두었어요. 실제 회사 도메인에 맞게 `app/app.json`에서 바꿔 주세요. 아이콘은 Expo 기본 이미지라 `app/assets/`의 파일을 시바산 로고로 바꿔야 해요.

## 4. 분석 서버를 클라우드에 올리기 (Render)

컴퓨터를 켜 두지 않아도 앱이 동작하게 하려면 서버를 클라우드에 올려요. 저장소에 `render.yaml`이 들어 있어서 클릭 몇 번이면 돼요.

1. https://render.com 에 GitHub 계정으로 가입해요.
2. Dashboard → **New** → **Blueprint**를 누르고 `civasan-skin-app` 저장소를 골라요.
3. `ANTHROPIC_API_KEY` 칸에 API 키를 붙여넣고 **Apply**를 눌러요. (`APP_TOKEN`은 자동으로 만들어져요.)
4. 배포가 끝나면 `https://civasan-skin-server-xxxx.onrender.com` 같은 주소가 생겨요. 주소 뒤에 `/health`를 붙여 열었을 때 `{"ok":true}`가 보이면 성공이에요.
5. Render의 서비스 → **Environment**에서 `APP_TOKEN` 값을 복사해 두세요. 앱 빌드할 때 필요해요.

지금은 테스트용 무료 요금제(`plan: free`)로 잡혀 있어요. 무료는 15분쯤 안 쓰면 잠들어서, 잠든 뒤 첫 분석이 1분쯤 늦어요. 실제 서비스할 때는 `render.yaml`의 `plan`을 `starter`(유료, 항상 켜짐)로 바꾸세요.

서버 보호: `APP_TOKEN`이 맞지 않는 요청은 거절하고, IP 하나당 한 시간에 `RATE_LIMIT_PER_HOUR`번(기본 20번)까지만 분석해요.

## 5. 휴대폰에 설치할 APK 만들기 (컴퓨터 없이)

GitHub가 대신 안드로이드 설치 파일(APK)을 만들어 줘요. Expo 계정이나 개발 도구는 필요 없어요.

1. (처음 한 번) 저장소 **Settings → Secrets and variables → Actions → New repository secret**에서 이름 `APP_TOKEN`, 값은 Render의 `APP_TOKEN` 값을 넣어요.
2. 저장소 **Actions → "Android APK 만들기" → Run workflow**를 누르고, 서버 주소(예: `https://civasan-skin-server.onrender.com`)를 넣고 실행해요.
3. 15~20분 뒤 실행이 끝나면 그 화면 아래 **Artifacts**의 `civasan-skin-apk`를 내려받아요(zip 안에 APK가 있어요).
4. 안드로이드 폰에서 APK를 열어 설치해요. "출처를 알 수 없는 앱" 설치를 허용해야 할 수 있어요.

이 APK는 테스트용 서명이에요. Google Play에 올릴 때는 3번의 EAS Build로 정식 서명된 파일을 만들어야 해요. 아이폰은 Apple 정책상 이렇게 직접 설치할 수 없어서 TestFlight(Apple 개발자 계정 필요)를 써야 해요.

## 제품 목록 고치기

`server/products.json`만 고치면 앱을 다시 빌드하지 않아도 추천이 바뀌어요. AI는 이 목록 안에서만 고르고, 서버가 목록에 없는 id는 버려요.

현재 목록은 시바산 공식몰(https://sbuthetic.com/)에 표시된 제품명, 용량, 가격, 성분을 2026년 11월 23일에 옮긴 것입니다. 가격은 할인·사은품 구성에 따라 달라질 수 있고, 성분이 공개되지 않은 제품은 `keyIngredients`가 비어 있어요. 에스테틱 전문가용 제품(트리트먼트 키트, 필링, 디바이스)은 홈케어 추천에서 뺐어요.

## 주의

이 앱은 참고용 미용 분석이며 의학적 진단을 대신하지 않아요. 화장품·의료기기 표시 광고 규정에 맞게 앱 문구와 스토어 설명을 검토하세요.
