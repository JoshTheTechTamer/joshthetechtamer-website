/* TT Signing hero lockup: plays the live write-on once (x and rule draw .3s, Signer writes letter by letter, 1.75s total, same as the live app).
   Runs only when the page allows motion (html.mo). Without it, or with reduced motion, the CSS already shows the finished frame. */
(function(){
  var root=document.documentElement;
  var els=[].slice.call(document.querySelectorAll('[data-ttsl]'));
  if(!els.length||!root.classList.contains('mo'))return;
  var started=false;
  function play(){
    if(started)return;started=true;
    /* let the tile land first (about .45 s), then write */
    setTimeout(function(){
      els.forEach(function(el){el.classList.add('is-play');setTimeout(function(){el.classList.add('is-done')},1750)});
    },450);
  }
  function arm(){
    var fonts=document.fonts;
    var failsafe=setTimeout(play,2500);
    if(fonts&&fonts.load){
      Promise.all([fonts.load('400 2em "Alfa Slab One"'),fonts.load('600 1em "Dancing Script"')]).then(function(){clearTimeout(failsafe);play()},function(){clearTimeout(failsafe);play()});
    }else{clearTimeout(failsafe);play()}
  }
  /* rev 4: write when the tile is on screen (on phones the tile sits below the buttons) */
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){for(var i=0;i<es.length;i++){if(es[i].isIntersecting){io.disconnect();arm();return}}},{threshold:.35});
    els.forEach(function(el){io.observe(el)});
  }else{arm()}
})();
