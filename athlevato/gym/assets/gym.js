(() => {
  const box = document.querySelector('#spot');
  const get = s => box.querySelector(s);
  const items = s => Array.from(box.querySelectorAll(s));
  const buttons = items('.chapters button'), pictures = items('.exposures img'), slides = items('.scene');
  const play = get('.play'), sound = get('.music'), music = get('audio');
  const en = document.documentElement.lang === 'en';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0, time = 0, start, frame, playing = false, touch, audible = false;
  function paint() {
    const next = Math.min(2,Math.floor(time/6));
    if (active !== next) {
      active = next;
      box.dataset.slide = next;
      box.classList.add('playing-scene');
      buttons.forEach((b,i) => {
        slides[i].hidden = i !== active;
        pictures[i].setAttribute('aria-hidden',i !== active);
        b.setAttribute('aria-pressed',i === active);
      });
    }
    buttons.forEach((b,i) => b.style.setProperty('--fill',Math.min(1,Math.max(0,time/6-i))));
  }
  function update() {
    box.classList.toggle('running',playing);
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
    touch=e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  box.addEventListener('touchend',e=>{
    if(!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(dy)) choose(active+(dx<0?1:-1));
    touch=null;
  },{passive:true});
  reduce.addEventListener('change',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',pause);
  new IntersectionObserver(([entry])=>{if(entry.intersectionRatio<.36) pause()},{threshold:.36}).observe(box);
  box.querySelectorAll('a').forEach(a=>a.addEventListener('click',pause));
  if (!reduce.matches && !document.hidden && !location.hash && !navigator.connection?.saveData &&
      !document.documentElement.classList.contains('still')) run();
})();
