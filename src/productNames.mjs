import {inferIngredient} from './domain.mjs';

const productField=/(?:제\s*품\s*명|품\s*목\s*명|품\s*명|상\s*품\s*명)\s*[:：]?\s*/;
const fieldBoundary=/[|■◆●]|(?:원\s*재\s*료(?:명)?|식\s*품\s*유\s*형|유\s*형|내\s*용\s*량|제\s*조(?:원|업소|일자)|판매원|유통전문판매원|소비기한|유통기한|보관방법|영양정보)\s*[:：]?/;
const sectionHeading=/원\s*재\s*료|영\s*양\s*(?:정\s*보|성\s*분)|알레르기|알러지|주의사항|보관방법|제조원|판매원|유통전문|식품유형|식품의유형|원산지|내용량/;
const metadata=/소\s*비\s*기\s*한|유\s*통\s*기\s*한|제조(?:일|원|업소)|포장일|원\s*재\s*료|원산지|식품유형|영양(?:정보|성분)|보관(?:방법|하세요|하십시오)|냉[장동]\s*보관|직사광선|개봉\s*후|알레르기|알러지|주의사항|고객|상담|전화|판매원|유통전문|주소|소재지|반품|품목보고|인증|함유|내용량|중량|소비자|협동조합|주식회사|유한회사|사업자등록|대표자|유전자|www\.|https?:|\b(?:EXP|MFG|BEST BEFORE|LOT|PACKED|kcal|mg)\b|(?:^|\s)(?:나트륨|탄수화물|당류|지방|단백질|콜레스테롤)\s*(?::|\d|$)/i;
const foods=['두부','달걀','계란','우유','두유','요거트','요구르트','치즈','대파','양파','당근','감자','애호박','버섯','시금치','양배추','토마토','오이','김치','쌀','밥','라면','국수','파스타','참치','돼지고기','삼겹살','목살','쇠고기','소고기','닭가슴살','닭고기','햄','베이컨','소시지','연어','고등어','새우','사과','바나나','딸기','귤','만두','빵','버터','크림','주스','샐러드','어묵','콩나물','숙주','상추','브로콜리','고추장','된장','간장','고춧가루','오트드링크','음료','견과','시리얼','잼','참기름','들기름','식용유','올리브유'];
const foodWord=new RegExp(foods.join('|')+'|\\b(?:milk|tofu|egg|yogurt|cheese|chicken|salmon|bread|juice)\\b','i');
const brands=new Set(['서울우유','매일','매일유업','풀무원','CJ','CJ제일제당','청정원','비비고','동원','오뚜기','농심','남양','빙그레','롯데','해태','오리온','삼양','상하목장','노브랜드','피코크','곰곰','HACCP','FRESH','PREMIUM','ORGANIC',
 '샘표','해표','삼육','삼육식품','종가','종가집','사조','대상','하림','정식품','후디스','일동후디스','팔도','크라운','켈로그','포스트','동서','연세우유','파스퇴르','부산우유','건국우유','목우촌','이마트','홈플러스','농심mal',
 'Nongshim','Pulmuone','Sempio','Ottogi','Samyang','Dongwon','Crown','Lotte','Orion','Maeil','Binggrae','Haitai','Jongga','Bibigo','Paldo','Namyang',"Kellogg's"].map(x=>x.toLowerCase()));
const descriptor=/^(?:(?:국산(?:콩)?|국내산|유기농|무항생제|프리미엄|신선한|맛있는|고소한|담백한|저지방|무지방|고단백|부침용|찌개용|냉동|냉장|100\s*%|우리콩)\s*)+$/;
const key=s=>s.replace(/\s/g,'').toLowerCase();
const normalize=text=>{
 let value=String(text||'').normalize('NFKC').replace(/[\u1100-\u11ff\u3130-\u318f]/g,'').trim().replace(/\s+/g,' ');
 for(const word of foods.filter(x=>x.length>1))value=value.replace(new RegExp(word.split('').join('\\s*'),'g'),word);
 return value;
};
const clean=text=>normalize(text).split(fieldBoundary)[0].replace(/\s*\(?\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|리터|그램|개입)(?:\b|\s|\)|$).*$/i,'').replace(/^[\s|:·•\-\[\]■]+|[\s|:·•\-\[\]]+$/g,'').trim();
const valid=name=>{
 const letters=(name.match(/[가-힣a-z]/gi)||[]).length;
 return name.length>=2&&name.length<=50&&letters>=2&&letters/name.length>=.45&&!/[=?@]/.test(name)&&!metadata.test(name)&&!brands.has(key(name))&&!/^\d/.test(name)&&!/20\d{2}[.\/-]\d/.test(name);
};
export function recognizedLines(result){
 if(typeof result==='string')return result.split(/\r?\n/).map(text=>({text}));
 if(result?.lines?.length)return result.lines;
 return String(result?.text||'').split(/\r?\n/).map(text=>({text}));
}
function near(a,b){
 if(!Number.isFinite(a.y)||!Number.isFinite(b.y)||!a.height||!b.height)return false;
 const h=Math.max(a.height,b.height),gap=b.y-a.y-a.height;
 const below=gap>=-h*.3&&gap<h*2.8&&Math.abs((a.x||0)-(b.x||0))<Math.max(a.width||0,b.width||0,h*3);
 const right=Math.abs(b.y-a.y)<h*.7&&(b.x||0)>=(a.x||0)+(a.width||0)*.6&&(b.x||0)-(a.x||0)-(a.width||0)<h*12;
 return below||right;
}
// Front-of-pack titles are usually the largest lettering, often stacked over several lines,
// and often contain no word from the food list. This path needs full line boxes.
const promo=/만든|만들어|그대로|드세요|보세요|[습합입]니다|하세요|들어간|위한|담은|담아|가득|증량|중량|조리\s*예|이미지|기준|일품|무첨가|신제품|지퍼백|절취선|뜯는\s*곳|냉장보관|냉동보관|국내산|인분|^더[!\s]*$|\b(?:since|new|net\s*wt|serving|original|premium|recipe|ingr[eé]dients?|nutrition|calories|produced|product of|easy cut|tear here|limited edition|halal|vegan|organic|probiotics?|other)\b/i;
const hangul=/[가-힣]/;
// Wider than the auto-fill food list: only used to doubt a large line that names no food.
const foodEnding=/[가-힣](?:차|(?<![려으하])면|김|떡|(?<!설)탕|죽|묵|찌개|드링크|국수|국밥|볶이|볶음|구이|튀김|조림|무침|절임|강정|과자|쿠키|크래커|초코|초콜릿|사탕|젤리|푸딩|소스|양념|드레싱|믹스|가루|누룽지|그래놀라|부각|튀각|커피|라떼|에이드|막걸리|땅콩|아몬드|호두|순대|족발|피자|돈까스|너겟|핫도그|불고기|갈비|미역|다시마|멸치)(?=\s|$)|^(?:누룽지|그래놀라|커피|젤리|피자|순대|미역|다시마|멸치|쿠키|강정)/;
const foodlike=text=>foodWord.test(text)||foodEnding.test(text);
const longFood=new RegExp(foods.filter(x=>x.length>1).join('|'));
const isBrand=text=>brands.has(key(text).replace(/[^가-힣a-z']/g,''));
// Tilted or vertical boxes overstate height, so estimate one character from the box area.
function glyphSize(line){
 const units=[...line.text].reduce((n,c)=>n+(hangul.test(c)?1:c===' '?.3:.55),0);
 return Math.min(line.width,line.height,Math.sqrt(line.width*line.height/Math.max(1,units)));
}
function boxGap(a,b){
 return Math.max(0,Math.max(a.x,b.x)-Math.min(a.x+a.width,b.x+b.width),Math.max(a.y,b.y)-Math.min(a.y+a.height,b.y+b.height));
}
function readingOrder(lines){
 const vertical=lines.filter(l=>l.text.length>1&&l.height>l.width*1.3).length>lines.length/2;
 if(vertical)return [...lines].sort((a,b)=>a.index-b.index);
 return [...lines].sort((a,b)=>{
  const ay=a.y+a.height/2,by=b.y+b.height/2;
  return Math.abs(ay-by)<Math.min(a.height,b.height)*.5?a.x-b.x:ay-by;
 });
}
// Two stacked lines of equal length can be recognized as side-by-side vertical pairs
// (매콤달콤 / 쌀떡볶이 -> 매쌀, 콤떡, 달볶, 콤이). Read such columns back as rows.
function rowsFromColumns(lines){
 if(lines.length<3)return null;
 const cells=lines.map(l=>[...l.text.replace(/\s/g,'')]),size=cells[0].length;
 if(size<2||size>3||cells.some(c=>c.length!==size))return null;
 const sorted=lines.map((l,i)=>({...l,cells:cells[i]})).sort((a,b)=>a.x-b.x);
 if(sorted.some((l,i)=>l.height<l.width*1.2||i>0&&(l.x<sorted[i-1].x+sorted[i-1].width*.5||Math.abs(l.y-sorted[i-1].y)>l.height*.4)))return null;
 return Array.from({length:size},(_,row)=>sorted.map(l=>l.cells[row]).join('')).join(' ');
}
function titleFrom(lines,dense,blockedBlocks){
 const boxed=lines.filter(l=>[l.x,l.y,l.width,l.height].every(Number.isFinite)&&l.width>0&&l.height>0&&l.text);
 if(!boxed.length)return null;
 const sizes=boxed.map(glyphSize).sort((a,b)=>a-b),median=sizes[Math.floor(sizes.length/2)];
 const usable=boxed.map(l=>{
  const text=clean(l.text.replace(/^.*[!！]\s*(?=[가-힣]{2})/,'')).replace(/[^가-힣a-z0-9%)]+$/i,'');
  return {...l,text,glyph:glyphSize(l),brand:isBrand(text),korean:hangul.test(text)};
 }).filter(l=>{
  const letters=(l.text.match(/[가-힣a-z]/gi)||[]).length;
  return letters>=(l.korean?1:3)&&letters/l.text.length>=.5&&l.text.length<=28&&!/[=?@]/.test(l.text)
   &&!promo.test(l.text)&&!/\(주\)|㈜|식품$/.test(l.text)&&!metadata.test(l.text)&&!productField.test(l.text)&&!sectionHeading.test(l.text)
   &&!(l.block!=null&&blockedBlocks.has(l.block));
 });
 const largest=list=>list.reduce((best,l)=>!best||l.glyph>best.glyph?l:best,null);
 const names=usable.filter(l=>!l.brand&&l.text.length>=2),korean=largest(names.filter(l=>l.korean)),any=largest(names);
 if(!any)return null;
 // Export-style packs print a huge English title; the smaller Korean product name is still the useful one.
 const seed=korean&&korean.glyph>=any.glyph*(korean.text.length>=4||foodWord.test(korean.text)?.12:.3)?korean:any;
 const picked=[seed],length=()=>picked.reduce((n,l)=>n+l.text.length,0);
 const join=test=>{
  const next=usable.filter(l=>!picked.includes(l)&&l.korean===seed.korean&&l.glyph>=seed.glyph*.4&&test(l)
   &&length()+l.text.length<=22&&!picked.some(p=>key(p.text).includes(key(l.text)))
   &&picked.some(p=>boxGap(p,l)<seed.glyph*.6)).sort((a,b)=>b.glyph-a.glyph)[0];
  if(next)picked.push(next);return !!next;
 };
 while(picked.length<5&&join(l=>!l.brand));
 // "매일" + "두유": a bare food word needs its brand to be a useful name.
 if(picked.length===1&&foods.includes(key(seed.text)))join(l=>l.brand);
 const columns=rowsFromColumns(picked),name=columns||readingOrder(picked).map(l=>l.text).join(' ');
 if(!valid(name)||descriptor.test(name))return null;
 const rival=largest(names.filter(l=>!picked.includes(l)&&l.korean===seed.korean&&!key(name).includes(key(l.text))));
 const dominance=rival?seed.glyph/rival.glyph:3,known=foodWord.test(name);
 const large=!dense||seed.glyph>=median*2.2;
 // English ingredient and nutrition panels have no product title to trust.
 const latinPanel=!seed.korean&&lines.some(l=>/\bingr[eé]dients?\b|nutrition facts/i.test(l.text));
 const safe=large&&!latinPanel&&(known||dominance>=(seed.korean?1.25:1.6));
 // Short pieces without a real food word are usually a misread layout, so let another pass decide.
 const pieces=picked.length>=3&&picked.every(l=>l.text.replace(/\s/g,'').length<=2);
 const broken=columns?!foodlike(columns):pieces&&!longFood.test(name);
 // A large line naming no food may be an unlisted brand above the real, smaller product name.
 const food=foodlike(name)?null:largest(names.filter(l=>!picked.includes(l)&&l.korean&&l.text.length>=3&&foodlike(l.text)&&l.glyph>=seed.glyph*.2));
 const score=broken?45:72+(known?10:0)+Math.min(8,Math.round(dominance*2));
 return {name,safe:safe&&!broken&&!food,score,joined:picked.length>1,alternative:food&&{name:food.text,score:score+4}};
}
function candidatesFrom(result){
 const lines=recognizedLines(result).map((l,i)=>({...l,text:normalize(l.text),index:i})),out=[];
 const heights=lines.map(l=>l.height||0).filter(Boolean).sort((a,b)=>a-b),median=heights[Math.floor(heights.length/2)]||0;
 const dense=lines.some(l=>sectionHeading.test(l.text));
 const blockedBlocks=new Set(lines.filter(l=>sectionHeading.test(l.text)&&l.block!=null).map(l=>l.block));
 let section=null;
 const add=(raw,line,explicit=false,joined=false)=>{
  if(metadata.test(raw)&&!explicit)return;
  const name=clean(raw);if(!valid(name)||descriptor.test(name))return;
  const known=foodWord.test(name),prominent=median>0&&(line.height||0)>=median*1.35;
  if(!explicit&&!known&&!prominent)return;
  const score=(explicit?120:0)+(known?65:0)+(prominent?15:0)+(joined?12:0)-Math.max(0,name.length-25);
  const safe=explicit||(!result?.cropped&&known&&(!dense||prominent));
  out.push({name,key:key(name),score,ingredient:inferIngredient(name),safe,source:explicit?'제품명 표시':joined?'이어진 제품 이름':known?'제품 이름 후보':'이름인지 확인 필요',context:raw.slice(0,100)});
 };
 for(let i=0;i<lines.length;i++){
  const line=lines[i],text=line.text;
  if(!text){section=null;continue;}
  const label=productField.exec(text);
  if(label){
   section=null;
   const inline=text.slice(label.index+label[0].length);
   if(inline){add(inline,line,true);continue;}
   const following=lines[i+1];
   const adjacent=following&&(!line.height||near(line,following)||line.block!=null&&line.block===following.block)?following:null;
   const value=adjacent||lines.filter(l=>l.index!==i&&near(line,l)&&!metadata.test(l.text)&&!productField.test(l.text)).sort((a,b)=>Math.abs(a.y-line.y)-Math.abs(b.y-line.y))[0];
   if(value&&!metadata.test(value.text))add(value.text,value,true);
   continue;
  }
  if(sectionHeading.test(text)){section=line;continue;}
  if(metadata.test(text))continue;
  if(line.block!=null&&blockedBlocks.has(line.block))continue;
  // Keep ingredient-list continuations out, even when they contain food words.
  if(section){
   const separate=line.block!=null&&section.block!=null&&line.block!==section.block;
   const large=median>0&&(line.height||0)>=median*1.6;
   if(!(separate&&large))continue;
   section=null;
  }
  const following=lines[i+1];
  if(descriptor.test(text)&&following&&!metadata.test(following.text)&&foodWord.test(following.text)&&(!line.height||near(line,following))){add(text+' '+following.text,line,false,true);}
  else add(text,line);
 }
 const title=titleFrom(lines,dense,blockedBlocks);
 if(title){
  const same=out.find(c=>c.key===key(title.name));
  if(same?.safe&&!title.alternative)title.safe=true;
  // Small copy that merely mentions a food must not outrank the large title.
  for(const c of out)if(c.source!=='제품명 표시'){c.score=Math.min(c.score,50);c.safe=false;}
  out.unshift({name:title.name,key:key(title.name),score:title.score,ingredient:inferIngredient(title.name),safe:title.safe&&!result?.cropped,
   source:title.joined?'이어진 제품 이름':'제품 이름 후보',context:title.name.slice(0,100)});
  if(title.alternative&&valid(title.alternative.name)){
   const {name,score}=title.alternative;
   for(let i=out.length-1;i>=0;i--)if(out[i].key===key(name)&&out[i].source!=='제품명 표시')out.splice(i,1);
   out.unshift({name,key:key(name),score,ingredient:inferIngredient(name),safe:false,source:'제품 이름 후보',context:name});
  }
 }
 return out;
}
export function extractNames(result){
 const readings=result?.readings||[result],out=[];
 for(const reading of readings){
  if(reading?.role==='date')continue;
  for(const c of candidatesFrom(reading)){
   const existing=out.find(x=>x.key===c.key);
   if(!existing)out.push(c);else if(c.score>existing.score){const safe=existing.safe||c.safe;Object.assign(existing,c,{safe});}
  }
 }
 out.sort((a,b)=>b.score-a.score);
 const top=out[0],rival=out.find((c,i)=>i>0&&!top.key.includes(c.key)&&!c.key.includes(top.key));
 const ambiguous=top&&rival&&top.score-rival.score<12;
 return out.slice(0,6).map((c,i)=>({...c,automatic:i===0&&c.safe&&!ambiguous,confidence:c.safe?'candidate':'review'}));
}
export function hasReliableName(result){return !!extractNames(result)[0]?.automatic;}
