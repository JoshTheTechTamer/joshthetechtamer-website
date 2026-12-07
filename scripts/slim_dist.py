"""Big-ask slim pass (Dec 7, 2026). Runs on dist/ after cf_build.sh copies the public files.
Only changes what is deployed; repo sources, templates and backups stay untouched.
1) Drop deploy-only dead weight: unreferenced GIFs, original PNG/JPG masters whose optimized
   variants are what pages use, source art, superseded rev4 app files, unreferenced image variants.
2) Self-host Google Fonts Montserrat (identical v31 files and @font-face rules, same position in <head>).
3) Purge CSS selectors whose classes/ids appear nowhere in deployed HTML/JS/Functions (original formatting kept; comments dropped).
4) Contact page: load Turnstile when the form nears the viewport or is touched, not at first paint.
5) _headers: 7-day cache for /assets (was 4 h), 1-year immutable for fonts (file names never change).
"""
import os,re,shutil,sys,json,subprocess
D=sys.argv[1] if len(sys.argv)>1 else 'dist'; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
removed=[]
DROP=['images/services/bXlk4WK.gif','images/services/fUIUh4O.gif','images/services/NBMJlBt.gif','images/services/hpVqJwI.gif',
 'assets/about-cta-laptop.png','assets/tech-help-cta-headache.png','assets/business-cta-working.png','assets/contact-hero.png',
 'assets/home-cta-housecall.png','assets/rates-hero.png','assets/rates-cta-shrug.png','assets/josh-business.jpg','assets/josh-helping.jpg','assets/josh.jpg',
 'assets/optimized/hero-logo-1200.png','assets/optimized/hero-logo-400.png','assets/optimized/hero-logo-256.png','assets/optimized/logo-1080.webp','assets/optimized/logo-640.webp','assets/optimized/logo-nav.png',
 'assets/kits-hero.webp','assets/home-client-visit.webp',
 'assets/website-package/jtt-home-mobile-tall-450.webp','assets/website-package/jtt-home-mobile-tall-300.webp','assets/website-package/wp-hero-tall-1280.webp','assets/website-package/wp-hero-tall-720.webp',
 'assets/website-package/jtt-home-desktop-1440.webp','assets/website-package/jtt-home-desktop-800.webp','assets/website-package/wp-hero-desktop-1440.webp','assets/website-package/wp-hero-desktop-800.webp',
 'assets/website-package/jtt-home-mobile-600.webp','assets/website-package/jtt-home-mobile-300.webp',
 'assets/apps/tt-signing-rev4.js','assets/apps/tt-signing-rev4.css','source-art']
# KEEP on purpose although no page references them: email-signature logos and kit covers (used off-site),
# IndexNow key, favicons, header layer PNGs (header-animation.js), gallery.css (preview gate login page), demos/* (gated previews).
for p in DROP:
    f=os.path.join(D,p)
    if os.path.isdir(f): removed.append((p,sum(os.path.getsize(os.path.join(a,b)) for a,_,bs in os.walk(f) for b in bs))); shutil.rmtree(f)
    elif os.path.isfile(f): removed.append((p,os.path.getsize(f))); os.remove(f)
# 2) fonts
os.makedirs(os.path.join(D,'assets/fonts/gf'),exist_ok=True)
for f in os.listdir(os.path.join(R,'assets/fonts/gf')): shutil.copy(os.path.join(R,'assets/fonts/gf',f),os.path.join(D,'assets/fonts/gf',f))
GF={'900':open(os.path.join(R,'data/gf-900-selfhost.css')).read(),'800;900':open(os.path.join(R,'data/gf-800-900-selfhost.css')).read()}
htmls=[os.path.join(a,b) for a,_,bs in os.walk(D) for b in bs if b.endswith('.html') and not a.startswith(os.path.join(D,'demos'))]
for f in htmls:
    s=open(f).read(); o=s
    s=s.replace('<link rel="preconnect" href="https://fonts.googleapis.com">','').replace('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>','')
    s=re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?family=Montserrat:wght@(900|800;900)&display=swap" rel="stylesheet"(?: media="print" onload="this\.media=\'all\'")?>',lambda m:'<style>'+GF[m.group(1)]+'</style>',s)
    if s!=o: open(f,'w').write(s)
# 3) CSS purge (+ cache-bust the purged files)
css=['assets/site.css','assets/design.css','assets/website-package.css','assets/apps-home.css','assets/apps.css','assets/apps/apps-rev5.css','assets/apps/tt-signing-lockup.css']
out=subprocess.run([sys.executable,os.path.join(R,'scripts/purge_css.py'),D,os.path.join(R,'functions')]+[os.path.join(D,c) for c in css],capture_output=True,text=True,check=True).stdout
# (no ?v= bump: purged files only lose unused rules, so a cached old copy is a harmless superset)
# 4) Turnstile on contact: same api.js URL and onload callback, loaded on approach/interaction
TS='<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTechTamerTurnstile" async defer></script>'
LAZY=('<script>(()=>{const u="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTechTamerTurnstile";let done=false;'
 'const go=()=>{if(done)return;done=true;const s=document.createElement("script");s.src=u;s.async=true;document.head.appendChild(s)};'
 'const box=document.getElementById("request-turnstile");const form=box&&box.closest("form");if(!box){go();return}'
 'if("IntersectionObserver"in window){const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();go()}},{rootMargin:"600px 0px"});io.observe(form||box)}else go();'
 '(form||box).addEventListener("focusin",go,{once:true});(form||box).addEventListener("pointerdown",go,{once:true})})()</script>')
c=os.path.join(D,'contact.html'); s=open(c).read()
if TS in s: s=s.replace(TS,''); s=s.replace('</body>',LAZY+'</body>',1); open(c,'w').write(s)
# 5) cache headers (Cloudflare Pages _headers)
open(os.path.join(D,'_headers'),'w').write("/assets/*\n  Cache-Control: public, max-age=604800\n/assets/fonts/*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n")
json.dump({'removed':removed,'removed_bytes':sum(b for _,b in removed),'css':[json.loads(l) for l in out.strip().splitlines()]},open(os.path.join(D,'..','slim-report.json'),'w'),indent=1)
print('slim: removed',len(removed),'paths',sum(b for _,b in removed)//1024,'KB'); print(out)
