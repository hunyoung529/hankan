import React,{useRef,useState} from 'react';
import {View,Text,Platform,StyleSheet} from 'react-native';
import {Button,Field,Check,colors} from './ui';
import {useI18n} from './LocaleProvider';
import {requestPasswordReset,changePassword} from './account.mjs';
// One action at a time; the message is either the error or the returned result.
function useAction(){
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),lock=useRef(false);
 const run=async fn=>{
  if(lock.current)return;
  lock.current=true;setBusy(true);setStatus('');
  try{setStatus(await fn()||'');}catch(e){setStatus(e.message);}finally{lock.current=false;setBusy(false);}
 };
 return {busy,status,run};
}
const Status=({children})=>children?<Text accessibilityRole="alert" testID="account-status" style={s.warning}>{children}</Text>:null;
export function ResetPassword({auth,email}){
 const {t}=useI18n(),{busy,status,run}=useAction();
 return <View style={s.stack}><Button testID="reset-password" secondary disabled={busy} onPress={()=>run(async()=>{
  await requestPasswordReset(auth,email,Platform.OS==='web'?window.location.origin:'hankan://auth');
  return '가입된 이메일이라면 재설정 메일을 보냈어요. 이 기기에서 메일의 링크를 열어 주세요.';
 })}>{busy?t('메일을 보내는 중…'):t('비밀번호 재설정 메일 받기')}</Button><Status>{t(status)}</Status></View>;
}
export function NewPassword({auth,onDone}){
 const {t}=useI18n(),{busy,status,run}=useAction(),[password,setPassword]=useState(''),[again,setAgain]=useState('');
 return <View testID="new-password-panel" style={s.panel}><Text style={s.h3}>{t('새 비밀번호 설정')}</Text><Text style={s.muted}>{t('새 비밀번호를 정하면 다른 기기에서는 로그아웃돼요.')}</Text>
  <Field testID="new-password" label={t('새 비밀번호')} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" placeholder={t('8자 이상')}/>
  <Field testID="confirm-password" label={t('새 비밀번호 확인')} value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" autoComplete="new-password"/>
  <Status>{t(status)}</Status>
  <Button testID="change-password" disabled={busy} onPress={()=>run(async()=>onDone(await changePassword(auth,password,again)))}>{busy?t('바꾸는 중…'):t('비밀번호 바꾸기')}</Button></View>;
}
export function DeleteAccount({email,onDelete}){
 const {t}=useI18n(),{busy,status,run}=useAction(),[open,setOpen]=useState(false),[password,setPassword]=useState(''),[agreed,setAgreed]=useState(false);
 const close=()=>{setOpen(false);setPassword('');setAgreed(false);};
 return <View style={s.panel}><Text style={s.h3}>{t('계정 삭제')}</Text><Text style={s.muted}>{t('계정과 서버에 저장된 재료가 바로 삭제되고 되돌릴 수 없어요.')}</Text>
  {!open?<Button testID="delete-account" secondary onPress={()=>setOpen(true)}>{t('계정 삭제 진행하기')}</Button>:<>
   <Text style={s.warning}>{t('{email} 계정과 서버의 재료 기록, 이 기기에 저장된 이 계정의 재료와 장보기 목록을 삭제해요.',{email})}</Text>
   <Text style={s.muted}>{t('다른 기기에 남은 사본, 로그인 전에 만든 기록과 내보낸 백업 파일은 지워지지 않아요. 필요하면 각 기기에서 앱 데이터를 지워 주세요.')}</Text>
   <Field testID="delete-password" label={t('현재 비밀번호')} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password"/>
   <Check testID="delete-agree" checked={agreed} onChange={setAgreed}>{t('삭제하면 되돌릴 수 없다는 것을 확인했어요.')}</Check>
   <Status>{t(status)}</Status>
   <Button testID="delete-confirm" disabled={busy||!agreed||!password} onPress={()=>run(()=>onDelete(password))} style={s.danger}>{busy?t('삭제하는 중…'):t('계정 영구 삭제')}</Button>
   <Button testID="delete-cancel" secondary disabled={busy} onPress={close}>{t('취소')}</Button></>}
 </View>;
}
const s=StyleSheet.create({stack:{gap:8},panel:{borderWidth:1,borderColor:colors.line,borderRadius:20,padding:20,gap:15,marginBottom:16},h3:{fontSize:17,lineHeight:25,fontWeight:'600',color:colors.ink},muted:{fontSize:13,lineHeight:22,color:colors.muted},warning:{fontSize:12,lineHeight:21,color:'#94724e',backgroundColor:'#f4efe3',padding:14,borderRadius:12},danger:{backgroundColor:'#a4523d'}});
