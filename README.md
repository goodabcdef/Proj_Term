# 학습 계획 관리

`Proj_Term`은 React와 JavaScript로 만든 학습 계획 관리 서비스입니다. 이메일로 가입하고 본인 학습 계획을 등록·수정·삭제할 수 있습니다. 완료한 계획은 완료 표시를 해제한 뒤 수정할 수 있습니다.

## Firebase 설정

1. Firebase 프로젝트에 웹 앱을 등록합니다.
2. Authentication에서 이메일/비밀번호 제공자를 활성화합니다.
3. Cloud Firestore 기본 데이터베이스를 프로덕션 모드로 생성합니다.
4. `.env.example`을 `.env.local`로 복사하고 웹 앱의 구성 값을 입력합니다.
5. Firestore 콘솔의 **규칙** 탭에서 `firestore.rules`의 내용을 게시합니다. Firebase CLI에 로그인했다면 아래처럼 프로젝트 ID를 지정해서 배포할 수 있습니다.

```powershell
npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID
```

웹 앱 구성 값은 서비스 계정 키와 별개입니다. 서비스 계정 키와 채점용 비밀번호는 저장소에 올리지 않습니다.

## 로컬 실행

Node.js 22.12 이상을 사용합니다.

```powershell
npm ci
npm run dev
```

터미널에 출력된 로컬 주소를 브라우저에서 엽니다. 학습 계획은 Firestore의 `users/{uid}/plans/{planId}`에 저장됩니다.

## 에뮬레이터에서 실행

Firebase Emulator Suite와 Firestore 에뮬레이터를 실행할 수 있는 Java가 필요합니다. 두 터미널에서 각각 아래 명령을 실행합니다.

```powershell
npx firebase-tools emulators:start --only auth,firestore --project demo-study-plan
```

```powershell
$env:VITE_FIREBASE_EMULATORS = 'true'
npm run dev
```

에뮬레이터를 종료한 뒤 같은 터미널에서 실제 Firebase를 사용하려면 `Remove-Item Env:VITE_FIREBASE_EMULATORS`로 설정을 해제합니다. 프로덕션 빌드는 에뮬레이터에 연결하지 않습니다.

## 테스트와 빌드

```powershell
npm test
npm run build
```

빌드 결과물은 `dist/`에 생성됩니다. JCloud에서는 이 폴더의 내용을 정적 파일로 제공합니다.

Firebase 에뮬레이터에서 소유자의 등록·수정·삭제, 비로그인 및 다른 계정의 접근 거절, 완료 상태 변경 규칙을 검증할 수 있습니다.

```powershell
npx firebase-tools emulators:exec --only auth,firestore --project demo-study-plan "node --test checks/firebase.mjs"
```

## GitHub Actions

`main`에 푸시하거나 `main`을 대상으로 PR을 열면 자동 설치, 단위 테스트, 프런트엔드 빌드, Firebase 접근 규칙 테스트가 실행됩니다. 접근 규칙 테스트는 로컬 에뮬레이터와 `demo-study-plan` 프로젝트 ID를 사용합니다.

## JCloud 배포

프런트엔드는 JCloud 인스턴스에서 Nginx로 제공됩니다. `npm run build`로 생성한 `dist/`만 웹 루트에 배포하며 Firebase 인증·저장은 기존 Firebase 프로젝트를 사용합니다.

[배포된 학습 계획 서비스](http://s.jedutools.io:23080/)

학교가 할당한 이 주소는 HTTP입니다. 시연에는 다른 서비스와 비밀번호를 공유하지 않는 과제용 계정을 사용합니다.

## 남은 작업

- 실제 Firebase 프로젝트에 규칙을 게시하고 계정별 동작 확인
- 디자인 패턴 적용 근거와 검증 결과를 보고서에 정리
- GitHub Actions, JCloud 배포, 시연 영상 준비
