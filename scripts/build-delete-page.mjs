// Writes a static folder that any HTTPS host can serve. Only the public URL and publishable key go in.
import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const source=new URL('../web/delete-account/',import.meta.url);
export async function buildDeletePage({url,key,out}){
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url||'')||!/^sb_publishable_[\w-]+$/.test(key||'')||key.includes('YOUR_KEY'))throw Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local first');
 const html=(await readFile(new URL('index.html',source),'utf8')).replace('__SUPABASE_URL__',url).replace('__CONFIG__',JSON.stringify({url,key}));
 await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
 for(const file of ['page.css','page.mjs','flow.mjs'])await cp(new URL(file,source),new URL(file,out));
 await writeFile(new URL('index.html',out),html);
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const out=new URL('../dist-delete-account/',import.meta.url);
 await buildDeletePage({url:process.env.EXPO_PUBLIC_SUPABASE_URL,key:process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,out});
 console.log('Upload this folder to an HTTPS host: '+out.pathname);
}
