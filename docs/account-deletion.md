# 계정 삭제와 비밀번호 재설정

## 사용자 경로

| 기능 | 위치 |
| --- | --- |
| 앱 안에서 삭제 | 설정 > 계정 삭제 > 계정 삭제 진행하기 (로그인 상태에서 표시) |
| 웹에서 삭제 | `web/delete-account/`를 빌드해 올린 주소. 앱 설치가 필요 없고 비밀번호 또는 메일 링크로 본인을 확인 |
| 비밀번호 재설정 | 설정 > 비밀번호 재설정 메일 받기. 메일을 요청한 기기에서 링크를 열어야 함 |

## 삭제되는 것과 남는 것

- 즉시 삭제: 인증 계정(이메일, 비밀번호, 세션)과 `pantry_items`의 모든 행. 앱에서 지운 재료의 삭제 표시 행도 포함합니다.
- 앱에서 삭제하면 그 기기에 저장된 해당 계정의 재료와 장보기 목록도 지웁니다.
- 남는 것: 다른 기기의 사본, 로그인 전 기록, 내보낸 백업 파일, Supabase의 로그와 (사용하는 경우) 서버 백업. 개인정보처리방침에도 적어야 합니다.

## 서버에 적용할 것 (순서대로)

1. SQL Editor에서 `supabase/migrations/002_delete_account.sql`만 한 번 실행합니다. 운영 서버에 001을 다시 실행하지 않습니다.
2. Authentication > URL Configuration의 Redirect URLs에 `hankan://auth`가 있는지 확인하고, 웹 삭제 페이지의 전체 주소(마지막 `/` 포함)를 추가합니다.
3. 외부 사용자에게 공개하기 전에 SMTP를 설정합니다. 기본 메일 서비스는 발송 대상과 횟수가 제한되어 재설정 메일이 도착하지 않을 수 있습니다.
4. `node --env-file=.env.local scripts/check-server.mjs`로 비로그인 호출이 막히는지 확인합니다.
5. 시험 계정을 만들어 재료를 저장하고 앱과 웹에서 각각 삭제한 뒤, Authentication > Users와 `pantry_items`에서 사라졌는지 확인합니다.

서버 적용 전에 앱을 배포하면 삭제 버튼은 오류를 보여 주고 계정과 기록을 그대로 둡니다.

되돌리기: `drop function public.delete_my_account();`. 이미 삭제한 계정은 복구되지 않습니다.

## 웹 삭제 페이지 올리기 (Cloudflare Pages)

GitHub Pages는 [비밀번호를 보내는 페이지에 쓰지 말라고 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)하므로 사용하지 않습니다.

1. `.env.local`을 채우고 `npm run build:delete-page`를 실행합니다. `dist-delete-account/`에 공개 URL과 publishable key만 들어갑니다.
2. Cloudflare의 Workers & Pages에서 [Drag and drop](https://developers.cloudflare.com/pages/get-started/direct-upload/)으로 `dist-delete-account/` 전체를 올립니다.
3. `https://프로젝트이름.pages.dev/delete-account/`를 마지막 `/`까지 그대로 Supabase의 Redirect URLs에 추가합니다.
4. 시험 계정으로 비밀번호 삭제와 메일 링크 삭제를 확인합니다.
5. 같은 주소를 Play Console의 데이터 보안 > 계정 삭제 URL과 개인정보처리방침에 넣습니다.

페이지를 고치면 같은 프로젝트의 Create a new deployment로 다시 올립니다.

요건: https://support.google.com/googleplay/android-developer/answer/13327111
