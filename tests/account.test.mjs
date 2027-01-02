import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {createRepository,storageKey} from '../src/repository.mjs';
import {createShoppingStore,shoppingKey} from '../src/shopping.mjs';
import {normalizeItem} from '../src/domain.mjs';
import {requestPasswordReset,changePassword,deleteAccount} from '../src/account.mjs';
import {TEXT,readLink,createFlow} from '../web/delete-account/flow.mjs';
import {buildDeletePage} from '../scripts/build-delete-page.mjs';
const item=()=>normalizeItem({id:randomUUID(),name:'두부',quantity:1,date:'2026-09-20',verified:true,ingredient:'두부',dateKind:'useby'});
const memory=()=>{const map=new Map();return {map,getItem:async k=>map.get(k)??null,setItem:async(k,v)=>{map.set(k,v);},removeItem:async k=>{map.delete(k);}};};
const sql=name=>readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');

test('delete_my_account removes only the caller and needs a recent sign-in',async()=>{
 const db=new PGlite();
 await db.exec(`create schema auth;create table auth.users(id uuid primary key);create table auth.sessions(user_id uuid references auth.users(id) on delete cascade);create role authenticated;create role anon;grant usage on schema public,auth to authenticated,anon;
 create function auth.jwt() returns jsonb language sql stable as $$select nullif(current_setting('request.jwt.claims',true),'')::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;`);
 await db.exec(await sql('001_pantry.sql'));await db.exec(await sql('002_delete_account.sql'));
 const u=randomUUID(),v=randomUUID(),now=Math.floor(Date.now()/1000);
 await db.query('insert into auth.users values($1),($2)',[u,v]);await db.query('insert into auth.sessions values($1),($2)',[u,v]);
 const as=async(claims,query,params)=>{await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(claims)]);await db.exec('set role authenticated');try{return (await db.query(query,params)).rows;}finally{await db.exec('reset role');}};
 const sync=(sub,changes=[])=>as({sub},'select public.sync_pantry($1::jsonb) as r',[JSON.stringify(changes)]);
 const change=()=>{const data=item();return {id:data.id,mutation_id:randomUUID(),base_version:0,data,deleted:false};};
 await sync(u,[change(),{...change(),deleted:true}]);await sync(v,[change()]);
 const counts=async()=>(await db.query('select (select count(*)::int from auth.users) users,(select count(*)::int from auth.sessions) sessions,(select count(*)::int from public.pantry_items) items')).rows[0];
 const remove='select public.delete_my_account()';
 for(const amr of [undefined,'password',[],['password'],[{method:'password',timestamp:now-3600}],[{method:'password',timestamp:now-3600},{method:'token_refresh',timestamp:now}]])await assert.rejects(as({sub:u,amr},remove),/Recent sign-in required/);
 await assert.rejects(as({},remove),/Authentication required/);
 await db.exec('set role anon');await assert.rejects(db.query(remove),/permission denied/);await db.exec('reset role');
 await assert.rejects(as({sub:u},'delete from auth.users'),/permission denied/);
 assert.deepEqual(await counts(),{users:2,sessions:2,items:3});
 await as({sub:u,amr:[{method:'password',timestamp:now}]},remove);
 assert.deepEqual(await counts(),{users:1,sessions:1,items:1});
 assert.equal((await db.query('select user_id from public.pantry_items')).rows[0].user_id,v);
 // Access tokens outlive the account; they must not be able to store data again.
 await assert.rejects(sync(u,[change()]),/foreign key/);assert.deepEqual(await counts(),{users:1,sessions:1,items:1});
 await db.close();
});
test('erasing local data leaves other accounts alone and beats a sync in flight',async()=>{
 const storage=memory(),make=owner=>[createRepository({owner,storage,newId:randomUUID}),createShoppingStore({owner,storage,newId:randomUUID})];
 const [repo,shop]=make('A'),[guest,guestShop]=make(null);
 for(const x of [repo,shop,guest,guestShop])await x.load();
 await repo.save(item());await guest.save(item());await shop.add([{name:'우유'}]);await guestShop.add([{name:'빵'}]);
 let release;const syncing=repo.sync(()=>new Promise(r=>{release=()=>r({records:[],applied:[],conflicts:[]});}));
 while(!release)await new Promise(r=>setImmediate(r));
 await Promise.all([repo.erase(),shop.erase()]);release();await assert.rejects(syncing);
 await assert.rejects(repo.save(item()));await assert.rejects(shop.add([{name:'우유'}]));
 assert.deepEqual([...storage.map.keys()].sort(),[storageKey(null),shoppingKey(null)].sort());
 assert.equal(repo.getSnapshot().records.length,0);assert.equal(shop.getSnapshot().items.length,0);
});
function fakeAuth(over={}){
 const calls=[],log=(name,result)=>async arg=>{calls.push([name,arg]);return result;};
 return {calls,signInWithPassword:log('signIn',{data:{user:{id:'u'}},error:null}),getUser:log('getUser',{data:{user:{id:'u'}},error:null}),signOut:log('signOut',{error:null}),updateUser:log('updateUser',{error:null}),resetPasswordForEmail:async(email,options)=>{calls.push(['reset',email,options]);return {error:null};},...over};
}
const removal=(auth,over={})=>{const calls=auth.calls;return deleteAccount({auth,rpc:async name=>{calls.push(['rpc',name]);return {error:null};},user:{id:'u',email:'a@b.co'},password:'password1',clearLocal:async()=>{calls.push(['clear']);},...over});};
test('account deletion checks the password, then server, then device, then session',async()=>{
 const auth=fakeAuth();assert.deepEqual(await removal(auth),{localCleared:true});
 assert.deepEqual(auth.calls,[['signIn',{email:'a@b.co',password:'password1'}],['rpc','delete_my_account'],['clear'],['signOut',{scope:'local'}]]);
});
test('a failed deletion keeps the local data and the session',async()=>{
 const wrong=fakeAuth({signInWithPassword:async()=>({data:{},error:{code:'invalid_credentials'}})});
 await assert.rejects(removal(wrong),/비밀번호가 맞지/);assert.deepEqual(wrong.calls.map(x=>x[0]),['getUser']);
 const broken=fakeAuth();await assert.rejects(removal(broken,{rpc:async()=>({error:{message:'offline'}})}),/완료하지 못했어요/);
 assert.ok(!broken.calls.some(x=>['clear','signOut'].includes(x[0])));
 const offline=fakeAuth({getUser:async()=>{throw Error('offline');}});await assert.rejects(removal(offline,{rpc:async()=>({error:{}})}),/완료하지 못했어요/);
 const empty=fakeAuth();await assert.rejects(removal(empty,{password:''}));assert.equal(empty.calls.length,0);
});
test('a lost response is finished when the server says the account is gone; local failures are reported',async()=>{
 const gone=async()=>({error:{code:'user_not_found'}});
 const lost=fakeAuth({getUser:gone});await removal(lost,{rpc:async()=>({error:{message:'timeout'}})});assert.ok(lost.calls.some(x=>x[0]==='clear'));
 const retry=fakeAuth({getUser:gone,signInWithPassword:async()=>({data:{},error:{code:'invalid_credentials'}})});await removal(retry);assert.ok(retry.calls.some(x=>x[0]==='signOut'));
 const disk=fakeAuth();assert.deepEqual(await removal(disk,{clearLocal:async()=>{throw Error('disk');}}),{localCleared:false});assert.equal(disk.calls.at(-1)[0],'signOut');
});
test('password reset validates input, sends the app link and signs out other devices',async()=>{
 const auth=fakeAuth();await assert.rejects(requestPasswordReset(auth,' ','hankan://auth'));assert.equal(auth.calls.length,0);
 await requestPasswordReset(auth,' a@b.co ','hankan://auth');assert.deepEqual(auth.calls,[['reset','a@b.co',{redirectTo:'hankan://auth'}]]);
 await assert.rejects(requestPasswordReset(fakeAuth({resetPasswordForEmail:async()=>({error:{status:429}})}),'a@b.co','x'),/요청이 너무/);
 const change=fakeAuth();await assert.rejects(changePassword(change,'short','short'),/8자/);await assert.rejects(changePassword(change,'password1','password2'),/서로 달라요/);assert.equal(change.calls.length,0);
 assert.deepEqual(await changePassword(change,'password1','password1'),{othersSignedOut:true});assert.deepEqual(change.calls,[['updateUser',{password:'password1'}],['signOut',{scope:'others'}]]);
 await assert.rejects(changePassword(fakeAuth({updateUser:async()=>({error:{code:'same_password'}})}),'password1','password1'),/다른 비밀번호/);
 assert.deepEqual(await changePassword(fakeAuth({signOut:async()=>({error:{}})}),'password1','password1'),{othersSignedOut:false});
});
test('web deletion flow: sign-in, email link, lost responses and stale sessions',async()=>{
 const calls=[];let replies=[];
 const flow=createFlow({url:'https://x.supabase.co',key:'sb_publishable_x',fetch:async(url,init)=>{calls.push([url,init]);const [status,data]=replies.shift()||assert.fail('Unexpected request');if(!status)throw Error('offline');return {ok:status<300,status,json:async()=>data===undefined?JSON.parse(''):data};}});
 replies=[[200,{access_token:'T',user:{email:'a@b.co'}}]];assert.deepEqual(await flow.signIn('a@b.co','pw'),{token:'T',email:'a@b.co'});
 replies=[[400,{error_code:'invalid_credentials'}]];await assert.rejects(flow.signIn('a@b.co','pw'),/badLogin/);
 replies=[[422,{error_code:'otp_disabled'}]];await flow.sendLink('no@one.co','https://h.example/d/');assert.equal(JSON.parse(calls.at(-1)[1].body).create_user,false);assert.match(calls.at(-1)[0],/redirect_to=https%3A%2F%2Fh.example%2Fd%2F$/);
 await assert.rejects(flow.sendLink('','x'),/badEmail/);
 replies=[[204]];await flow.remove('T');assert.match(calls.at(-1)[0],/rpc\/delete_my_account$/);assert.equal(calls.at(-1)[1].headers.Authorization,'Bearer T');
 replies=[[0],[403,{error_code:'user_not_found'}]];await flow.remove('T');
 replies=[[0],[0]];await assert.rejects(flow.remove('T'),/failed/);
 replies=[[400,{code:'P0001',message:'Recent sign-in required'}],[200,{}]];await assert.rejects(flow.remove('T'),/stale/);
 replies=[[403,{error_code:'bad_jwt'}]];await assert.rejects(flow.open('T'),/badLink/);
 assert.deepEqual(readLink('#access_token=T&type=magiclink'),{token:'T'});assert.deepEqual(readLink('#error=access_denied'),{error:'badLink'});assert.deepEqual(readLink(''),{});
});
test('web deletion page is bilingual, names the app and builds with public settings only',async()=>{
 assert.deepEqual(Object.keys(TEXT.ko).sort(),Object.keys(TEXT.en).sort());
 const html=await readFile(new URL('../web/delete-account/index.html',import.meta.url),'utf8');
 for(const [,key] of html.matchAll(/data-t="(\w+)"/g))assert.ok(TEXT.ko[key]&&TEXT.en[key],key);
 const dir=await mkdtemp(join(tmpdir(),'hankan-')),out=pathToFileURL(join(dir,'page')+'/');
 try{
  await assert.rejects(buildDeletePage({url:'https://x.supabase.co',key:'sb_secret_x',out}));
  await buildDeletePage({url:'https://x.supabase.co',key:'sb_publishable_x',out});
  const page=new URL('delete-account/',out);assert.deepEqual((await readdir(out)).sort(),['_headers','delete-account']);assert.deepEqual((await readdir(page)).sort(),['flow.mjs','index.html','page.css','page.mjs']);assert.match(await readFile(new URL('_headers',out),'utf8'),/frame-ancestors 'none'/);
  const built=await readFile(new URL('index.html',page),'utf8');assert.match(built,/connect-src https:\/\/x\.supabase\.co;/);assert.ok(!built.includes('__'));
 }finally{await rm(dir,{recursive:true});}
});
