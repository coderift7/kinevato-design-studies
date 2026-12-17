(() => {
  const box = document.querySelector('#spot');
  const get = s => box.querySelector(s);
  const items = s => Array.from(box.querySelectorAll(s));
  const buttons = items('.chapters button'), pictures = items('.exposures img'), slides = items('.scene');
  const duration = 10000;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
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
  // Paper aircraft in local coordinates: nose, wingtips, valley folds and central keel.
  // Project after banking around the length of the fuselage. Paint the keel first.
  const vertices=[[0,-31,0],[-24,22,6],[-4,13,2],[0,26,-9],[4,13,2],[24,22,6]];
  const faces=[
    [[0,2,3], [47,99,112]],[[0,3,4], [85,166,167]],
    [[0,1,2], [255,249,230]],[[0,4,5], [185,245,233]]
  ].map(([indices,color])=>{
    const mesh=document.createElementNS(plane.namespaceURI,'polygon');
    plane.append(mesh);
    return {indices,color,mesh};
  });
  const point=(x,y,z,cos,sin)=>{
    const u=x*cos-z*sin, v=z*cos+x*sin;
    const depth=v*.94+y*.34;
    const k=175/(175-depth);
    return [k*u,k*(y*.94-v*.34),depth];
  };
  function bank(angle) {
    const cos=Math.cos(angle), sin=Math.sin(angle);
    const geometry=vertices.map(([x,y,z])=>point(x,y,z,cos,sin));
    for (const {indices,color,mesh} of faces) {
      const [a,b,c]=indices.map(i=>geometry[i]);
      const u=b.map((value,i)=>value-a[i]);
      const v=c.map((value,i)=>value-a[i]);
      const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
      const intensity=.74+.32*Math.abs((-nx*.42-ny*.44+nz*.79)/Math.hypot(nx,ny,nz));
      const pigment='rgb('+color.map(n=>Math.min(255,Math.round(n*intensity))).join(',')+')';
      mesh.setAttribute('points',[a,b,c].map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' '));
      mesh.setAttribute('fill',pigment);
      mesh.setAttribute('stroke',pigment);
    }
  }
  bank(-.18);
  plane.querySelector('.fallback-plane').remove();
  let travel;
  function travelToLisbon() {
    cancelAnimationFrame(travel);
    const still=reduce.matches || document.documentElement.classList.contains('still');
    const start=performance.now()+300;
    function traceFlight(now) {
      if (box.dataset.slide!=='2') return;
      const t=still?1:Math.max(0, Math.min(1,(now-start)/2650));
      const d=(1-(1-t)**1.65)*flightLength;
      trace.setAttribute("stroke-dashoffset",flightLength-d);
      const pos=flight.getPointAtLength(d);
      const ahead=flight.getPointAtLength(Math.min(d+9,flightLength));
      const behind=flight.getPointAtLength(Math.max(0,d-9));
      const dir=flight.getPointAtLength(Math.min(d+1,flightLength));
      const curvature=((pos.x-behind.x)*(ahead.y-pos.y)-(pos.y-behind.y)*(ahead.x-pos.x))/81;
      bank(-.18+Math.max(-.52,Math.min(.64,curvature*1.72)));
      const theta=t===1 ? 48 : 90+Math.atan2(dir.y-pos.y,dir.x-pos.x)*180/Math.PI;
      plane.setAttribute('transform','translate('+pos.x+' '+pos.y+') rotate('+theta+')');
      plane.style.opacity=Math.min(1,t*12);
      if(t<1) travel=requestAnimationFrame(traceFlight);
    }
    traceFlight(performance.now());
  }
  // One timer for the visible scene. Manual selection always has priority.
  const chapters = get('.chapters');
  const copy = get('.copybox');
  let active = 0, touch, timer, visible = false, pinned = false, hovering = false;
  box.style.setProperty('--interval', duration + 'ms');
  function select(index) {
    const next = (index + buttons.length) % buttons.length;
    if (active === next) return;
    cancelAnimationFrame(travel);
    active = next;
    box.dataset.slide = next;
    buttons.forEach((button, i) => {
      slides[i].hidden = i !== active;
      pictures[i].setAttribute('aria-hidden',i !== active);
      button.setAttribute('aria-pressed',i === active);
    });
    if (active === 2) travelToLisbon();
  }
  function stop() {
    clearTimeout(timer);
    box.classList.remove('rotating');
  }
  function schedule() {
    stop();
    if (pinned || !visible || document.hidden || hovering || touch ||
        box.contains(document.activeElement) || document.documentElement.classList.contains('still') ||
        reduce.matches || navigator.connection?.saveData) return;
    box.classList.add('rotating');
    timer = setTimeout(() => {
      select(active + 1);
      schedule();
    }, duration);
  }
  function choose(index) {
    pinned = true;
    stop();
    copy.setAttribute('aria-live','polite');
    select(index);
  }
  buttons.forEach((button,i) => button.addEventListener('click',()=>choose(i)));
  chapters.addEventListener('pointerenter',e=>{
    if (e.pointerType === 'mouse') { hovering = true; stop(); }
  });
  chapters.addEventListener('pointerleave',e=>{
    if (e.pointerType === 'mouse') { hovering = false; schedule(); }
  });
  box.addEventListener('focusin',stop);
  box.addEventListener('focusout',()=>queueMicrotask(schedule));
  chapters.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      choose(active+(e.key==='ArrowRight'?1:-1));
      buttons[active].focus({preventScroll:true});
    }
  });
  box.addEventListener('touchstart',e=>{
    touch=e.touches.length===1 && !e.target.closest('a,button') ? e.touches[0] : null;
    if (touch) stop();
  },{passive:true});
  box.addEventListener('touchcancel',()=>{ touch=null; schedule(); },{passive:true});
  box.addEventListener('touchend',e=>{
    if(!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(dy)) choose(active+(dx<0?1:-1));
    else schedule();
  },{passive:true});
  function manageMotion() {
    if (active===2) travelToLisbon();
    schedule();
  }
  reduce.addEventListener('change',manageMotion);
  document.addEventListener('ath-motion',manageMotion);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',schedule);
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting && entry.intersectionRatio >= .55;
    schedule();
  },{threshold:.55}).observe(box);
})();
