import test from 'node:test';
import assert from 'node:assert/strict';
import {extractNames,applyScan,reuseItem,previousNames,combineReadings} from '../src/label.mjs';
import {runLabelPipeline} from '../src/ocrPipeline.mjs';
import {extractDates} from '../src/domain.mjs';
const blank={id:'new',name:'',ingredient:'기타',date:'',verified:false,quantity:1};

test('brand-only text and marketing headlines never become automatic product names',()=>{
 for(const text of ['서울우유','풀무원','CJ제일제당','비비고','상하목장','매일유업','서울우유협동조합','프리미엄','HACCP']){
  assert.equal(applyScan(blank,{text,lines:[{text,height:80},{text:'300g',height:12},{text:'2026.09.20',height:12}]}).form.name,'',text);
 }
 const result={text:'푸른농장\n부침용 두부\n300g',lines:[{text:'푸른농장',height:100},{text:'부침용 두부',height:45},{text:'300g',height:20}]};
 assert.deepEqual(extractNames({lines:[{text:'MB?',height:90},{text:'300g',height:12},{text:'2026.09.20',height:12}]}),[]);
 assert.equal(extractNames(result)[0].name,'부침용 두부');assert.equal(applyScan(blank,result).form.name,'부침용 두부');
});
test('ingredient and nutrition continuations cannot populate the product name',()=>{
 for(const text of ['원재료명\n우유\n대두\n소비기한 2026.09.20','영양정보\n단백질 8g\n우유','식품유형\n두부','원산지\n사과'])assert.equal(applyScan(blank,text).form.name,'',text);
 const cropped=combineReadings([{text:'원재료명\n우유\n대두'},{text:'우유',cropped:true,lines:[{text:'우유',height:50}]}]);
 assert.equal(applyScan(blank,cropped).form.name,'');
 const lines=[{text:'제품명 고소한 두유',block:1,height:20},{text:'원재료명',block:2,height:15},{text:'우유',block:2,height:20}];
 assert.deepEqual(extractNames({lines}).map(n=>n.name),['고소한 두유']);
});
test('low-fat and frozen product names survive metadata filtering',()=>{
 for(const name of ['저지방 우유','고단백 저지방 우유','냉동 물만두','무지방 요거트'])assert.equal(applyScan(blank,name).form.name,name);
 assert.equal(extractNames('제품명: 고소한 저지방 우유 | 원재료명: 원유 100%')[0].name,'고소한 저지방 우유');
 assert.equal(extractNames('품 명 : 국산콩 두부')[0].name,'국산콩 두부');
});
test('split descriptors and spaced OCR food words form coherent name candidates',()=>{
 assert.equal(extractNames('국산콩\n부침용 두 부')[0].name,'국산콩 부침용 두부');
 assert.equal(extractNames('제품명\n저지방 우 유')[0].name,'저지방 우유');
 const lines=[{text:'제품명',x:10,y:10,width:50,height:20,block:1},{text:'냉장보관',x:10,y:150,width:80,height:20,block:2},{text:'고소한 검은콩 두유',x:75,y:10,width:160,height:20,block:3}];
 assert.equal(extractNames({lines})[0].name,'고소한 검은콩 두유');
});
test('competing product names require selection instead of choosing an arbitrary first line',()=>{
 const result=extractNames('두부\n우유');assert.equal(result[0].automatic,false);assert.equal(applyScan(blank,'두부\n우유').form.name,'');
});
test('better named-label results replace only prior automatic text; manual names and confirmed dates survive a name-only scan',()=>{
 const first=applyScan(blank,'우유');assert.equal(first.form.name,'우유');
 const next=applyScan({...first.form,date:'2026-09-25',verified:true},'제품명 저지방 우유\n2026.09.30',first.auto,'name');
 assert.equal(next.form.name,'저지방 우유');assert.equal(next.form.date,'2026-09-25');assert.equal(next.form.verified,true);
 assert.equal(applyScan({...first.form,name:'내가 적은 우유'},'제품명 저지방 우유',first.auto,'name').form.name,'내가 적은 우유');
 assert.equal(applyScan(blank,'우유\n2026.09.20',{},'date').form.name,'');
});
test('finding a date still triggers Korean product-name recovery',async()=>{
 const modes=[];const result=await runLabelPipeline({width:1200,height:600,recognize:async(region,mode)=>{modes.push(mode);return {text:mode==='name'?'제품명 부침용 두부\n소비기한 2026.09.20':'풀무원\n소비기한 2026.09.20'};}});
 assert.deepEqual(modes,['standard','name']);assert.equal(applyScan(blank,result).form.name,'부침용 두부');assert.equal(extractDates(result.text)[0].date,'2026-09-20');
});
test('date-only mode keeps the previous date recovery order and name-only skips Latin date passes',async()=>{
 const modes=[];await runLabelPipeline({width:1200,height:600,target:'date',recognize:async(r,m)=>{modes.push(m);return {text:m==='date'?'소비기한 2026.09.20':'서울우유'};}});assert.deepEqual(modes,['standard','date']);
 const nameModes=[];await runLabelPipeline({width:1200,height:600,target:'name',recognize:async(r,m)=>{nameModes.push(m);return {text:'제품명 국산콩 두부'};}});assert.deepEqual(nameModes,['standard']);
});
test('secondary OCR failure preserves earlier dates; cancellation stops without another pass',async()=>{
 let calls=0;const result=await runLabelPipeline({width:1200,height:600,recognize:async()=>{if(calls++)throw Error('fallback failed');return {text:'2026.09.20'};}});
 assert.equal(extractDates(result.text)[0].date,'2026-09-20');
 let cancelled=false;await assert.rejects(runLabelPipeline({width:1200,height:600,isCancelled:()=>cancelled,recognize:async()=>{cancelled=true;return {text:'우유'};}}),/중단/);
});
test('repurchase reuse never copies expiry, opened state, notes or quantity',()=>{
 const old={id:'old',name:'우유',ingredient:'우유',place:'냉장',unit:'팩',date:'2020-01-01',verified:true,opened:true,quantity:3,note:'오래된 메모'};
 const result=reuseItem(old,'new');assert.equal(result.id,'new');assert.equal(result.name,'우유');assert.equal(result.quantity,'1');assert.equal(result.date,'');assert.equal(result.verified,false);assert.equal(result.opened,false);assert.equal(result.note,'');
 assert.equal(previousNames([old,{...old,id:'later'}, {...old,name:'예시',demo:true}]).length,1);
});

// Line boxes below come from recognizing real Korean package photos.
const box=(text,block,x,y,width,height)=>({text,block,x,y,width,height});
const autoName=lines=>applyScan(blank,{text:lines.map(l=>l.text).join('\n'),lines}).form.name;
test('the largest lettering names products that are not in the food word list',()=>{
 assert.equal(autoName([box('맛있는 선택의 기준',0,85,97,144,30),box('FOOD',0,81,130,151,49),box('풍국면',1,309,156,141,50),box('쫄깃하고 부드러운 식감이 일품인',3,68,314,369,45),box('찰진 메밀면',3,73,366,352,111),box('1kg 10인분 끓는 물',4,36,936,181,46)]),'찰진 메밀면');
 assert.equal(autoName([box('CHUNG',0,176,379,171,37),box('ORIGINAL',1,114,653,227,137),box('RECIPE',1,104,722,359,201),box('런천미트',2,562,616,655,192),box('Net WT, 340g',4,746,1077,292,62)]),'런천미트');
});
test('small marketing copy mentioning a food cannot beat the title, including vertical titles',()=>{
 assert.equal(autoName([box('샘표',2,451,0,84,34),box('섬마을',2,423,38,133,51),box('돌김',8,421,139,135,316),box('원초에 참기름을 발라 바삭하게 구웠습니다',10,372,483,203,16)]),'돌김');
});
test('stacked title lines are joined and a generic food word keeps its brand',()=>{
 assert.equal(autoName([box('가격은 그대로',1,656,174,531,142),box('중량 33% 더',2,318,321,1107,478),box('아몬드',4,585,960,731,244),box('푸레이크',5,586,1250,719,187),box("Kellogg's",8,761,1952,402,123)]),'아몬드 푸레이크');
 assert.equal(autoName([box('Maeil',0,184,158,107,37),box('매일',1,118,217,228,135),box('두유',1,125,377,245,138),box('고단백',2,155,627,207,62),box('설탕무첨가',2,159,736,203,46)]),'매일 두유');
});
test('a smaller Korean name is preferred to a huge English title; brands alone and back panels stay blank',()=>{
 assert.equal(autoName([box('KIMCHI',0,100,100,900,220),box('Original',0,600,330,300,80),box('샘표 김치',1,620,450,260,60)]),'샘표 김치');
 assert.equal(autoName([box('풀무원',0,100,100,400,150),box('300g',1,100,400,80,30)]),'');
 assert.equal(autoName([box('원재료명',0,10,10,80,20),box('대두, 정제수',0,10,35,200,20),box('영양정보',1,10,80,80,20),box('고객만족센터',2,10,120,120,20)]),'');
});

test('a large unlisted brand above a smaller food name asks instead of guessing, food name first',()=>{
 const lines=[box('들꽃마을',0,150,80,600,140),box('순한 보리차',1,300,330,300,56),box('300 g',2,400,600,90,30)];
 assert.equal(autoName(lines),'');
 const names=extractNames({lines}).map(n=>n.name);assert.deepEqual(names.slice(0,2),['순한 보리차','들꽃마을']);
});
test('two equal-length lines recognized as vertical pairs are read back in rows',()=>{
 const lines=[box('한결식품',0,350,60,200,48),box('매쌀',1,200,200,110,250),box('콤떡',1,325,200,110,250),box('달볶',1,450,200,110,250),box('콤이',1,575,200,110,250),box('2인분',2,400,560,100,34)];
 assert.equal(autoName(lines),'매콤달콤 쌀떡볶이');
 // Without the column layout the pieces are not trusted, so the other passes still run.
 const loose=lines.map(l=>l.block===1?{...l,height:100}:l);
 assert.equal(autoName(loose),'');
});
test('emulator cases that already worked keep filling the product name',()=>{
 const cases=[
  ['두부면',[box('두부면',0,200,200,420,140),box('고단백',1,300,400,120,40)]],
  ['찹쌀 호떡믹스',[box('오뚜기',0,150,60,540,180),box('찹쌀 호떡믹스',1,220,330,430,72)]],
  ['현미 누룽지',[box('현미 누룽지',0,150,220,520,110),box('100% 국내산 현미로 만든',1,200,150,400,34),box('고소함이 그대로',2,250,380,280,34),box('바삭하게 구운 간식',3,250,430,300,34)]],
  ['메밀 막국수',[box('메밀 막국수',0,150,220,520,110),box('풀무원',1,300,100,140,48)]],
  ['오곡 그래놀라',[box('GRANOLA',0,100,100,700,150),box('오곡 그래놀라',1,250,320,380,62)]],
  ['플레인 요거트',[box('플레인 요거트',0,150,220,520,90),box('매일',1,300,100,100,50)]]
 ];
 for(const [name,lines] of cases)assert.equal(autoName(lines),name);
});
