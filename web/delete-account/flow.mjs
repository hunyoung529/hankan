// Server calls for the public deletion page. No SDK: the page stays one small static folder.
export const TEXT={
 ko:{title:'한칸 계정 삭제',intro:'앱을 설치하지 않아도 이 페이지에서 한칸(Hankan) 계정을 바로 삭제할 수 있어요.',
  what:'무엇이 삭제되나요?',deleted:'이메일, 비밀번호 등 계정 정보와 서버에 저장된 재료 기록(삭제 내역 포함)을 확인 즉시 삭제해요.',
  kept:'휴대폰에 남은 기록과 내보낸 백업 파일은 서버에 없어 여기서 지울 수 없어요. 앱 데이터를 지우거나 앱을 삭제해 주세요.',
  logs:'로그인과 접속 기록은 보안을 위해 서버 업체(Supabase)의 로그에 보관 기간 동안 남을 수 있어요.',
  step1:'1. 본인 확인',email:'이메일',password:'비밀번호',signIn:'비밀번호로 확인',forgot:'비밀번호가 기억나지 않으면 메일로 확인할 수 있어요.',sendLink:'확인 메일 받기',
  step2:'2. 삭제 확인',account:'삭제할 계정',agree:'삭제하면 되돌릴 수 없다는 것을 확인했어요.',remove:'계정 영구 삭제',cancel:'취소',
  done:'계정과 서버에 저장된 재료를 삭제했어요.',linkSent:'가입된 이메일이라면 확인 메일을 보냈어요. 메일의 링크를 열면 이 페이지로 돌아와요.',
  badLogin:'이메일 또는 비밀번호를 확인해 주세요.',unverified:'가입 확인 메일의 인증을 먼저 완료해 주세요.',badEmail:'이메일을 입력해 주세요.',badLink:'링크가 만료되었거나 이미 사용되었어요. 메일을 다시 요청해 주세요.',stale:'본인 확인 후 10분이 지났어요. 다시 확인해 주세요.',limited:'요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',failed:'요청을 완료하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.',busy:'처리하고 있어요…'},
 en:{title:'Delete your Hankan account',intro:'You can delete your Hankan (한칸) account here right away, without installing the app.',
  what:'What is deleted?',deleted:'Your account details, such as your email and password, and all items stored on the server, including removed ones, are deleted as soon as you confirm.',
  kept:'Records left on a phone and exported backup files are not on the server, so they cannot be deleted here. Clear the app data or uninstall the app.',
  logs:'Sign-in and access records may remain in our hosting provider’s (Supabase) logs for their retention period, for security.',
  step1:'1. Confirm it is you',email:'Email',password:'Password',signIn:'Confirm with password',forgot:'If you do not remember your password, confirm by email instead.',sendLink:'Email me a link',
  step2:'2. Confirm deletion',account:'Account to delete',agree:'I understand this cannot be undone.',remove:'Permanently delete account',cancel:'Cancel',
  done:'Your account and the items stored on the server were deleted.',linkSent:'If that email has an account, a link is on its way. Opening it brings you back to this page.',
  badLogin:'Check your email and password.',unverified:'Verify your sign-up email first.',badEmail:'Enter your email.',badLink:'This link has expired or was already used. Request a new email.',stale:'More than 10 minutes have passed. Please confirm it is you again.',limited:'Too many requests. Please try again later.',failed:'Could not complete the request. Check your connection and try again.',busy:'Working…'}
};
// Errors carry a TEXT key as their message.
const fail=key=>{throw Error(key);};
export function readLink(hash){
 const params=new URLSearchParams(String(hash).replace(/^#/,''));
 if(params.get('access_token'))return {token:params.get('access_token')};
 return params.get('error')||params.get('error_code')?{error:'badLink'}:{};
}
export function createFlow({url,key,fetch}){
 const call=async(path,{token,body,method='POST'}={})=>{
  let response;
  try{response=await fetch(url+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token&&{Authorization:`Bearer ${token}`})},body:method==='GET'?undefined:JSON.stringify(body||{})});}catch{return {status:0,data:{}};}
  return {ok:response.ok,status:response.status,data:await response.json().catch(()=>({}))};
 };
 const code=r=>r.data?.error_code||r.data?.code;
 const user=token=>call('/auth/v1/user',{token,method:'GET'});
 const needEmail=email=>{const value=String(email||'').trim();return /^\S+@\S+$/.test(value)?value:fail('badEmail');};
 return {
  async signIn(email,password){
   const r=await call('/auth/v1/token?grant_type=password',{body:{email:needEmail(email),password}});
   if(r.ok)return {token:r.data.access_token,email:r.data.user.email};
   fail(r.status===429?'limited':code(r)==='email_not_confirmed'?'unverified':code(r)==='invalid_credentials'?'badLogin':'failed');
  },
  async sendLink(email,page){
   const r=await call('/auth/v1/otp?redirect_to='+encodeURIComponent(page),{body:{email:needEmail(email),create_user:false}});
   // An unknown address gets the same answer, so the page does not reveal who has an account.
   if(!r.ok&&code(r)!=='otp_disabled')fail(r.status===429?'limited':'failed');
  },
  async open(token){
   const r=await user(token);
   return r.ok?{token,email:r.data.email}:fail(r.status===401||r.status===403?'badLink':'failed');
  },
  async remove(token){
   const r=await call('/rest/v1/rpc/delete_my_account',{token});
   if(r.ok)return;
   // The response may have been lost after the server finished.
   if(code(await user(token))==='user_not_found')return;
   fail(r.status===401||/Recent sign-in/.test(r.data?.message||'')?'stale':'failed');
  }
 };
}
