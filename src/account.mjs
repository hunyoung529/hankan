// Account actions with injected auth/rpc/storage, so they can be tested without a server.
const RETRY='요청을 완료하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.';
export const MIN_PASSWORD=8;
function friendly(error){
 const code=error?.code;
 if(code==='invalid_credentials')return Error('비밀번호가 맞지 않아요. 다시 확인해 주세요.');
 if(code==='same_password')return Error('지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요.');
 if(code==='weak_password')return Error('더 안전한 비밀번호를 입력해 주세요.');
 if(error?.status===429)return Error('요청이 너무 많아요. 잠시 후 다시 시도해 주세요.');
 return Error(RETRY);
}
export async function requestPasswordReset(auth,email,redirectTo){
 const address=String(email||'').trim();
 if(!/^\S+@\S+$/.test(address))throw Error('가입한 이메일을 입력해 주세요.');
 const {error}=await auth.resetPasswordForEmail(address,{redirectTo});
 if(error)throw friendly(error);
}
export async function changePassword(auth,password,confirmation){
 if(password.length<MIN_PASSWORD)throw Error('새 비밀번호를 8자 이상 입력해 주세요.');
 if(password!==confirmation)throw Error('두 비밀번호가 서로 달라요.');
 const {error}=await auth.updateUser({password});
 if(error)throw friendly(error);
 // Whoever knew the old password may still be signed in elsewhere.
 const others=await auth.signOut({scope:'others'}).catch(e=>({error:e}));
 return {othersSignedOut:!others.error};
}
// The server is the authority: only its explicit "no such user" counts as deleted.
async function accountGone(auth){
 try{const {error}=await auth.getUser();return error?.code==='user_not_found';}catch{return false;}
}
export async function deleteAccount({auth,rpc,user,password,clearLocal}){
 if(!password)throw Error('현재 비밀번호를 입력해 주세요.');
 // A lost response leaves the account deleted while the app still looks signed in, so every failure is checked.
 const signIn=await auth.signInWithPassword({email:user.email,password});
 let error=signIn.error;
 if(!error){
  if(signIn.data.user.id!==user.id)throw Error(RETRY);
  ({error}=await rpc('delete_my_account'));
 }
 if(error&&!await accountGone(auth))throw friendly(error);
 let localCleared=true;
 try{await clearLocal();}catch{localCleared=false;}
 await auth.signOut({scope:'local'}).catch(()=>{});
 return {localCleared};
}
