"""Lab INP probe: Event Timing durations for real taps, 4x CPU throttle, 390px phone. Read-only (no submits)."""
import sys,json
from playwright.sync_api import sync_playwright
BASE=sys.argv[1].rstrip('/'); OUT=sys.argv[2]
BLOCK=('connect.facebook.net','facebook.com/tr','googletagmanager','google-analytics','googleadservices','doubleclick','cloudflareinsights','challenges.cloudflare.com')
STEPS=[('/','.menu','menu open'),('/','.menu','menu close'),('/','[data-review="next"]','review next'),('/website-package','details summary','FAQ open'),('/rates','details summary','FAQ open')]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for rep in range(3):
        ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); ctx.route('**/*',lambda r:r.abort() if any(x in r.request.url for x in BLOCK) else r.continue_())
        cur=None;pg=None
        for path,sel,label in STEPS:
            if path!=cur:
                if pg: pg.close()
                pg=ctx.new_page(); cdp=ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
                pg.add_init_script("window.__ev=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__ev.push({n:e.name,d:e.duration})}).observe({type:'event',durationThreshold:16,buffered:true})")
                pg.goto(BASE+path,wait_until='networkidle'); pg.wait_for_timeout(1500); cur=path
            pg.evaluate('window.__ev=[]'); el=pg.locator(sel).first; el.scroll_into_view_if_needed(); el.tap(); pg.wait_for_timeout(700)
            ev=pg.evaluate('window.__ev'); worst=max([e['d'] for e in ev if e['n'] in ('pointerup','pointerdown','click','touchstart','touchend','keydown')] or [0])
            res.append({'rep':rep,'page':path,'action':label,'worst_event_ms':worst})
        pg.close(); ctx.close()
    b.close()
agg={}
for r in res: agg.setdefault(r['page']+' '+r['action'],[]).append(r['worst_event_ms'])
summary={k:{'runs':v,'max':max(v)} for k,v in agg.items()}
json.dump({'base':BASE,'note':'Event Timing entries >=16ms only; 0 means every event finished under 16 ms','summary':summary,'raw':res},open(OUT,'w'),indent=1)
for k,v in summary.items(): print(k,v)
