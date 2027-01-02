# Google Play 출시 순서

2027-01-01에 코드와 공식 문서를 확인해 정리했습니다. 키, 비밀번호, SMTP 정보는 저장소·채팅·이슈에 올리지 마세요.

## 직접 하실 일

### 1. 먼저 정하기

- [ ] **개발자 이름과 공개 문의 이메일.** 처리방침과 스토어에 그대로 공개됩니다.
- [ ] **앱 식별자 `com.hankan.app`을 계속 쓸지.** Play에 처음 올린 뒤에는 바꿀 수 없습니다. 이미 다른 앱이 쓰고 있는지는 확인하지 못했고, Play Console에 첫 파일을 올릴 때 알 수 있습니다.
- [ ] **개발자 계정.** 2023년 11월 13일 이후 만든 개인 계정은 테스터 12명 이상이 14일 연속 참여한 비공개 테스트를 마쳐야 정식 출시를 신청할 수 있습니다. [공식 안내](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)

### 2. 인증 메일 바꾸기

현재 기본 메일은 Supabase 팀원 주소로만, 시간당 2통까지 발송됩니다. 일반 사용자는 가입 메일을 받지 못합니다. [공식 안내](https://supabase.com/docs/guides/auth/auth-smtp)

- [ ] 메일 발송 업체(Resend, Brevo, Amazon SES 등)에 가입하고 보내는 도메인을 인증합니다.
- [ ] Supabase 대시보드의 Authentication 설정에서 custom SMTP를 켜고, 업체가 준 값을 직접 입력합니다.
- [ ] 발송 한도를 확인합니다. 대시보드에서 켜면 시간당 30통으로 시작합니다.
- [ ] 팀원이 아닌 이메일로 가입해 메일 수신, 인증, 로그인을 확인합니다.
- [ ] 업체 이름과 국가를 처리방침 6항에 적습니다.

### 3. 계정 삭제 기능 배포하기

Play는 가입 기능이 있는 앱에 **앱 안의 계정 삭제**와 **앱 없이 요청할 수 있는 웹 주소**를 모두 요구합니다. [공식 안내](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)

앱 기능은 main에 병합했고, 웹 삭제 페이지도 열려 있습니다: https://hankan.hunyoung529.workers.dev/delete-account/

- [ ] [계정 삭제 문서](account-deletion.md)의 순서대로 서버에 적용합니다. 적용 전에는 앱과 웹 모두 실제로 삭제되지 않습니다.
- [ ] 시험 계정으로 앱과 웹에서 각각 삭제되는지 확인합니다.
- [ ] 위 주소를 Play Console의 계정 삭제 URL에 입력합니다.

### 4. 개인정보처리방침 게시하기

- [ ] [한국어](privacy-policy.ko.md)·[영어](privacy-policy.en.md) 초안의 `[확인 필요]`와 `[TO CONFIRM]`을 모두 채웁니다. 국외 이전, 처리 근거, 가입 시 동의는 전문가 검토를 권합니다.
- [ ] 로그인 없이 누구나 열 수 있는 웹 주소에 게시합니다. PDF는 쓸 수 없습니다. 계정 삭제 페이지와 같은 Cloudflare 프로젝트에 올릴 수 있습니다. 새로 배포할 때 `delete-account/`와 `_headers`도 함께 올려야 삭제 페이지가 사라지지 않습니다.
- [ ] 앱 설정 화면에도 처리방침 링크를 넣습니다. Play의 필수 항목이며, 주소가 정해진 뒤 코드에 추가해야 합니다. [공식 안내](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en-GB)

### 5. 출시용 서명 키 만들기

지금 빌드는 누구나 가진 Expo 개발용 키로 서명되어 Play에 올릴 수 없습니다.

- [ ] 저장소 **밖의** 폴더에서 실행합니다. 비밀번호는 물어볼 때 직접 입력합니다.

  ```sh
  keytool -genkeypair -v -keystore hankan-upload.jks -alias hankan-upload -keyalg RSA -keysize 2048 -validity 10000
  ```

- [ ] 키 파일과 비밀번호를 비밀번호 관리자 등 두 곳에 보관합니다.
- [ ] Play Console에서 Play 앱 서명을 사용합니다. 업로드 키를 잃어버리면 재설정을 요청할 수 있습니다.

기존 시험 APK와 서명이 달라 Play 버전을 덮어 설치할 수 없습니다. 시험 앱 사용자는 **재료와 장보기 목록을 각각 백업한 뒤** 시험 앱을 지우고 설치해야 합니다.

### 6. 출시 파일(AAB) 만들기

- [ ] `.env.local`에 운영 서버의 공개 URL과 publishable key가 있는지 확인합니다.
- [ ] `npx expo prebuild --platform android --clean --no-install`을 실행합니다. `android/`는 매번 새로 생성되므로 그 안에 서명 정보를 적어 두지 마세요.
- [ ] Android Studio로 `android/`를 열고 **Build > Generate Signed App Bundle or APK > Android App Bundle**에서 위 키와 `release`를 선택합니다.
- [ ] 다시 올릴 때마다 `app.json`의 `versionCode`를 올립니다. 현재 값은 13입니다.

새 앱은 Android 16(API 36)을 대상으로 해야 하며, 현재 의존성의 기본값이 36이라 충족합니다. [공식 안내](https://developer.android.com/google/play/requirements/target-sdk)

### 7. Play Console 입력하기

- [ ] 앱 이름, 설명: 아래 문구 초안
- [ ] 아이콘: [`store/play-icon-512.png`](../store/play-icon-512.png), 그래픽 이미지: [`store/feature-graphic-1024x500.png`](../store/feature-graphic-1024x500.png)
- [ ] 휴대폰 스크린샷: 실기기에서 재료 목록, 라벨 인식, 레시피, 장보기 화면을 촬영합니다. 개인 정보가 없는 예시 재료를 쓰세요.
- [ ] 처리방침 주소, 계정 삭제 웹 주소
- [ ] 데이터 보안 양식: 아래 표
- [ ] 앱 액세스: 동기화는 로그인이 필요합니다. 심사용 계정을 따로 만들어 Play Console에만 입력합니다.
- [ ] 광고 없음, 콘텐츠 등급 설문, 대상 연령. 처리방침 초안은 만 14세 미만을 대상으로 하지 않는다고 적었으므로 16세 이상 구간만 고르면 서로 맞습니다.

### 8. 테스트 후 출시하기

- [ ] 내부 테스트로 Play에서 받은 앱의 가입, 로그인, 동기화, 라벨 인식, 알림, 계정 삭제를 확인합니다.
- [ ] 비공개 테스트를 진행합니다. 개인 계정 조건은 1번을 참고하세요.
- [ ] 정식 출시를 신청합니다.

## 데이터 보안 양식 초안

Play에서 '수집'은 기기 밖으로 보내는 것을 뜻합니다. 제출 전에 최종 빌드와 다시 비교하세요.

| Play 항목 | 수집 | 필수 여부 | 목적 | 근거 |
|---|---|---|---|---|
| 이메일 주소 | 예 | 선택 | 계정 관리 | `App.jsx`의 가입·로그인 |
| 사용자 ID | 예 | 선택 | 계정 관리, 앱 기능 | Supabase 계정 UUID |
| 기타 사용자 제작 콘텐츠 | 예 | 선택 | 앱 기능 | `src/cloud.js`가 보내는 재료 이름·메모·날짜 등 |
| 기기 또는 기타 ID | 예 | 선택(추정) | 분석 | ML Kit의 설치별 식별자 |
| 진단 | 예 | 선택(추정) | 분석 | ML Kit의 성능·오류 정보 |
| 앱 상호작용 | 예(추정) | 선택(추정) | 분석 | ML Kit의 기능 실행 이벤트 |
| 사진 | 아니요 | | | 기기 안에서만 인식 |
| 위치, 연락처, 결제, 광고 ID | 아니요 | | | 코드와 권한에 없음 |

- **공유**: 아니요(추정). Supabase와 Google을 서비스 제공업체로 본 판단입니다.
- **전송 중 암호화**: 예. Supabase와 ML Kit 모두 HTTPS를 씁니다.
- **삭제 요청 가능**: 계정 삭제 기능을 배포한 뒤 '예'로 답합니다.

ML Kit 항목은 [Google의 공개 자료](https://developers.google.com/ml-kit/android-data-disclosure)를 기준으로 했습니다. `expo-notifications`에 Firebase 메시징이 들어 있지만, 앱은 푸시 토큰을 요청하지 않고 Firebase 설정 파일도 없습니다.

## 스토어 문구 초안

**한국어**

- 이름: 한칸 - 냉장고 재료 관리
- 짧은 설명: 식품 라벨을 찍어 날짜를 기록하고, 남은 재료로 요리와 장보기까지 이어 보세요.
- 자세한 설명:

  > 냉장고에 뭐가 있는지, 언제까지 먹어야 하는지 한칸에서 확인하세요.
  >
  > • 라벨 사진에서 제품 이름과 날짜를 읽고, 직접 확인한 뒤 저장합니다.
  > • 냉장·냉동·실온과 재료 상태별로 모아 봅니다.
  > • 3일 전, 1일 전, 당일에 알려드립니다.
  > • 가진 재료로 만들 수 있는 레시피 20개를 찾아봅니다.
  > • 부족한 재료를 장보기 목록에 담습니다.
  > • 가입 없이 쓸 수 있고, 로그인하면 재료를 여러 기기에서 동기화합니다.
  >
  > 사진은 서버에 올리지 않습니다. 사진 인식은 틀릴 수 있으니 포장지의 날짜를 꼭 확인해 주세요. 한칸은 식품의 안전 여부를 판정하지 않습니다.

**English**

- Name: Hankan: Fridge Tracker
- Short description: Scan food labels, track dates, and turn what you have into meals.
- Full description:

  > See what is in your fridge and when to use it.
  >
  > • Read product names and dates from a label photo, then confirm before saving.
  > • Browse by fridge, freezer, or pantry and by status.
  > • Get reminders 3 days before, 1 day before, and on the day.
  > • Find recipes that use what you have, from a set of 20.
  > • Add missing ingredients to your shopping list.
  > • Use it without an account, or sign in to sync food between devices.
  >
  > Photos are not uploaded to our server. Recognition can make mistakes, so always check the date on the package. Hankan does not judge whether food is safe to eat.
