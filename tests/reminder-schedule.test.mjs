import test from 'node:test';
import assert from 'node:assert/strict';
import React,{useSyncExternalStore,useMemo} from 'react';
import {createRepository,storageKey,visibleItems} from '../src/repository.mjs';
import {createReminderQueue,PERMISSION_NEEDED} from '../src/reminderQueue.mjs';

// The hook renders nothing, so React DOM only needs a container that accepts listeners.
const node=extra=>({nodeType:1,nodeName:'DIV',tagName:'DIV',namespaceURI:'http://www.w3.org/1999/xhtml',textContent:'',firstChild:null,lastChild:null,addEventListener(){},removeEventListener(){},...extra});
const doc=node({nodeType:9,nodeName:'#document',activeElement:null});
globalThis.window={document:doc,event:undefined,addEventListener(){},removeEventListener(){},HTMLIFrameElement:class{}};
globalThis.document=doc;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {createRoot}=await import('react-dom/client');
const {useReminderSchedule}=await import('../src/useReminderSchedule.mjs');

const uuid=()=>crypto.randomUUID();
const settle=()=>React.act(async()=>{for(let i=0;i<5;i++)await new Promise(r=>setTimeout(r,2));});
const inDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');};
const stored=name=>{const id=uuid();return JSON.stringify({format:'hankan-mobile-v1',records:[{id,mutationId:uuid(),version:0,deleted:false,dirty:false,conflict:null,data:{id,name,ingredient:'기타',quantity:1,unit:'개',place:'냉장',date:inDays(10),dateKind:'useby',verified:true,opened:false,note:'',demo:false}}]});};

function phone(files={}){
 const p={scheduled:[],permission:true,cancels:0,listeners:new Set(),files,info:''};
 p.storage={getItem:async k=>{const v=p.files[k];if(v instanceof Error)throw v;return v??null;},setItem:async(k,v)=>{p.files[k]=v;}};
 p.isAllowed=async()=>p.permission;
 p.refresh=createReminderQueue({cancelAll:async()=>{p.cancels++;p.scheduled=[];},isAllowed:p.isAllowed,prepare:async()=>{},schedule:async e=>{p.scheduled.push(e.body);}});
 p.appState={addEventListener:(_,fn)=>{p.listeners.add(fn);return{remove:()=>p.listeners.delete(fn)};}};
 p.resume=async()=>{p.listeners.forEach(fn=>{fn('background');fn('active');});await settle();};
 function App({owner,enabled}){
  const repo=useMemo(()=>createRepository({owner,storage:p.storage,newId:uuid}),[owner]);
  const snapshot=useSyncExternalStore(repo.subscribe,repo.getSnapshot,repo.getSnapshot);
  const items=useMemo(()=>visibleItems(snapshot.records),[snapshot.records]);
  React.useEffect(()=>{if(!p.neverLoad)repo.load();},[repo]);
  p.info=useReminderSchedule({repo,items,ready:snapshot.ready,enabled,locale:'ko',day:'',refresh:p.refresh,isAllowed:p.isAllowed,appState:p.appState});
  return null;
 }
 p.open=async(props={})=>{p.root=createRoot(node({ownerDocument:doc}));await p.render(props);};
 p.render=async({owner=null,enabled=true}={})=>{await React.act(async()=>p.root.render(React.createElement(App,{owner,enabled})));await settle();};
 p.close=async()=>{await React.act(async()=>p.root.unmount());await settle();};
 return p;
}
const A='account-a',B='account-b';
const two=()=>({[storageKey(A)]:stored('두부'),[storageKey(B)]:stored('우유')});
const only=(p,name)=>{assert.equal(p.scheduled.length,3);assert.ok(p.scheduled.every(x=>x.includes(name)),p.scheduled.join());};

test('closing the screen keeps the reminders and reopening does not duplicate them',async()=>{
 const p=phone(two());await p.open({owner:A});only(p,'두부');
 await p.close();only(p,'두부');assert.equal(p.listeners.size,0);
 await p.open({owner:A});only(p,'두부');await p.close();
});
test('switching accounts or signing out removes the previous account reminders',async()=>{
 const p=phone(two());await p.open({owner:A});only(p,'두부');
 await p.render({owner:B});only(p,'우유');
 await p.render({owner:null});assert.deepEqual(p.scheduled,[]);await p.close();
});
test('unreadable or never loaded records of the next account leave no old reminders',async()=>{
 for(const broken of ['{broken',new Error('disk')]){
  const p=phone({...two(),[storageKey(B)]:broken});await p.open({owner:A});only(p,'두부');
  await p.render({owner:B});assert.deepEqual(p.scheduled,[]);await p.close();
 }
 const p=phone(two());await p.open({owner:A});only(p,'두부');
 p.neverLoad=true;await p.render({owner:B});assert.deepEqual(p.scheduled,[]);await p.close();
});
test('an account that changed while the screen was closed is corrected on the next open',async()=>{
 const p=phone(two());await p.open({owner:A});await p.close();only(p,'두부');
 await p.open({owner:null});assert.deepEqual(p.scheduled,[]);await p.close();
});
test('permission is checked again when the app returns to the foreground',async()=>{
 const p=phone(two());p.permission=false;await p.open({owner:A});
 assert.deepEqual(p.scheduled,[]);assert.equal(p.info,PERMISSION_NEEDED);
 p.permission=true;await p.resume();only(p,'두부');assert.equal(p.info.values.count,3);
 const before=p.cancels;await p.resume();assert.equal(p.cancels,before,'an unchanged permission must not rebuild the schedule');
 p.permission=false;await p.resume();assert.deepEqual(p.scheduled,[]);assert.equal(p.info,PERMISSION_NEEDED);await p.close();
});
test('turning the switch off removes every reminder',async()=>{
 const p=phone(two());await p.open({owner:A});only(p,'두부');
 await p.render({owner:A,enabled:false});assert.deepEqual(p.scheduled,[]);assert.equal(p.info,'알림이 꺼져 있어요.');await p.close();
});
