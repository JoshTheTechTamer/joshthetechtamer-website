/* TT Signing rev 4: hero tile entrance, the gold orb slider and the document journey. GSAP core only.
   With reduced motion (or no JS) none of this runs: the slider panes stay stacked and the journey is a static storyboard. */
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

    /* 1. Hero tile: drops in with a small tilt and settles (back.out), then the lockup writes itself (lockup JS). */
    var tile=$('.tsg-hero-tile');
    if(tile){ once(tile,0.3,function(){
      g.fromTo(tile,{opacity:0,y:28,rotation:-4,scale:0.94},{opacity:1,y:0,rotation:0,scale:1,duration:0.8,ease:'back.out(1.5)',delay:0.12,clearProps:'transform'});
    }); }

    /* 2. Before / after: one intro sweep, then the gold orb is the visitor's (press and hold, drag, or arrow keys). */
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

    /* 3. The document journey. One paper character hops stop to stop on arcs (anticipation, stretch, land, settle). */
    var jr=$('[data-journey]');
    if(jr){
      var doc=$('.jr-doc',jr), body=$('.jr-doc .d-body',jr), stops=$$('.jr-stop',jr), arts=$$('.jr-art',jr), caps=$$('.jr-cap',jr);
      var D={fill:$$('.jr-doc .d-fl',jr), fillG:$('.jr-doc .d-fill',jr), sig:$('.jr-doc .d-sig',jr), id:$('.jr-doc .d-id',jr), idok:$('.jr-doc .d-idok',jr), seal:$('.jr-doc .d-seal',jr), eyes:$('.jr-doc .d-eyes',jr), svg:$('.jr-doc__in',jr)};
      var A1=arts[0],A2=arts[1],A3=arts[2],A4=arts[3],A5=arts[4];
      var tl=null, played=false;
      jr.classList.add('jr-live');
      var pad=function(a){
        var s=jr.getBoundingClientRect(), r=a.getBoundingClientRect(), k=r.width/200, p=a.getAttribute('data-pad').split(',');
        var w=doc.offsetWidth, h=w*88/74;
        return {x:r.left-s.left+(+p[0])*k-w/2, y:r.top-s.top+(+p[1])*k-h*0.47};
      };
      var vertical=function(){return window.matchMedia('(max-width: 760px)').matches};
      var hop=function(t,from,to,at){
        var a=pad(from), b=pad(to), v=vertical(), prox={u:0};
        var cx=(a.x+b.x)/2+(v?70:0), cy=Math.min(a.y,b.y)-(v?10:78);
        t.to(D.eyes,{x:v?0:2.5,y:v?2.5:0,duration:0.18,ease:'power2.out'},at)
         .to(D.svg,{scaleY:0.82,scaleX:1.14,duration:0.16,ease:'power2.in'},at+0.06)
         .to(prox,{u:1,duration:0.68,ease:'power1.inOut',onUpdate:function(){
            var u=prox.u, m=1-u; g.set(doc,{x:m*m*a.x+2*m*u*cx+u*u*b.x, y:m*m*a.y+2*m*u*cy+u*u*b.y});
          }},at+0.22)
         .to(D.svg,{scaleY:1.12,scaleX:0.9,rotation:v?6:-8,duration:0.26,ease:'power2.out'},at+0.22)
         .to(D.svg,{scaleY:1,scaleX:1,rotation:v?-3:5,duration:0.3,ease:'sine.inOut'},at+0.5)
         .to(D.svg,{scaleY:0.86,scaleX:1.12,rotation:0,duration:0.1,ease:'power2.out'},at+0.9)
         .to(D.svg,{scaleY:1,scaleX:1,duration:0.5,ease:'elastic.out(1,0.45)'},at+1.0)
         .to(D.eyes,{x:0,y:0,duration:0.3,ease:'power2.out'},at+0.95);
        return at+1.12;
      };
      var cap=function(t,i,at){ t.add(function(){caps[i].classList.add('is-on')},at); };
      var reset=function(){
        caps.forEach(function(c){c.classList.remove('is-on')});
        g.set(D.svg,{transformOrigin:'50% 100%',scale:1,rotation:0});
        g.set(D.eyes,{x:0,y:0});
        g.set(D.fillG,{opacity:1}); g.set(D.fill,{scaleX:0,transformOrigin:'0% 50%'});
        g.set(D.sig,{opacity:1,strokeDasharray:1,strokeDashoffset:1});
        g.set([D.id,D.idok,D.seal],{opacity:0,scale:0.3,transformOrigin:'50% 50%'});
        g.set($$('.jr-ico',A1),{scale:0,transformOrigin:'50% 50%'});
        g.set($$('.jr-dot',A1),{opacity:0});
        g.set($('.jr-merge',A1),{scale:0.6,transformOrigin:'50% 50%'});
        g.set($('.jr-pencil-in',A2),{rotation:0,x:0,y:0,transformOrigin:'50% 100%'});
        g.set($('.jr-flash',A3),{opacity:0,scale:0.6,transformOrigin:'50% 50%'});
        g.set($('.jr-shield',A4),{scale:0.7,opacity:0.35,transformOrigin:'50% 60%'});
        g.set($('.jr-check',A4),{strokeDasharray:1,strokeDashoffset:1});
        g.set($('.jr-ring',A4),{opacity:0,scale:0.8,transformOrigin:'50% 50%'});
        g.set($$('.jr-copy',A5),{opacity:0});
        g.set($$('.jr-trail',A5),{opacity:0});
        g.set($$('.jr-t',A5),{scale:1,transformOrigin:'50% 100%'});
        g.set(doc,pad(A1));
      };
      var lanePaths=$$('.jr-lane',A1), dots=$$('.jr-dot',A1);
      var build=function(){
        if(tl)tl.kill(); reset();
        var t=g.timeline({paused:true,defaults:{ease:'power3.out'}}), at=0.2;
        /* stop 1: the three ways in pop up, three gold dots ride the lanes and merge */
        cap(t,0,at);
        t.to($$('.jr-ico',A1),{scale:1,duration:0.45,ease:'back.out(2)',stagger:0.12},at);
        var prox={u:0};
        t.set(dots,{opacity:1},at+0.45)
         .to(prox,{u:1,duration:0.9,ease:'power1.inOut',onUpdate:function(){
            for(var i=0;i<dots.length;i++){var L=lanePaths[i].getTotalLength(),pt=lanePaths[i].getPointAtLength(L*prox.u);dots[i].setAttribute('transform','translate('+pt.x.toFixed(1)+' '+pt.y.toFixed(1)+') rotate('+((1-prox.u)*(i-1)*14).toFixed(1)+')');}
          }},at+0.45)
         .to(dots,{opacity:0,duration:0.18},at+1.28)
         .to($('.jr-merge',A1),{scale:1.35,duration:0.14,ease:'power2.out',yoyo:true,repeat:1},at+1.3);
        at=hop(t,A1,A2,at+1.35);
        /* stop 2: lines fill in, the pencil wiggles, the signature writes */
        cap(t,1,at-0.2);
        t.to($('.jr-pencil-in',A2),{rotation:-10,x:-3,duration:0.16,ease:'sine.inOut',yoyo:true,repeat:5},at)
         .to(D.fill,{scaleX:1,duration:0.28,ease:'power2.out',stagger:0.2},at)
         .to(D.sig,{strokeDashoffset:0,duration:0.55,ease:'power1.inOut'},at+0.7)
         .to(D.eyes,{scaleY:0.1,transformOrigin:'50% 50%',duration:0.06,yoyo:true,repeat:1},at+1.3);
        at=hop(t,A2,A3,at+1.45);
        /* stop 3: camera flash, the ID sticker lands on the page */
        cap(t,2,at-0.2);
        t.to($('.jr-flash',A3),{opacity:0.95,scale:1,duration:0.12,ease:'power2.out'},at+0.05)
         .to($('.jr-flash',A3),{opacity:0,scale:1.15,duration:0.45,ease:'power2.out'},at+0.17)
         .to(D.id,{opacity:1,scale:1,duration:0.45,ease:'back.out(2.2)'},at+0.3);
        at=hop(t,A3,A4,at+0.95);
        /* stop 4: the shield stamps up, the check draws, a ring ripples out, a little happy hop */
        cap(t,3,at-0.2);
        t.to($('.jr-shield',A4),{scale:1,opacity:1,duration:0.5,ease:'back.out(1.8)'},at)
         .to($('.jr-check',A4),{strokeDashoffset:0,duration:0.35,ease:'power2.out'},at+0.3)
         .to($('.jr-ring',A4),{opacity:0.9,scale:1,duration:0.01},at+0.55)
         .to($('.jr-ring',A4),{opacity:0,scale:1.25,duration:0.6,ease:'power2.out'},at+0.56)
         .to(D.idok,{opacity:1,scale:1,duration:0.4,ease:'back.out(2.4)'},at+0.6)
         .to(D.svg,{scaleY:0.88,scaleX:1.1,duration:0.1,ease:'power2.in'},at+0.75)
         .to(D.svg,{y:-8,scaleY:1.06,scaleX:0.95,duration:0.18,ease:'power2.out'},at+0.85)
         .to(D.svg,{y:0,scaleY:1,scaleX:1,duration:0.4,ease:'bounce.out'},at+1.03);
        at=hop(t,A4,A5,at+1.4);
        /* stop 5: three copies fly out on arcs, each target bumps, the file drops into its folder, the gold seal lands */
        cap(t,4,at-0.2);
        var copies=$$('.jr-copy',A5), trails=$$('.jr-trail',A5), targets=[$('.jr-t1',A5),$('.jr-t2',A5),$('.jr-f1',A5)];
        var ends=[[161,19],[161,66],[135,114]], start=[40,78];
        t.to(D.svg,{scaleY:0.9,scaleX:1.08,duration:0.12,ease:'power2.in'},at)
         .to(D.svg,{scaleY:1,scaleX:1,duration:0.35,ease:'back.out(2)'},at+0.12)
         .to(trails,{opacity:1,duration:0.3,stagger:0.12},at+0.05);
        copies.forEach(function(c,i){
          var e=ends[i], q={u:0}, cx=(start[0]+e[0])/2, cy=Math.min(start[1],e[1])-26;
          t.set(c,{opacity:1,attr:{transform:'translate('+start[0]+' '+start[1]+')'}},at+0.15+i*0.16)
           .to(q,{u:1,duration:0.62,ease:'power2.inOut',onUpdate:function(){var u=q.u,m=1-u;c.setAttribute('transform','translate('+(m*m*start[0]+2*m*u*cx+u*u*e[0]).toFixed(1)+' '+(m*m*start[1]+2*m*u*cy+u*u*e[1]).toFixed(1)+')')}},at+0.15+i*0.16)
           .to(targets[i],{scaleY:0.88,scaleX:1.1,duration:0.09,ease:'power2.out'},at+0.77+i*0.16)
           .to(targets[i],{scaleY:1,scaleX:1,duration:0.45,ease:'elastic.out(1,0.4)'},at+0.86+i*0.16);
        });
        t.to(D.seal,{opacity:1,scale:1,duration:0.5,ease:'back.out(2.6)'},at+1.25)
         .to(D.eyes,{scaleY:0.1,transformOrigin:'50% 50%',duration:0.06,yoyo:true,repeat:1},at+1.9);
        tl=t; return t;
      };
      once(jr,0.45,function(){ played=true; build().play(); });
      var replay=$('.jr-replay',jr.parentNode);
      var onReplay=function(){ build().play(0); };
      if(replay){ replay.addEventListener('click',onReplay); cleanups.push(function(){replay.removeEventListener('click',onReplay)}); }
      var rT=null, onResize=function(){ clearTimeout(rT); rT=setTimeout(function(){ if(!played){reset();return} var p=tl?tl.progress():1; build().progress(p); if(p<1)tl.play(); },150); };
      window.addEventListener('resize',onResize);
      cleanups.push(function(){ window.removeEventListener('resize',onResize); if(tl)tl.kill(); jr.classList.remove('jr-live'); });
      reset();
    }
    return function(){ cleanups.forEach(function(f){f()}); };
  });
})();
