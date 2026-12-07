"""Big ask 4: Josh's unstated rules, proven or counterexample. Read-only GETs; trackers blocked.
usage: rules.py BASE OUT.json"""
import sys,re,json
from playwright.sync_api import sync_playwright
BASE=sys.argv[1].rstrip('/'); OUT=sys.argv[2]
PAGES=['/','/services','/business','/digital-kits','/rates','/about','/contact','/website-package','/tech-help-muscatine','/service-area','/scam-help','/tech-help-quad-cities','/privacy','/tt-callers','/tt-signing','/vel','/tt-callers/privacy','/tt-callers/terms','/tt-signing/privacy','/tt-signing/terms','/vel/privacy','/vel/terms']
BLOCK=('connect.facebook.net','facebook.com/tr','googletagmanager','google-analytics','googleadservices','doubleclick','cloudflareinsights','challenges.cloudflare.com')
BRANDS=['Vistaprint','Wix','Squarespace','GoDaddy','Weebly','WordPress','Shopify','Canva','Fiverr','Upwork','Cloudflare','GitHub','Booksy','Vagaro','OpenTable','ChatGPT','OpenAI','Claude','Anthropic','Grok','xAI','ElevenLabs','Twilio','Gumroad','Stripe','Square','Geek Squad','Best Buy','HelloTech','Namecheap','Google Workspace','Microsoft 365']
REMOTE=r'remote(?:ly)? (?:help|support|session|access|fix|repair)|remote(?:ly)?\b|over the phone|phone support|by phone help|TeamViewer|AnyDesk|screen.?shar|virtual (?:visit|appointment|help)|help (?:by|over) (?:phone|video)|video call'
R={}
def add(rid,rule,status,evidence): R[rid]={'rule':rule,'status':status,'evidence':evidence}
def vis(s):
    s=s.split('</head>',1)[-1]; s=re.sub(r'<(script|style|svg|noscript)\b.*?</\1>','',s,flags=re.S); s=re.sub(r'<span style="white-space:nowrap">([^<]*)</span>',r'\1',s)
    return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',s))
with sync_playwright() as p:
    api=p.request.new_context(); H={}; ST={}
    for pg in PAGES:
        r=api.get(BASE+pg,max_redirects=0); ST[pg]=(r.status,r.headers.get('x-robots-tag')); H[pg]=r.text() if r.ok else ''
    allsrc='\n'.join(H.values())
    assets=sorted(set(re.findall(r'(?:src|href)="(/assets/[^"?#]+\.(?:js|css))',allsrc)))
    asrc={a:api.get(BASE+a).text() for a in assets}
    # U1 gallery redirect
    g={u:(lambda r:(r.status,r.headers.get('location')))(api.get(BASE+u,max_redirects=0)) for u in ['/demos-gallery','/demos-gallery/','/demos-gallery/tpl-hairstudio/']}
    home_ok=all(v[0] in (301,308) and v[1] and v[1].rstrip('/').endswith('joshthetechtamer.com') for v in g.values())
    wp_ok=all(v[0]==301 and v[1] and v[1].endswith('/website-package#examples') for v in g.values())
    add('U01','demos-gallery link redirects to the homepage','PROVEN' if home_ok else ('COUNTEREXAMPLE (intentional: redirects to /website-package#examples since commit 46f8387, Oct 20)' if wp_ok else 'COUNTEREXAMPLE'),g)
    gl=[(pg,m) for pg in PAGES for m in re.findall(r'href="[^"]*(?:demos-gallery|/tpl-)[^"]*"',H[pg])]
    add('U01b','No page links to the retired gallery or tpl- templates','PROVEN' if not gl else 'COUNTEREXAMPLE',gl[:5])
    # U2/U3 brands
    hits={}
    for pg in PAGES:
        t=vis(H[pg]); alts=' '.join(re.findall(r'alt="([^"]*)"',H[pg]))
        for b in BRANDS:
            for m in re.finditer(r'.{0,40}\b'+re.escape(b)+r'\b.{0,40}',t+' '+alts):
                hits.setdefault(b,[]).append((pg,m.group(0).strip()))
    add('U02','No other-brand names on the site (vendor/competitor/AI brands)','PROVEN' if not hits else 'COUNTEREXAMPLE (review list)',{b:{'count':len(v),'examples':v[:3]} for b,v in hits.items()})
    vp=[pg for pg in PAGES if re.search('vistaprint',H[pg],re.I)]+[a for a in assets if re.search('vistaprint',asrc[a],re.I)]
    add('U03','Vistaprint is never named (text, alt, file names, code)','PROVEN' if not vp else 'COUNTEREXAMPLE',vp)
    # U6 workers.dev
    wd=[pg for pg in PAGES if 'workers.dev' in H[pg]]+[a for a in assets if 'workers.dev' in asrc[a]]
    add('U06','No workers.dev links anywhere (HTML, CSS, JS)','PROVEN' if not wd else 'COUNTEREXAMPLE',wd)
    # U8 in-person
    rh=[(pg,m.group(0)) for pg in PAGES for m in re.finditer(r'.{0,70}(?:'+REMOTE+r').{0,50}',vis(H[pg]),re.I)]
    add('U08','Tech help is in person only: no remote/phone/video help offered','PROVEN' if not rh else 'REVIEW (matches listed; website builds are allowed to be remote per Dec 3)',rh[:30])
    # U9 pricing
    wp=vis(H['/website-package']); rt=vis(H['/rates'])
    care=('$25' in wp and re.search(r'\$25 ?(?:/|a |per )month',wp) is not None)
    dom=re.findall(r'.{0,90}domain.{0,90}',wp,re.I)
    first_year=any(re.search(r'first year',d,re.I) and re.search(r'\$800|build',d,re.I) for d in dom)
    add('U09a','$25/month Care Plan shown on /website-package','PROVEN' if care else 'COUNTEREXAMPLE',re.findall(r'.{0,50}\$25.{0,50}',wp)[:4])
    add('U09b',"Domain's first year is included in the $800 build (Josh, Dec 7)",'PROVEN' if first_year else 'COUNTEREXAMPLE',dom[:8])
    # U10 schema / indexing
    sch=[json.loads(b) for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>',H['/'],re.S)]
    st=json.dumps(sch)
    noidx=[pg for pg in PAGES if re.search(r'<meta name="robots" content="[^"]*noindex',H[pg]) or (ST[pg][1] and 'noindex' in ST[pg][1])]
    add('U10a','Live pages are indexable (no noindex meta or X-Robots-Tag)','PROVEN' if not noidx else 'COUNTEREXAMPLE',noidx)
    add('U10b','LocalBusiness JSON-LD on home: service-area (no streetAddress), no self-serving aggregateRating/review, phone +1-563-261-0200','PROVEN' if ('LocalBusiness' in st and 'streetAddress' not in st and 'aggregateRating' not in st and '"review"' not in st and '563-261-0200' in st.replace('+1-','').replace('+1 ','')) else 'COUNTEREXAMPLE',{'types':re.findall(r'"@type": "?(\[[^\]]*\]|[A-Za-z]+)',st)[:8],'has_streetAddress':'streetAddress' in st,'aggregateRating':'aggregateRating' in st,'telephone':re.findall(r'"telephone": "([^"]*)"',st)})
    gate=api.get(BASE+'/demos/royalgrooming/',max_redirects=0); gt=gate.text()
    add('U10c','Client previews (/demos/*) stay gated and noindex','PROVEN' if gate.status in (401,403) and ('noindex' in (gate.headers.get('x-robots-tag') or '') or 'noindex' in gt) else 'COUNTEREXAMPLE',{'status':gate.status,'x-robots-tag':gate.headers.get('x-robots-tag'),'meta_noindex':'noindex' in gt})
    sm=api.get(BASE+'/sitemap.xml').text(); locs=re.findall(r'<loc>([^<]+)</loc>',sm)
    bad=[(u,api.get(u.replace('https://joshthetechtamer.com',BASE),max_redirects=0).status) for u in locs]; bad=[x for x in bad if x[1]!=200]
    add('U10d','Every sitemap URL returns 200 with no redirect','PROVEN' if locs and not bad else 'COUNTEREXAMPLE',{'urls':len(locs),'non200':bad})
    titles={pg:(re.findall(r'<title>([^<]*)</title>',H[pg]) or [''])[0] for pg in PAGES}; descs={pg:(re.findall(r'<meta name="description" content="([^"]*)"',H[pg]) or [''])[0] for pg in PAGES}
    dupT=[t for t in set(titles.values()) if list(titles.values()).count(t)>1]; dupD=[d for d in set(descs.values()) if list(descs.values()).count(d)>1 or not d]
    add('U10e','Unique title and meta description per page','PROVEN' if not dupT and not dupD else 'COUNTEREXAMPLE',{'dup_titles':dupT,'dup_or_missing_desc':dupD})
    # DOM rules at 4 widths
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    phone_bad=[];alt_bad=[];ovf=[];small=[];imgs_seen=set();mascot=set()
    for w in (344,390,412,1280):
        ctx=b.new_context(viewport={'width':w,'height':844},reduced_motion='reduce',is_mobile=w<800,has_touch=w<800)
        ctx.route('**/*',lambda r:r.abort() if any(x in r.request.url for x in BLOCK) else r.continue_())
        for pg in PAGES:
            page=ctx.new_page(); page.goto(BASE+pg,wait_until='networkidle')
            d=page.evaluate(r"""()=>{const vis=e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'};
              const ph=/(?:\(?563\)?[\s.\-‑]?261[\s.\-‑]?0200)/;const out={phone:[],alt:[],small:[],imgs:[]};
              const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
              while(n=tw.nextNode()){if(!ph.test(n.textContent))continue;const el=n.parentElement;if(!el||el.closest('script,style,noscript,[aria-hidden="true"]')||!vis(el))continue;
                const a=el.closest('a[href]');if(!a||!/^(tel|sms):\+?1?5632610200$/.test(a.getAttribute('href').replace(/[^a-z0-9:+]/gi,'')))out.phone.push((el.closest('p,li,div,span,a')||el).textContent.trim().slice(0,90))}
              for(const i of document.images){out.imgs.push(i.currentSrc||i.src);if(!i.hasAttribute('alt'))out.alt.push(i.src.slice(-60));}
              for(const a of document.querySelectorAll('a[href^="tel:"],a[href^="sms:"]')){if(!vis(a))continue;const r=a.getBoundingClientRect();if(r.height<24||r.width<24)out.small.push(a.textContent.trim().slice(0,30)+' '+Math.round(r.width)+'x'+Math.round(r.height))}
              out.ovf=document.documentElement.scrollWidth>document.documentElement.clientWidth;return out}""")
            phone_bad+=[(pg,w,x) for x in d['phone']]; alt_bad+=[(pg,w,x) for x in d['alt']]; small+=[(pg,w,x) for x in d['small']]
            if d['ovf']: ovf.append((pg,w))
            for s in d['imgs']: imgs_seen.add(s.split('?')[0].replace(BASE,''))
            page.close()
        ctx.close()
    b.close()
    def dedupe(l): 
        seen={};[seen.setdefault((x[0],x[2]),[]).append(x[1]) for x in l]; return [{'page':k[0],'what':k[1],'widths':v} for k,v in seen.items()]
    add('U04','Every visible phone number is a tappable tel:/sms: link (344/390/412/1280)','PROVEN' if not phone_bad else 'COUNTEREXAMPLE',dedupe(phone_bad)[:15])
    add('U04b','Tap targets for call/text links are at least 24x24 CSS px (WCAG 2.5.8)','PROVEN' if not small else 'COUNTEREXAMPLE',dedupe(small)[:15])
    add('U05','Every <img> has an alt attribute','PROVEN' if not alt_bad else 'COUNTEREXAMPLE',dedupe(alt_bad)[:15])
    add('U11','No sideways scroll at 344/390/412/1280','PROVEN' if not ovf else 'COUNTEREXAMPLE',ovf)
    add('U07','Mascot on-model (image set used; judged by eye on the contact sheet)','NEEDS EYES',sorted(imgs_seen))
json.dump({'base':BASE,'rules':R},open(OUT,'w'),indent=1)
for k,v in R.items(): print(k,v['status'],'|',v['rule'])
