/* Athlevato | working film slate. A real button keeps keyboard, touch and pointer activation identical. */
(() => {
  const prop = document.querySelector('button.slate');
  if (!prop || !CSS.supports('width','1cqw')) return;
  const en = document.documentElement.lang === 'en';
  const base = prop.getAttribute('aria-label');
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const still = () => reduced.matches || document.documentElement.classList.contains('still');
  const walls = '<i class="edge"></i><i class="lid"></i><i class="underside"></i>';
  const bar = walls+'<i class="skin"></i>';
  const cue = en ? 'Clap the slate' : 'Klappe schlagen';
  prop.innerHTML = '<span class="rig" aria-hidden="true">'
    +'<span class="slab">'+walls+'<span class="skin">'
    +'<i class="badging"></i><i class="slashes"></i>'
    +'<span class="data"><span>SCENE <b>01</b></span><span>TAKE <b class="counter">01</b></span></span>'
    +'</span></span><span class="stick rail">'+bar+'</span><span class="stick striker">'+bar+'</span>'
    +'<span class="bearing"><i class="pin"></i><i class="pin"></i><i class="pin"></i></span></span>'
    +'<span class="cue" aria-hidden="true">'+cue+'</span>'
    +'<span class="count-live" aria-live="polite" aria-atomic="true"></span>';
  const rig = prop.querySelector('.rig'), striker = rig.querySelector('.striker');
  const live = prop.querySelector('.count-live'), count = prop.querySelector('.counter');
  let take = 1, frame = 0, visible = true, animations = [], contact = 0;
  let px = 0, py = 0;
  function showTake() {
    count.textContent = String(take).padStart(2,'0');
    live.textContent = 'Take '+take;
    prop.setAttribute('aria-label',base+' · Take '+take);
  }
  function stop() {
    clearTimeout(contact);
    animations.forEach(a => a.cancel());
    animations = [];
    contact = 0;
  }
  function animate() {
    stop();
    take = take%99 + 1;
    if (!visible || still() || !prop.animate) return showTake();
    animations.push(striker.animate([
      {transform:'rotateZ(-11deg)',offset:0,easing:'ease-out'},
      {transform:'rotateZ(-13deg)',offset:.13,easing:'cubic-bezier(.45,.01,.9,.42)'},
      {transform:'rotateZ(0deg)',offset:.32,easing:'ease-out'},
      {transform:'rotateZ(-1.6deg)',offset:.4},
      {transform:'rotateZ(0deg)',offset:.47,easing:'cubic-bezier(.16,.76,.19,1)'},
      {transform:'rotateZ(-11deg)',offset:1}
    ],{duration:705}));
    animations.push(rig.animate([
      {translate:'0 0'},{translate:'0 0',offset:.31},{translate:'0 3px',offset:.36},
      {translate:'0 -1px',offset:.56},{translate:'0 0'}
    ],{duration:650,easing:'linear'}));
    contact=setTimeout(()=>{
      contact=0;
      showTake();
      animations.push(count.animate([
        {opacity:.5,transform:'translateY(-8%)'},
        {opacity:1,transform:'translateY(0)'}
      ],{duration:230,easing:'ease-out'}));
    },220);
  }
  function orient() {
    frame = 0;
    const rect = prop.getBoundingClientRect();
    const nx = Math.max(-1,Math.min(1,2*(px-rect.left)/rect.width-1));
    const ny = Math.max(-1,Math.min(1,2*(py-rect.top)/rect.height-1));
    prop.style.setProperty('--pitch',(-14-ny*8)+'deg');
    prop.style.setProperty('--turn',(-23+nx*12)+'deg');
    prop.style.setProperty('--shine',(48+nx*44)+'%');
  }
  function aim(e) {
    if (!visible || !e.isPrimary || still() || e.pointerType!=='mouse') return;
    px=e.clientX; py=e.clientY;
    if (!frame) frame=requestAnimationFrame(orient);
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame=0;
    for (const key of ['--pitch','--turn','--shine']) prop.style.removeProperty(key);
  }
  function settle() {
    if(contact) showTake();
    stop();
    reset();
  }
  prop.addEventListener('click',animate);
  prop.addEventListener('pointerenter',aim,{passive:true});
  prop.addEventListener('pointermove',aim,{passive:true});
  prop.addEventListener('pointerleave',reset);
  prop.addEventListener('pointercancel',reset);
  document.addEventListener('ath-motion',settle);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) settle()});
  reduced.addEventListener('change',settle);
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible) settle();
    }).observe(prop);
  }
})();
