// R04 (fixes e268841 -> 8724921 -> 46f8387): every /demos-gallery URL 301s to /website-package#examples, auth/logout stay on the gate.
// Runs the real Pages Function with a fake context. usage: node r04_gallery_redirect.mjs <repo-root>
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.argv[2]; let mod;
try { mod=await import(pathToFileURL(path.join(root,'functions/demos-gallery/_middleware.js')).href); } catch(e){ console.log('FAIL R04 no gallery middleware:',e.message.slice(0,80)); process.exit(1); }
let fails=0;
for (const p of ['/demos-gallery','/demos-gallery/','/demos-gallery/tpl-hairstudio/']) {
  const ctx={request:new Request('https://joshthetechtamer.com'+p),env:{},next:async()=>new Response('GALLERY PAGE',{status:200}),waitUntil(){} ,params:{}};
  let r; try { r=await mod.onRequest(ctx); } catch(e){ r={status:'ERR '+e.message.slice(0,60),headers:new Headers()}; }
  const loc=r.headers.get('Location'); const ok=r.status===301 && loc==='https://joshthetechtamer.com/website-package#examples';
  if(!ok) fails++; console.log(ok?'PASS':'FAIL','R04',p,'->',r.status,loc);
}
process.exit(fails?1:0);
