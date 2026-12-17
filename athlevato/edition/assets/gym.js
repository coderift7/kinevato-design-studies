(() => {
  const box = document.querySelector('#spot');
  const get = s => box.querySelector(s);
  const items = s => Array.from(box.querySelectorAll(s));
  const buttons = items('.chapters button'), pictures = items('.exposures img'), slides = items('.scene');
  const play = get('.play'), sound = get('.music'), music = get('audio');
  const en = document.documentElement.lang === 'en';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const elapsed=get('.elapsed');
  const bars=items('.chapter-name i');
  const flight=get('.flight'), plane=get('.plane');
  const flightLength=flight.getTotalLength();
  const mask=document.createElementNS(flight.namespaceURI,'mask');
  mask.id='travelPath';
  mask.setAttribute('maskUnits','userSpaceOnUse');
  mask.setAttribute('x',-5);mask.setAttribute('y',-5);
  mask.setAttribute('width',320);mask.setAttribute('height',140);
  const trace=flight.cloneNode(false);
  trace.removeAttribute('class');
  trace.setAttribute('stroke-width',5);
  trace.setAttribute('stroke','white');
  trace.setAttribute('stroke-dasharray',flightLength);
  mask.append(trace);
  flight.parentElement.prepend(mask);
  flight.setAttribute('mask','url(#travelPath)');
  let travel;
  function travelToLisbon() {
    cancelAnimationFrame(travel);
    const still=reduce.matches || document.documentElement.classList.contains('still');
    const start=performance.now()+360;
    function traceFlight(now) {
      if (box.dataset.slide!=='2') return;
      const t=still?1:Math.max(0, Math.min(1,(now-start)/2100));
      const d=(1-(1-t)**1.65)*flightLength;
      trace.setAttribute("stroke-dashoffset",flightLength-d);
      const pos=flight.getPointAtLength(d);
      const dir=flight.getPointAtLength(Math.min(d+1,flightLength));
      const theta=t===1 ? 48 : 90+Math.atan2(dir.y-pos.y,dir.x-pos.x)*180/Math.PI;
      plane.setAttribute('transform','translate('+pos.x+' '+pos.y+') rotate('+theta+')');
      plane.style.opacity=Math.min(1,t*12);
      if(t<1) travel=requestAnimationFrame(traceFlight);
    }
    traceFlight(performance.now());
  }
  let active = 0, time = 0, start, frame, playing = false, touch, audible = false;
  function paint() {
    const next = Math.min(2,Math.floor(time/6));
    if (active !== next) {
      active = next;
      box.dataset.slide = next;
      if (next===2) travelToLisbon();
      box.classList.add('playing-scene');
      buttons.forEach((b,i) => {
        slides[i].hidden = i !== active;
        pictures[i].setAttribute('aria-hidden',i !== active);
        b.setAttribute('aria-pressed',i === active);
      });
    }
    elapsed.setAttribute('stroke-dashoffset',100-time*100/18);
    bars.forEach((bar,i) => {
      const fill=String(Math.min(1,Math.max(0,time/6-i)));
      if(bar.style.getPropertyValue('--fill')!==fill) bar.style.setProperty('--fill',fill);
    });
  }
  function update() {
    box.classList.toggle('running',playing);
    play.classList.toggle('ended', time>=18);
    sound.title=audible?(en?'Mute music':'Musik ausschalten'):(en?'Turn music on':'Musik einschalten');
    play.setAttribute('aria-label', playing ? (en?'Pause story':'Geschichte pausieren') :
      time>=18 ? (en?'Replay story':'Erneut ansehen') : (en?'Play story':'Geschichte abspielen'));
    sound.setAttribute('aria-pressed',audible);
  }
  function pause() {
    cancelAnimationFrame(frame);
    playing = false;
    music.pause();
    update();
  }
  function tick(now) {
    if (!playing) return;
    time = Math.min(18,Math.max(0,(now-start)/1000));
    paint();
    if (time>=18) pause();
    else frame = requestAnimationFrame(tick);
  }
  function listen() {
    if (!audible || !playing) return;
    get('.sounderror').hidden=true;
    music.currentTime = time;
    music.play().catch(e=>{
      if (e.name==='AbortError') return;
      audible=false;
      get('.sounderror').hidden=false;
      update();
    });
  }
  function run() {
    if (playing) return;
    if (time>=18) time=0;
    playing=true;
    start=performance.now()-time*1000;
    listen();
    update();
    tick(performance.now());
  }
  play.onclick=()=> playing ? pause() : run();
  sound.onclick=()=>{
    audible=!audible;
    if (!audible) music.pause();
    else if (!playing) run();
    else listen();
    update();
  };
  function choose(i) {
    pause();
    time=((i+3)%3)*6;
    paint();
    update();
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i));
  box.addEventListener('keydown',e=>{
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      choose(active+(e.key==='ArrowRight'?1:-1));
      buttons[active].focus({preventScroll:true});
    }
  });
  box.addEventListener('touchstart',e=>{
    touch=e.touches.length===1 && !e.target.closest('a,button') ? e.touches[0] : null;
  },{passive:true});
  box.addEventListener('touchcancel',()=>{touch=null},{passive:true});
  box.addEventListener('touchend',e=>{
    if(!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(dy)) choose(active+(dx<0?1:-1));
    touch=null;
  },{passive:true});
  function manageMotion(){pause(); if(active===2) travelToLisbon()}
  reduce.addEventListener('change', manageMotion);
  document.addEventListener('ath-motion',manageMotion);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',pause);
  new IntersectionObserver(([entry])=>{if(entry.intersectionRatio<.36) pause()},{threshold:.36}).observe(box);
  box.querySelectorAll('a').forEach(a=>a.addEventListener('click',pause));
  if (!reduce.matches && !document.hidden && !location.hash && !navigator.connection?.saveData &&
      !document.documentElement.classList.contains('still')) run();
})();
