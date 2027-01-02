import {useEffect,useRef,useState} from 'react';
import {message} from './i18n.mjs';
export function useReminderSchedule({repo,items,ready,enabled,locale,day,refresh,isAllowed,appState}){
 const [info,setInfo]=useState(''),[allowed,setAllowed]=useState(null);
 const scheduledRepo=useRef(repo);
 // Clear only when the account really changes. Leaving the screen (Android back) also runs effect cleanups,
 // and the reminders must survive that. Declared before the refresh effect so the old account is cleared first.
 useEffect(()=>{
  if(scheduledRepo.current===repo)return;
  scheduledRepo.current=repo;
  refresh([],false).catch(()=>{});
 },[repo,refresh]);
 // Permission can change in the phone settings while the app is in the background.
 useEffect(()=>{
  let alive=true;
  const check=()=>isAllowed().catch(()=>false).then(value=>{if(alive)setAllowed(value);});
  check();
  const listener=appState.addEventListener('change',state=>{if(state==='active')check();});
  return()=>{alive=false;listener.remove();};
 },[isAllowed,appState]);
 useEffect(()=>{
  let active=true;
  if(ready&&allowed!==null)refresh(items,enabled,locale).then(count=>{
   if(active)setInfo(enabled?message('날짜별 알림 {count}개 예약됨',{count}):'알림이 꺼져 있어요.');
  }).catch(e=>{if(active)setInfo(e.message);});
  return()=>{active=false;};
 },[items,enabled,ready,day,locale,allowed,refresh]);
 return info;
}
