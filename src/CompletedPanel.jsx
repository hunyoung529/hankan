import React,{useEffect,useRef,useState} from 'react';
import {View,Text} from 'react-native';
import {Button,Field,colors} from './ui';
import {useI18n} from './LocaleProvider';
import {quantityLabel,message} from './i18n.mjs';
export function CompletedPanel({records,repo,onBack,onReview}){
 const {t,locale}=useI18n(),[query,setQuery]=useState(''),[limit,setLimit]=useState(20),[selected,setSelected]=useState(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const normalize=x=>String(x).normalize('NFKC').trim().toLocaleLowerCase();
 const matches=records.filter(r=>r.deleted&&!r.data.demo&&normalize(r.data.name).includes(normalize(query))).sort((a,b)=>a.data.name.localeCompare(b.data.name,locale));
 const current=selected&&records.find(r=>r.id===selected.id);
 const valid=current?.deleted&&!current.conflict&&current.mutationId===selected?.mutationId;
 const restore=async()=>{if(lock.current||!valid)return;lock.current=true;setBusy(true);setNotice('');try{const data=await repo.restoreDeleted(selected.id,selected.mutationId);if(alive.current){setSelected(null);setNotice(message('{name} · 냉장고로 복구했어요.',{name:data.name}));}}catch(e){if(alive.current)setNotice(e.message);}finally{lock.current=false;if(alive.current)setBusy(false);}};
 return <View style={{gap:16}}>
  <Text style={{fontSize:26,fontWeight:'700',color:colors.ink}}>{t('사용 완료 기록')}</Text>
  <Text style={{color:colors.muted,lineHeight:22}}>{t('완료 전 수량과 날짜로 복구합니다. 실제 남은 양과 포장지 날짜를 확인하세요.')}</Text>
  <Button secondary onPress={onBack}>{t('설정으로 돌아가기')}</Button>
  <Field testID="completed-search" label={t('완료 기록 검색')} value={query} onChangeText={value=>{setQuery(value);setLimit(20);}}/>
  <Text>{t('완료 기록 {count}개',{count:matches.length})}</Text>
  {!!notice&&<Text accessibilityLiveRegion="polite" style={{color:colors.green}}>{t(notice)}</Text>}
  {selected&&<View style={{padding:16,borderWidth:1,borderColor:colors.green,borderRadius:14,gap:12}}>
   <Text style={{fontWeight:'700'}}>{t('복구할 내용 확인')}</Text><Text>{selected.data.name}</Text>
   <Text>{quantityLabel(selected.data.quantity,selected.data.unit,locale)} · {t(selected.data.place)} · {selected.data.date||t('날짜 미정')}</Text>
   <Text>{t('복구 후에도 날짜는 바뀌지 않아요. 지난 날짜가 새 날짜로 갱신되지 않습니다.')}</Text>
   {!valid&&<Text accessibilityRole="alert">{t('기록이 변경되었어요. 목록에서 다시 선택해 주세요.')}</Text>}
   <Button testID="confirm-restore" disabled={busy||!valid} onPress={restore}>{t('냉장고로 복구')}</Button>
   <Button secondary disabled={busy} onPress={()=>setSelected(null)}>{t('복구 취소')}</Button>
  </View>}
  {!matches.length&&<Text>{t(query?'검색에 맞는 완료 기록이 없어요.':'완료 기록이 없어요.')}</Text>}
  {matches.slice(0,limit).map(r=><View key={r.id} style={{padding:16,borderWidth:1,borderColor:colors.line,borderRadius:14,gap:10}}>
   <Text style={{fontWeight:'700',color:colors.ink}}>{r.data.name}</Text><Text>{quantityLabel(r.data.quantity,r.data.unit,locale)} · {t(r.data.place)} · {r.data.date||t('날짜 미정')}</Text>
   {r.conflict&&<Text>{t('충돌 해결 후 복구할 수 있어요.')}</Text>}
   <Button secondary testID={`restore-${r.id}`} disabled={busy||!!r.conflict} onPress={()=>{setSelected(r);setNotice('');onReview?.();}}>{t('복구할 내용 확인')}</Button>
  </View>)}
  {matches.length>limit&&<Button secondary onPress={()=>setLimit(n=>n+20)}>{t('완료 기록 더 보기')}</Button>}
 </View>;
}
