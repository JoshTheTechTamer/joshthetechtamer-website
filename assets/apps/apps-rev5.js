/* Rev 5 (Josh t1644u, t1645u, t1646u): app hero tile entrance, the gold orb slider, and the big pinned story.
   GSAP core only. Pinning is CSS position:sticky; the scroll position scrubs a paused timeline, smoothed by a short tween.
   With reduced motion or no JS nothing here runs: the story is a large stacked sequence and the slider panes stay stacked.
   On short or very narrow screens the story stays stacked too (no pin). */
(function(){
  'use strict';
  var g=window.gsap; if(!g) return;
  var root=document.documentElement;
  var mm=g.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',function(){
    root.classList.add('mo'); window.__ahReady=1;
    var cleanups=[];
    var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
    function once(el,th,fn){
      if(!el||!('IntersectionObserver' in window)){fn();return}
      var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();fn()}},{threshold:th});
      io.observe(el); cleanups.push(function(){io.disconnect()});
    }

    /* 1. Hero tile: drops in with a small tilt, overshoots a touch and settles. Only transform is cleared after. */
    var tile=$('.apph-tile__in');
    if(tile){
      g.set(tile,{opacity:0});
      once(tile,0.2,function(){
        g.fromTo(tile,{opacity:0,y:30,rotation:-5,scale:0.92},{opacity:1,y:0,rotation:0,scale:1,duration:0.85,ease:'back.out(1.6)',delay:0.15,clearProps:'transform'});
      });
    }

    /* 2. Before / after: one intro sweep, then the gold orb is the visitor's (drag, or arrow keys). */
    var ba=$('[data-ba-orb]');
    if(ba){
      var stage=$('.ah-ba__stage',ba), orb=$('.ah-orb',ba), line=$('.ah-orbline',ba), st={p:0}, sweep=null, drag=false;
      var setP=function(p){
        p=Math.max(0,Math.min(100,p)); st.p=p; stage.style.setProperty('--p',p+'%');
        var W=stage.clientWidth, x=p/100*W; line.style.transform='translate3d('+x.toFixed(1)+'px,0,0)'; orb.style.transform='translate3d('+Math.max(30,Math.min(W-30,x)).toFixed(1)+'px,0,0)';
        orb.setAttribute('aria-valuenow',Math.round(p));
        orb.setAttribute('aria-valuetext',p<3?'Before':(p>97?'After':Math.round(p)+' percent after'));
      };
      var stop=function(){ if(sweep){sweep.kill();sweep=null} };
      var fromX=function(x){var r=stage.getBoundingClientRect();return (x-r.left)/r.width*100};
      setP(0);
      var down=function(e){ if(e.button>0)return; stop(); drag=true; try{orb.setPointerCapture(e.pointerId)}catch(_){} ba.classList.add('is-drag'); e.preventDefault(); };
      var move=function(e){ if(!drag)return; setP(fromX(e.clientX)); };
      var up=function(){ if(!drag)return; drag=false; ba.classList.remove('is-drag'); };
      var key=function(e){
        var k=e.key, p=st.p, n=null;
        if(k==='ArrowLeft'||k==='ArrowDown')n=p-5; else if(k==='ArrowRight'||k==='ArrowUp')n=p+5;
        else if(k==='PageDown')n=p-20; else if(k==='PageUp')n=p+20; else if(k==='Home')n=0; else if(k==='End')n=100;
        if(n===null)return; e.preventDefault(); stop(); setP(n);
      };
      orb.addEventListener('pointerdown',down); orb.addEventListener('pointermove',move);
      orb.addEventListener('pointerup',up); orb.addEventListener('pointercancel',up); orb.addEventListener('lostpointercapture',up);
      orb.addEventListener('keydown',key);
      once(stage,0.5,function(){
        sweep=g.timeline({delay:0.5})
          .to(st,{p:100,duration:1.7,ease:'power2.inOut',onUpdate:function(){setP(st.p)}})
          .to(st,{p:50,duration:0.8,ease:'power3.inOut',onUpdate:function(){setP(st.p)}},'+=0.3')
          .add(function(){ g.fromTo($('.ah-orb__knob',orb),{scale:1},{scale:1.14,duration:0.16,ease:'power2.out',yoyo:true,repeat:1,clearProps:'transform'}); });
      });
      var onRz=function(){setP(st.p)}; window.addEventListener('resize',onRz);
      cleanups.push(stop); cleanups.push(function(){window.removeEventListener('resize',onRz)});
    }

    /* 3. The big story. Each stop = 1 second of timeline: the scene slides in, the hero hops (squash, stretch, land,
       elastic settle), then that stop's action plays. Scroll position drives the time. */
    var pop=function(t,el,at,from){ if(!el)return; t.fromTo(el,Object.assign({scale:0,opacity:0,transformOrigin:'50% 50%'},from||{}),{scale:1,opacity:1,rotation:0,duration:0.24,ease:'back.out(2.2)'},at); }; /* start state renders at build so nothing shows early, then pops */
    var draw=function(t,els,at,dur,stg){ t.fromTo(els,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:dur||0.22,stagger:stg||0,ease:'power1.inOut'},at); };
    var grow=function(t,els,at,dur,stg){ t.fromTo(els,{scaleX:0,transformOrigin:'0% 50%'},{scaleX:1,duration:dur||0.1,stagger:stg||0.06,ease:'none'},at); };
    var ACT={
      sign:[
        function(t,sc,H,i){
          t.fromTo($$('.st-ico',sc),{scale:0,transformOrigin:'50% 50%'},{scale:1,duration:0.26,stagger:0.07,ease:'back.out(2)'},i+0.04);
          t.to(H.eyes,{x:3,duration:0.18},i+0.08).to(H.eyes,{x:0,duration:0.2},i+0.82);
          var c=$$('.st-copy',sc), ys=[[104,66],[110,110],[116,150]];
          c.forEach(function(el,k){
            t.fromTo(el,{x:196,y:ys[k][0],opacity:0,scale:0.6},{x:228,y:ys[k][1],opacity:1,scale:1,duration:0.2,ease:'sine.out'},i+0.36+k*0.07)
             .to(el,{x:281,y:110,duration:0.2,ease:'sine.in'},i+0.56+k*0.07);
          });
        },
        function(t,sc,H,i){
          var tap=$('.st-tap',sc);
          t.fromTo(tap,{scale:0.3,opacity:0,transformOrigin:'50% 50%'},{scale:1,opacity:1,duration:0.26,ease:'back.out(2.4)'},i+0.2);
          t.set(H.fill,{opacity:1},i+0.3); grow(t,H.fl,i+0.3,0.1,0.08);
          t.fromTo($('.st-pencil',sc),{x:-8,y:-5},{x:8,y:4,duration:0.08,repeat:5,yoyo:true,ease:'sine.inOut',immediateRender:false},i+0.3);
          t.set(H.sig,{opacity:1},i+0.62); draw(t,H.sig,i+0.62,0.24);
        },
        function(t,sc,H,i){
          t.fromTo($('.st-card',sc),{y:14,opacity:0},{y:0,opacity:1,duration:0.22},i+0.14);
          t.fromTo($('.st-cam',sc),{scale:1},{scale:0.9,duration:0.05,yoyo:true,repeat:1,transformOrigin:'50% 50%',immediateRender:false},i+0.42);
          t.fromTo($('.st-flash',sc),{opacity:0},{opacity:0.95,duration:0.05,immediateRender:false},i+0.45).to($('.st-flash',sc),{opacity:0,duration:0.2},i+0.5);
          pop(t,H.id,i+0.58,{rotation:-30});
        },
        function(t,sc,H,i){
          draw(t,$$('.st-tick',sc),i+0.18,0.1,0.1);
          draw(t,$('.st-check',sc),i+0.5,0.2);
          t.fromTo($('.st-ring',sc),{scale:0.6,opacity:1,transformOrigin:'50% 50%'},{scale:1.25,opacity:0,duration:0.3,immediateRender:false},i+0.6);
          pop(t,H.idok,i+0.72);
        },
        function(t,sc,H,i){
          var c=$$('.st-copy',sc), to=[[52,38],[52,138],[263,92]];
          c.forEach(function(el,k){ t.fromTo(el,{x:160,y:110,scale:0.4,opacity:0},{x:to[k][0],y:to[k][1],scale:1,opacity:1,duration:0.28,ease:'power2.inOut'},i+0.3+k*0.08); });
          t.fromTo($$('.st-fold',sc),{y:0},{y:-7,duration:0.07,yoyo:true,repeat:1,stagger:0.04,immediateRender:false},i+0.66);
          pop(t,H.seal,i+0.74);
        }
      ],
      vel:[
        function(t,sc,H,i){
          t.set(H.ring,{opacity:1},i+0.08);
          t.fromTo(H.ring,{scale:0.85,transformOrigin:'50% 50%'},{scale:1.12,duration:0.12,repeat:5,yoyo:true,ease:'sine.inOut',immediateRender:false},i+0.08);
          t.to(H.hb,{rotation:-7,duration:0.05,repeat:9,yoyo:true,ease:'sine.inOut'},i+0.1).to(H.hb,{rotation:0,duration:0.06},i+0.62);
          t.fromTo($('.st-callline',sc),{opacity:0.2},{opacity:1,duration:0.12,repeat:3,yoyo:true,immediateRender:false},i+0.1);
        },
        function(t,sc,H,i){
          t.to(H.ring,{opacity:0,duration:0.08},i-0.04);
          t.fromTo(H.glow,{opacity:0},{opacity:1,duration:0.18,immediateRender:false},i+0.2);
          pop(t,$('.st-vel',sc),i+0.18);
          t.set(H.talk,{opacity:1},i+0.32);
          t.fromTo(H.talk,{scaleY:0.35,transformOrigin:'50% 50%'},{scaleY:1,duration:0.07,repeat:7,yoyo:true,ease:'sine.inOut',immediateRender:false},i+0.32);
          t.fromTo($$('.st-wave',sc),{opacity:0},{opacity:1,duration:0.1,stagger:0.06},i+0.36);
          pop(t,$('.st-bub',sc),i+0.6);
        },
        function(t,sc,H,i){
          t.set(H.note,{opacity:1},i+0.28); grow(t,H.nl,i+0.28,0.08,0.06);
          grow(t,$$('.st-nline',sc),i+0.3,0.07,0.05);
          pop(t,$('.st-slot',sc),i+0.7);
        },
        function(t,sc,H,i){
          t.to([H.glow,H.talk,H.note],{opacity:0,duration:0.12},i+0.04);
          pop(t,$('.st-ask',sc),i+0.18);
          pop(t,$('.st-yes',sc),i+0.42);
          pop(t,H.sms,i+0.56);
          t.fromTo($('.st-text',sc),{x:160,y:60,scale:0.5,opacity:0},{x:267,y:122,scale:1,opacity:1,duration:0.26,ease:'power2.inOut'},i+0.62);
          t.fromTo($('.st-cphone',sc),{y:0},{y:-6,duration:0.06,yoyo:true,repeat:1,immediateRender:false},i+0.86);
        },
        function(t,sc,H,i){
          t.to(H.sms,{opacity:0,duration:0.1},i+0.02);
          t.fromTo($$('.st-row',sc),{x:-16,opacity:0},{x:0,opacity:1,duration:0.14,stagger:0.07},i+0.18);
          draw(t,$('.st-back',sc),i+0.5,0.24);
          pop(t,$('.st-backhead',sc),i+0.72);
          pop(t,H.done,i+0.76);
        }
      ]
    };
    $$('[data-story]').forEach(function(run){
      var kind=run.getAttribute('data-story'), scenes=$$('.st-scene',run), rail=$$('.st-rail li',run), N=scenes.length;
      var heroSvg=$('.st-hero',run), btn=$('.st-replay',run.parentNode);
      var H={hb:$('.st-hb',heroSvg), eyes:$('.d-eyes',heroSvg), fill:$('.d-fill',heroSvg), fl:$$('.d-fl',heroSvg), sig:$('.d-sig',heroSvg), id:$('.d-id',heroSvg), idok:$('.d-idok',heroSvg), seal:$('.d-seal',heroSvg),
             ring:$('.p-ringfx',heroSvg), glow:$('.p-glow',heroSvg), talk:$('.p-talk',heroSvg), note:$('.p-note',heroSvg), nl:$$('.p-nl',heroSvg), sms:$('.p-sms',heroSvg), done:$('.p-done',heroSvg)};
      var tl=null, smooth=null, auto=null, pinned=false, raf=0, revealed=false;
      var canPin=function(){var w=window.innerWidth,h=window.innerHeight;return (w>=360&&h>=700)||(w>=900&&h>=620)};
      var sync=function(){
        var t=tl?tl.time():0, idx=Math.min(N-1,Math.max(0,Math.floor(t-0.12)));
        rail.forEach(function(li,k){li.classList.toggle('is-on',k<=idx);li.classList.toggle('is-now',k===idx)});
        run.style.setProperty('--rp',Math.min(1,Math.max(0,(t-0.2)/(N-1))).toFixed(3));
      };
      var hop=function(t,at){
        var b=H.hb;
        t.to(b,{scaleY:0.86,scaleX:1.1,duration:0.07,ease:'power2.in'},at)
         .to(b,{y:-26,scaleY:1.08,scaleX:0.93,duration:0.14,ease:'power2.out'},at+0.07)
         .to(b,{y:0,scaleY:0.9,scaleX:1.08,duration:0.12,ease:'power2.in'},at+0.21)
         .to(b,{scaleY:1,scaleX:1,duration:0.3,ease:'elastic.out(1,0.5)'},at+0.33);
      };
      var build=function(){
        run.classList.add('st-pin'); pinned=true;
        g.set(H.hb,{transformOrigin:'50% 100%'});
        g.set(scenes,{autoAlpha:0}); g.set(scenes[0],{autoAlpha:1});
        tl=g.timeline({paused:true,defaults:{ease:'power2.out'}});
        for(var i=0;i<N;i++){
          if(i>0){
            tl.to(scenes[i-1],{autoAlpha:0,x:-36,duration:0.2,ease:'power2.in'},i-0.04)
              .fromTo(scenes[i],{autoAlpha:0,x:40},{autoAlpha:1,x:0,duration:0.26,immediateRender:false},i+0.06);
            hop(tl,i-0.04);
          }
          (ACT[kind][i])(tl,scenes[i],H,i);
        }
        tl.to({},{duration:0.6}); /* hold: the last stop is complete for the final stretch of scroll before the frame unpins */
        tl.eventCallback('onUpdate',sync);
        tl.time(target()); sync();
      };
      var destroy=function(){
        stopAuto(); if(smooth)smooth.kill(); if(tl){tl.revert();tl.kill();tl=null}
        g.set(scenes,{clearProps:'opacity,visibility,transform'}); g.set(H.hb,{clearProps:'transform'});
        run.classList.remove('st-pin'); pinned=false;
        rail.forEach(function(li){li.classList.remove('is-on','is-now')});
      };
      var target=function(){
        var r=run.getBoundingClientRect(), span=r.height-window.innerHeight, p=span>0?Math.min(1,Math.max(0,-r.top/span)):0;
        return p*(tl?tl.duration():0);
      };
      var onScroll=function(){
        if(!pinned||raf)return;
        raf=requestAnimationFrame(function(){ raf=0; if(!tl)return; if(smooth)smooth.kill(); smooth=g.to(tl,{time:target(),duration:0.45,ease:'power3.out'}); });
      };
      var stopAuto=function(){ if(auto){auto.kill();auto=null;root.style.scrollBehavior=''} };
      var cancelEv=['wheel','touchstart','keydown','pointerdown'];
      var cancel=function(e){ if(e&&e.target===btn)return; stopAuto(); };
      cancelEv.forEach(function(ev){window.addEventListener(ev,cancel,{passive:true})});
      if(btn) btn.addEventListener('click',function(){
        if(!pinned)return;
        stopAuto();
        var r=run.getBoundingClientRect(), start=window.scrollY+r.top, end=start+r.height-window.innerHeight, pr={y:start};
        root.style.scrollBehavior='auto';
        window.scrollTo(0,start); if(smooth)smooth.kill(); tl.time(0); sync();
        auto=g.to(pr,{y:end,duration:N*2.3,ease:'none',delay:0.35,onUpdate:function(){window.scrollTo(0,pr.y)},onComplete:stopAuto});
      });
      var stackedReveal=function(){
        if(revealed)return; revealed=true;
        scenes.forEach(function(sc){ g.set(sc,{opacity:0,y:24}); once(sc,0.15,function(){ if(!pinned) g.to(sc,{opacity:1,y:0,duration:0.6,ease:'power2.out',clearProps:'transform,opacity'}); else g.set(sc,{clearProps:'transform'}); }); });
      };
      var mode=function(){ var want=canPin(); if(want&&!pinned){ g.set(scenes,{clearProps:'opacity,transform'}); build(); } else if(!want&&pinned){ destroy(); g.set(scenes,{clearProps:'opacity,transform'}); } else if(!want&&!pinned){ stackedReveal(); } };
      var rzT=0, onRz=function(){ clearTimeout(rzT); rzT=setTimeout(function(){ mode(); onScroll(); },180); };
      mode();
      window.addEventListener('scroll',onScroll,{passive:true}); window.addEventListener('resize',onRz);
      cleanups.push(function(){ window.removeEventListener('scroll',onScroll); window.removeEventListener('resize',onRz); cancelEv.forEach(function(ev){window.removeEventListener(ev,cancel)}); if(pinned)destroy(); });
    });
    return function(){ cleanups.forEach(function(f){f()}); };
  });
})();
