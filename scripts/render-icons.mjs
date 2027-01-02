// Renders the app and store images from the SVG shapes below.
// Usage: node scripts/render-icons.mjs   (needs Playwright with Chromium; not an app dependency)
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const GREEN='#356a50',CREAM='#fffef6',LINE='#a5b593',AMBER='#e3b565',LEAF='#94ad70';

// Every mark is drawn on a 1024 canvas and stays inside Android's safe circle (radius 312).
const leaf=(cx,cy,s,fill,vein)=>`<g transform="translate(${cx} ${cy}) scale(${s})"><path d="M-4 62C-58 52-62-12-10-40C18-56 44-52 58-58C66 2 52 58-4 62Z" fill="${fill}"/><path d="M-22 88C-14 40 6 4 34-22" stroke="${vein}" stroke-width="11" stroke-linecap="round" fill="none"/></g>`;
export const concepts={
 // A: a fridge with one compartment lit up ("한 칸")
 a:`<path d="M352 454H672V700a62 62 0 0 1-62 62H414a62 62 0 0 1-62-62Z" fill="${CREAM}"/><path d="M352 454V324a62 62 0 0 1 62-62h196a62 62 0 0 1 62 62v130Z" fill="${AMBER}"/><rect x="352" y="444" width="320" height="20" fill="${GREEN}"/><rect x="396" y="336" width="22" height="70" rx="11" fill="${GREEN}"/><rect x="396" y="510" width="22" height="104" rx="11" fill="${GREEN}"/>${leaf(548,626,1.05,LEAF,GREEN)}`,
 // B: four compartments, one of them filled
 b:`<g fill="none" stroke="${CREAM}" stroke-width="26"><rect x="315" y="315" width="180" height="180" rx="44"/><rect x="315" y="529" width="180" height="180" rx="44"/><rect x="529" y="529" width="180" height="180" rx="44"/></g><rect x="516" y="302" width="206" height="206" rx="54" fill="${AMBER}"/>${leaf(614,400,.95,GREEN,AMBER)}`,
 // C: a shelf with an egg and a milk carton
 c:`<rect x="292" y="640" width="440" height="34" rx="17" fill="${CREAM}"/><path d="M352 640V452l44-76h128l44 76v188Z" fill="${CREAM}"/><path d="M352 452h216v26H352Z" fill="${AMBER}"/><rect x="390" y="346" width="140" height="40" rx="14" fill="${AMBER}"/><path d="M590 560c0-52 26-92 56-92s56 40 56 92-25 80-56 80-56-28-56-80Z" fill="${LEAF}"/>`
};
// One-colour version of A. Android tints it, so details are cut out with a mask.
const mono=`<defs><mask id="m"><rect width="1024" height="1024" fill="#fff"/><rect x="340" y="442" width="344" height="24" fill="#000"/><rect x="396" y="336" width="22" height="70" rx="11" fill="#000"/><rect x="396" y="510" width="22" height="104" rx="11" fill="#000"/>${leaf(548,626,1.05,'#000','#fff')}</mask></defs><rect x="352" y="262" width="320" height="500" rx="62" fill="#fff" mask="url(#m)"/>`;
// The notification icon is shown at about 24dp, so it drops the leaf.
const notify=`<defs><mask id="n"><rect width="96" height="96" fill="#fff"/><rect x="0" y="35" width="96" height="7" fill="#000"/><rect x="32" y="18" width="7" height="11" rx="3" fill="#000"/><rect x="32" y="50" width="7" height="18" rx="3" fill="#000"/></mask></defs><rect x="20" y="6" width="56" height="84" rx="13" fill="#fff" mask="url(#n)"/>`;
const svg=(body,{w=1024,h=w,box=`0 0 1024 1024`,bg=''}={})=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${bg?`<rect width="1024" height="1024" fill="${bg}"/>`:''}${body}</svg>`;
// Full icons are cropped tighter than adaptive layers because no launcher mask zooms them.
const full=(body,w)=>svg(body,{w,box:'112 112 800 800',bg:GREEN});
const feature=`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500"><rect width="1024" height="500" fill="${GREEN}"/><svg x="90" y="0" width="500" height="500" viewBox="212 212 600 600">${concepts.a}</svg><text x="560" y="262" font-family="'Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif" font-size="118" font-weight="700" fill="${CREAM}">한칸</text><text x="564" y="326" font-family="Arial,'Liberation Sans',sans-serif" font-size="42" fill="#d5e2c9">Hankan</text></svg>`;

const browser=await chromium.launch();
const page=await browser.newPage();
const render=async(file,markup,w,h=w,transparent=false)=>{
 await page.setViewportSize({width:w,height:h});
 await page.setContent(`<style>*{margin:0}svg{display:block}</style>${markup}`);
 const out=resolve(root,file);mkdirSync(dirname(out),{recursive:true});
 await page.screenshot({path:out,omitBackground:transparent});
};
for(const [name,body] of Object.entries(concepts)){
 writeFileSync(resolve(root,`assets/source/icon-${name}.svg`),full(body,1024)+'\n');
}
await render('assets/icon.png',full(concepts.a,1024),1024);
await render('assets/adaptive-foreground.png',svg(concepts.a),1024,1024,true);
await render('assets/adaptive-monochrome.png',svg(mono),1024,1024,true);
await render('assets/notification-icon.png',svg(notify,{w:96,box:'0 0 96 96'}),96,96,true);
await render('assets/favicon.png',full(concepts.a,48),48);
await render('store/play-icon-512.png',full(concepts.a,512),512);
await render('store/feature-graphic-1024x500.png',feature,1024,500);
// Comparison sheet: each concept as a round and a rounded-square launcher icon, then small sizes.
const tile=(body,size,r)=>`<div style="width:${size}px;height:${size}px;border-radius:${r};overflow:hidden">${svg(body,{w:size,box:'171 171 682 682',bg:GREEN})}</div>`;
const sheet=`<div style="display:flex;background:#fbfcf7;width:1080px;height:520px;font:600 26px sans-serif;color:#243f35">${Object.entries(concepts).map(([n,b])=>`<div style="width:360px;display:flex;flex-direction:column;align-items:center;gap:26px;padding-top:34px"><div>${n.toUpperCase()}</div>${tile(b,220,'24%')}<div style="display:flex;gap:20px;align-items:center">${tile(b,96,'50%')}${tile(b,48,'50%')}${tile(b,28,'50%')}</div></div>`).join('')}</div>`;
await render('store/icon-concepts.png',sheet,1080,520);
await browser.close();
