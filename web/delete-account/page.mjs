import {TEXT,readLink,createFlow} from './flow.mjs';
const $=id=>document.getElementById(id),config=JSON.parse($('config').textContent);
const flow=createFlow({...config,fetch:window.fetch.bind(window)});
let locale=(navigator.language||'').toLowerCase().startsWith('ko')?'ko':'en',identity=null,status='';
function render(){
 document.documentElement.lang=locale;document.title=TEXT[locale].title;
 for(const node of document.querySelectorAll('[data-t]'))node.textContent=TEXT[locale][node.dataset.t];
 $('language').textContent=locale==='ko'?'English':'한국어';
 $('status').textContent=status?TEXT[locale][status]:'';$('status').hidden=!status;
 $('identify').hidden=!!identity||status==='done';$('confirm').hidden=!identity;
 $('account').textContent=identity?.email||'';$('remove').disabled=!$('agree').checked;
}
const show=key=>{status=key;render();};
async function run(fn){
 const fields=[...document.querySelectorAll('fieldset')];if(fields.some(x=>x.disabled))return;
 fields.forEach(x=>{x.disabled=true;});show('busy');
 let next;try{next=await fn()||'';}catch(e){next=TEXT.en[e.message]?e.message:'failed';if(next==='stale')reset();}
 fields.forEach(x=>{x.disabled=false;});show(next);
}
function reset(){identity=null;$('agree').checked=false;$('password').value='';}
$('language').onclick=()=>{locale=locale==='ko'?'en':'ko';render();};
$('agree').onchange=render;
$('cancel').onclick=()=>{reset();show('');};
$('identify').onsubmit=e=>{e.preventDefault();run(async()=>{identity=await flow.signIn($('email').value,$('password').value);$('password').value='';});};
$('link').onclick=()=>run(async()=>{await flow.sendLink($('email').value,location.origin+location.pathname);return 'linkSent';});
$('confirm').onsubmit=e=>{e.preventDefault();if(!$('agree').checked)return;run(async()=>{await flow.remove(identity.token);reset();return 'done';});};
const link=readLink(location.hash);
// Keep the token out of the address bar and history.
if(location.hash)history.replaceState(null,'',location.pathname);
render();
if(link.token)run(async()=>{identity=await flow.open(link.token);});else if(link.error)show(link.error);
