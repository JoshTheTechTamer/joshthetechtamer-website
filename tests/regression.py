"""Tech Tamer main site regression checks (Big ask 3, Dec 7, 2026).
Every check is named for the past fix (commit) it guards. Read-only: GET page loads only, no form submits.
usage: regression.py BASE_URL [--only R01,R02] [--json out.json]
Tracking beacons (Meta Pixel, Google tags, CF analytics) are blocked so test runs never count as visits."""
import sys,re,json,argparse
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser(); ap.add_argument('base'); ap.add_argument('--only'); ap.add_argument('--json'); a=ap.parse_args()
BASE=a.base.rstrip('/')
BLOCK=('connect.facebook.net','facebook.com/tr','googletagmanager','google-analytics','googleadservices','doubleclick','cloudflareinsights')
PAGES=['/','/services','/business','/digital-kits','/rates','/about','/contact','/website-package','/tech-help-muscatine','/service-area','/scam-help','/tech-help-quad-cities','/privacy','/tt-callers','/tt-signing','/vel']
def ext(p):  # old builds (before b0a4ba6) only have .html files
    return p
CHECKS=[]
def check(cid,commit,desc):
    def d(fn): CHECKS.append((cid,commit,desc,fn)); return fn
    return d
cache={}
def html(pw,path):
    if path in cache: return cache[path]
    r=API.get(BASE+path,max_redirects=5); s=r.text() if r.ok else ''
    if not r.ok and not path.endswith('.html') and path!='/':  # old builds: try .html
        r2=API.get(BASE+path+'.html'); s=r2.text() if r2.ok else ''
    cache[path]=s; return s
def load(ctx,path,w=390):
    pg=ctx.new_page(); pg.set_viewport_size({'width':w,'height':844})
    r=pg.goto(BASE+path,wait_until='networkidle')
    if r and r.status==404 and path!='/': pg.goto(BASE+path+'.html',wait_until='networkidle')
    return pg
def vis_text(s):
    s=s.split('</head>',1)[-1]; s=re.sub(r'<(script|style|svg|noscript)\b.*?</\1>','',s,flags=re.S); s=re.sub(r'<span style="white-space:nowrap">([^<]*)</span>',r'\1',s)
    return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',s))
@check('R01','3594c3d','Fix broken JSON-LD after hours update: every JSON-LD block parses')
def r01(pw,ctx):
    bad=[]
    for p in PAGES:
        for blk in re.findall(r'<script type="application/ld\+json">(.*?)</script>',html(pw,p),re.S):
            try: json.loads(blk)
            except Exception as e: bad.append((p,str(e)[:60]))
    n=sum(len(re.findall(r'application/ld\+json',html(pw,p))) for p in PAGES)
    return (not bad and n>0), f'{n} blocks, bad={bad}'
@check('R02','c01d16a',"Website Package nav 'Rates & FAQ' points at the Rates page (was /website-package.html)")
def r02(pw,ctx):
    s=html(pw,'/website-package'); m=re.findall(r'<a [^>]*href="([^"]*)"[^>]*>\s*Rates (?:&amp;|&) FAQ\s*</a>',s)
    return (bool(m) and all(re.fullmatch(r'/?rates(\.html)?',h) for h in m)), f'hrefs={m}'
@check('R03','b0a4ba6','Extensionless self-canonical on every page (absolute https, no .html)')
def r03(pw,ctx):
    bad=[]
    for p in PAGES:
        c=re.findall(r'<link rel="canonical" href="([^"]+)"',html(pw,p))
        want='https://joshthetechtamer.com'+('/' if p=='/' else p)
        if c!=[want]: bad.append((p,c))
    return not bad, f'bad={bad[:4]}'
@check('R05','0119ca7',"'plain English' replaced with 'no tech jargon' sitewide")
def r05(pw,ctx):
    hits=[p for p in PAGES if re.search(r'plain english',html(pw,p),re.I)]
    return not hits, f'pages with "plain English": {hits}'
@check('R06','95a3991','Free consults never read as free visits ("Free consultation" generic offer removed)')
def r06(pw,ctx):
    hits=[p for p in PAGES if re.search(r'free consultation',html(pw,p),re.I)]
    return not hits, f'pages saying "free consultation": {hits}'
@check('R07','b0c0231','Hyphenated words never break across lines (rendered white-space:nowrap)')
def r07(pw,ctx):
    bad=[]
    for p in ['/','/website-package','/rates','/tech-help-muscatine','/contact']:
        pg=load(ctx,p,344)
        bad+= [(p,x) for x in pg.evaluate(r"""()=>{const out=[];const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
          while(n=tw.nextNode()){const el=n.parentElement;if(!el||el.closest('script,style,svg,noscript,[hidden],[aria-hidden="true"]'))continue;
          const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')continue;
          const m=n.textContent.match(/(?<![\w\-])\w[\w’']*(?:-\w[\w’']*)+/);if(m&&!['nowrap','pre'].includes(cs.whiteSpace)&&!el.closest('[style*="nowrap"]'))out.push(m[0])}return out.slice(0,5)}""")]
        pg.close()
    return not bad, f'breakable hyphenated words: {bad[:6]}'
@check('R08','d7ad1bd','Meta Pixel is Tech Tamer Website 2026 (2593358904460834) on every page, old 2603109980130782 gone')
def r08(pw,ctx):
    bad=[p for p in PAGES if "fbq('init', '2593358904460834')" not in html(pw,p).replace('"',"'") and "fbq('init','2593358904460834')" not in html(pw,p).replace('"',"'") or '2603109980130782' in html(pw,p)]
    return not bad, f'pages wrong/missing pixel: {bad}'
@check('R09','a20cadd','72-hour go-live is the only promise (no 48-hour) on /website-package')
def r09(pw,ctx):
    t=vis_text(html(pw,'/website-package'))
    return ('72' in t and not re.search(r'48[- ]hour',t,re.I)), f'72 present={"72" in t}; 48-hour hits={re.findall(r".{20}48[- ]hour.{10}",t)[:2]}'
@check('R10','597c640','Public email josh@joshthetechtamer.com shown on /contact (rendered, after CF email decode)')
def r10(pw,ctx):
    pg=load(ctx,'/contact',1280); t=pg.inner_text('main'); hrefs=pg.eval_on_selector_all('a[href^="mailto:"]','e=>e.map(x=>x.href)'); pg.close()
    return ('josh@joshthetechtamer.com' in t), f'mailto={hrefs[:3]}'
@check('R11','652482d','TT Signing journey has no QR-code or ID-photo step')
def r11(pw,ctx):
    t=vis_text(html(pw,'/tt-signing'))
    hits=re.findall(r'.{25}(?:QR code|photo of (?:your|their) ID|ID photo).{15}',t,re.I)
    return (bool(t) and not hits), f'hits={hits[:3]}'
@check('R12','ee9dc04','/website-package#examples lands on Examples at 390 (no content-visibility placeholders)')
def r12(pw,ctx):
    pg=ctx.new_page(); pg.set_viewport_size({'width':390,'height':844}); pg.goto(BASE+'/website-package#examples',wait_until='networkidle'); pg.wait_for_timeout(1200)
    top=pg.evaluate("(()=>{const e=document.getElementById('examples');return e?Math.round(e.getBoundingClientRect().top):null})()")
    cv=pg.evaluate("[...document.querySelectorAll('section')].filter(s=>getComputedStyle(s).contentVisibility==='auto').length"); pg.close()
    return (top is not None and -10<=top<=220 and cv==0), f'#examples top={top}px, content-visibility:auto sections={cv}'
@check('R13','8d27345','josh-helping photo alt names Madonna, not "a woman"/a client')
def r13(pw,ctx):
    bad=[];n=0
    for p in ['/services','/digital-kits']:
        for alt in re.findall(r'<img[^>]*josh-helping[^>]*alt="([^"]*)"|<img[^>]*alt="([^"]*)"[^>]*josh-helping',html(pw,p)):
            alt=alt[0] or alt[1]; n+=1
            if 'Madonna' not in alt or re.search(r'woman|client',alt,re.I): bad.append((p,alt))
    return (n>0 and not bad), f'{n} imgs, bad={bad}'
@check('R14','6eeee5a','Header animation has a visible Pause control (WCAG 2.2.2)')
def r14(pw,ctx):
    c2=ctx.browser.new_context(reduced_motion='no-preference'); c2.route('**/*',lambda r:r.abort() if any(x in r.request.url for x in BLOCK) else r.continue_())
    pg=load(c2,'/',1280)
    n=pg.evaluate("[...document.querySelectorAll('.site-header button')].filter(b=>/pause/i.test((b.getAttribute('aria-label')||'')+b.textContent)&&b.offsetParent!==null).length"); pg.close(); c2.close()
    return n>0, f'pause buttons={n}'
@check('R15','1de2e93','Privacy policy discloses the Meta Pixel and ad cookies')
def r15(pw,ctx):
    t=vis_text(html(pw,'/privacy')); return ('Meta Pixel' in t and re.search(r'cookie',t,re.I) is not None), f'len={len(t)}'
@check('R16','46934fa','Every page footer links to /privacy')
def r16(pw,ctx):
    bad=[p for p in PAGES if not re.search(r'<footer.*href="/privacy(\.html)?"',html(pw,p),re.S)]
    return not bad, f'missing: {bad}'
@check('R17','e3398fe','/tech-help-quad-cities linked from the homepage body and the footer')
def r17(pw,ctx):
    s=html(pw,'/'); body,_,foot=s.partition('<footer')
    return ('/tech-help-quad-cities' in body.split('<main',1)[-1] and '/tech-help-quad-cities' in foot), ''
@check('R18','638bca1',"Main menu says 'Get a Website' -> /website-package on every page")
def r18(pw,ctx):
    bad=[p for p in PAGES if not re.search(r'<a [^>]*href="/website-package(\.html)?"[^>]*>\s*Get a Website\s*<',html(pw,p))]
    return not bad, f'missing: {bad}'
@check('R19','18a235a','Contact form has the Turnstile box with a sitekey, and Turnstile loads once the form is reached')
def r19(pw,ctx):
    pg=load(ctx,'/contact',390)
    ok=pg.evaluate("!!document.querySelector('#request-turnstile[data-sitekey]')")
    if ok: pg.locator('#request-turnstile').scroll_into_view_if_needed(); pg.wait_for_timeout(800)
    loaded=pg.evaluate("[...document.scripts].some(s=>/challenges\\.cloudflare\\.com\\/turnstile\\/v0\\/api\\.js/.test(s.src))"); pg.close()
    return (ok and loaded), f'box={ok} api.js in DOM after scroll={loaded}'
@check('R20','a20cadd','Care Plan never called "required" or "included" (Josh t4727u/t4729u)')
def r20(pw,ctx):
    hits=[]
    for p in PAGES:
        t=vis_text(html(pw,p))+' '+' '.join(re.findall(r'<script type="application/ld\+json">(.*?)</script>',html(pw,p),re.S)); hits+=[(p,h) for h in re.findall(r'.{0,30}(?:required Care Plan|Care Plan is (?:required|included)|Care Plan included).{0,20}',t,re.I)]
    return not hits, f'{hits[:3]}'
@check('R21','e8fef16','Schema hours match the site: 8 AM-8 PM, Wednesday appointment setting only')
def r21(pw,ctx):
    s=html(pw,'/'); blk=[json.loads(b) for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S)]
    txt=json.dumps(blk); ok=('"08:00"' in txt and '"20:00"' in txt and 'Wednesday' not in json.dumps([x for x in re.findall(r'"dayOfWeek": \[[^\]]*\]',txt)]))
    return ok and '8 AM–8 PM' in vis_text(s), 'opens 08:00 closes 20:00 and Wednesday not in open days'
@check('P01','bigask-20261207','Perf fix: no Google Fonts requests (Montserrat self-hosted, same files)')
def p01(pw,ctx):
    reqs=[]
    for p in ['/','/website-package','/digital-kits']:
        pg=ctx.new_page(); pg.on('request',lambda r: ('fonts.googleapis' in r.url or 'fonts.gstatic' in r.url) and reqs.append(r.url)); pg.goto(BASE+p,wait_until='networkidle'); pg.close()
    return not reqs, f'{len(reqs)} Google Fonts requests'
@check('P02','bigask-20261207','Perf fix: Turnstile is not fetched at first paint on a phone (before the form is reached)')
def p02(pw,ctx):
    reqs=[]; pg=ctx.new_page(); pg.set_viewport_size({'width':390,'height':844})
    pg.on('request',lambda r: 'challenges.cloudflare.com' in r.url and reqs.append(r.url)); pg.goto(BASE+'/contact',wait_until='load'); pg.wait_for_timeout(1500); pg.close()
    return not reqs, f'{len(reqs)} Turnstile requests before scrolling'
@check('P03','bigask-20261207','No own-origin request fails (4xx/5xx) on any page at 390 (guards deleted/renamed assets)')
def p03(pw,ctx):
    bad=[]
    for p in PAGES+['/tt-callers/privacy','/vel/terms']:
        pg=ctx.new_page(); pg.on('response',lambda r: r.status>=400 and BASE in r.url and bad.append((p,r.status,r.url.replace(BASE,'')))); pg.goto(BASE+p,wait_until='networkidle'); pg.close()
    return not bad, f'{len(bad)} failing own requests: {bad[:4]}'
@check('P04','bigask-20261207','Every /assets and /images file referenced by a page, its CSS or its JS exists (HTTP 200) - guards asset cleanup')
def p04(pw,ctx):
    refs={}
    def grab(src,origin):
        for u in re.findall(r'["\'(=](/(?:assets|images)/[A-Za-z0-9_./%-]+\.(?:png|jpe?g|webp|gif|svg|css|js|woff2?|ico|json|webmanifest))',src): refs.setdefault(u,origin)
    css=set()
    for p in PAGES+['/tt-callers/privacy','/vel/terms','/404.html']:
        s=html(pw,p) if not p.endswith('.html') else API.get(BASE+p).text(); grab(s,p)
        css|=set(re.findall(r'href="(/assets/[^"?]+\.css)',s))
    for c in sorted(css|{u for u in refs if u.endswith(('.js',))}):
        grab(API.get(BASE+c).text(),c)
    bad=[(o,u) for u,o in sorted(refs.items()) if API.get(BASE+u).status!=200]
    return not bad, f'{len(refs)} referenced files checked, {len(bad)} missing: {bad[:4]}'
@check('D01','card t4835s21618 (Dec 7, 2026)','Domain wording: no text says the domain is on / comes with the Care Plan; the domain first year is in the $800 build')
def d01(pw,ctx):
    old_pats=[r'is on the \$25/month Care Plan', r'Hosting and your domain are on', r'how hosting and your domain stay in place', r'hosting and your web address stay in place', r'hosted, maintained, and your domain renewed']
    bad=[];good=0;req=[]
    for p in PAGES:
        s=html(pw,p)
        t=vis_text(s)+' '+' '.join(re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S))
        for pat in old_pats:
            for m in re.finditer(pat,t):
                ctx_=t[max(0,m.start()-70):m.end()+10]
                if pat.startswith('is on the') and re.search(r'(?:email address at your own domain \(like [^)]*\)|Hosting)\s*$',t[:m.start()]): continue   # email-address bullets and 'Hosting is on the Care Plan' are allowed
                bad.append((p,m.group(0)))
        good+=len(re.findall(r'first year is included in the \$800',t))
        req+=[(p,m.group(0)) for m in re.finditer(r'required Care Plan|Care Plan is (?:required|included)|Care Plan included',t,re.I)]
    return (not bad and good>0 and not req), f'old domain-on-Care-Plan phrases: {bad[:6]}; "first year is included in the $800" x{good}; required/included Care Plan: {req[:2]}'
def main():
    res=[]
    global API
    with sync_playwright() as p:
        API=p.request.new_context()
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=b.new_context(reduced_motion='reduce'); ctx.route('**/*',lambda r:r.abort() if any(x in r.request.url for x in BLOCK) else r.continue_())
        for cid,commit,desc,fn in CHECKS:
            if a.only and cid not in a.only.split(','): continue
            try: ok,detail=fn(p,ctx)
            except Exception as e: ok,detail=False,'ERROR '+str(e)[:200]
            res.append({'id':cid,'fix':commit,'check':desc,'pass':bool(ok),'detail':detail}); print(('PASS' if ok else 'FAIL'),cid,commit,desc,'|',detail,flush=True)
        b.close()
    if a.json: json.dump({'base':BASE,'results':res},open(a.json,'w'),indent=1)
    print(f"{sum(r['pass'] for r in res)}/{len(res)} passed")
main()
