(() => {
  'use strict';
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const contrast=matchMedia('(forced-colors: active)');
  const still=()=>root.classList.contains('still') || reduced.matches || contrast.matches;
  const resetters=[];
  const onMotionChange=()=>resetters.forEach(reset=>reset());
  document.addEventListener('ath-motion',onMotionChange);
  reduced.addEventListener('change',onMotionChange);
  contrast.addEventListener('change',onMotionChange);
  window.addEventListener('pagehide',onMotionChange);
  window.addEventListener('blur',onMotionChange);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) onMotionChange() });

  // One frame for the pointer position, regardless of device sampling frequency.
  const norm=(value,size)=>Math.max(-1, Math.min(1,2*value/size-1));
  const controls=document.querySelectorAll('a.launch,a.companion,.portrait-mount,.card-stage');
  for(const node of controls) {
    const key=node.matches('.launch,a.companion');
    const award=node.matches('.card-stage');
    const tilt=node.matches('.companion') ? .5 : 1;
    let gesture=null, pending=0, clientX=0, clientY=0;
    function reset(){
      cancelAnimationFrame(pending);
      pending=0;
      gesture=null;
      node.classList.remove('over','pushed');
      delete node.dataset.rocking;
      for(const prop of ['--rocking','--rx','--ry','--shine-x','--shine-y','--glint','--bearing'])
        node.style.removeProperty(prop);
    }
    resetters.push(reset);
    function draw(){
      pending=0;
      if(still()) return;
      const rect=node.getBoundingClientRect();
      if(!rect.width || !rect.height) return;
      const x=norm(clientX-rect.left,rect.width);
      const y=norm(clientY-rect.top,rect.height);
      if(key) {
        node.dataset.rocking='';
        node.style.setProperty('--rocking','perspective(780px) rotateX('+(-y*7*tilt)+'deg) rotateY('+(x*3.25*tilt)+'deg)');
        return;
      }
      const pitch=award?9:3, roll=award?12:4;
      node.classList.add('over');
      node.style.setProperty('--rx',(-y*pitch)+'deg');
      node.style.setProperty('--ry',(x*roll)+'deg');
      node.style.setProperty('--shine-x',(50+x*55)+'%');
      node.style.setProperty('--shine-y',(44+y*54)+'%');
      if(award) {
        node.style.setProperty('--glint',(50-x*55)+'%');
        node.style.setProperty('--bearing',(18+x*78-y*37)+'deg');
      }
    }
    function aim(e){
      if(still() || !e.isPrimary || (e.pointerType!=='mouse' && gesture!==e.pointerId)) return;
      clientX=e.clientX; clientY=e.clientY;
      if(!pending) pending=requestAnimationFrame(draw);
    }
    node.addEventListener('pointermove',aim,{passive:true});
    node.addEventListener('pointerenter',aim,{passive:true});
    node.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || still()) return;
      gesture=e.pointerId;
      if(key)node.classList.add('pushed');
      aim(e);
    },{passive:true});
    node.addEventListener('pointerup',e=>{
      node.classList.remove('pushed');
      gesture=null;
      if(e.pointerType!=='mouse') reset();
    },{passive:true});
    for(const ev of ['pointercancel','pointerleave','blur']) node.addEventListener(ev,reset);
    if(key) {
      node.addEventListener('keydown',e=>{ if(e.key==='Enter' && !still())node.classList.add('pushed') });
      node.addEventListener('keyup',reset);
    }
  }
  // An edge-on arrival briefly reveals the thickness even without a mouse.
  const stage=document.querySelector('.card-stage');
  if(stage) {
    const metal=stage.querySelector('.metal-card');
    let angle=0, destination=0, turnFrame=0;
    function project(a) {
      angle=a;
      metal.dataset.side=a<90?'front':'back';
      metal.style.setProperty('--flip',a+'deg');
    }
    function finishTurn(){
      cancelAnimationFrame(turnFrame);
      project(destination);
    }
    resetters.push(finishTurn);
    metal.addEventListener('award-face',event=>{
      cancelAnimationFrame(turnFrame);
      destination=event.detail?180:0;
      const from=angle;
      const length=Math.abs(destination-from);
      if(still()||length<1){finishTurn();return}
      const start=performance.now();
      const duration=760*Math.sqrt(length/180);
      function tick(now){
        const t=Math.max(0,Math.min(1,(now-start)/duration));
        project(from+(destination-from)*(.5-.5*Math.cos(t*Math.PI)));
        if(t<1) turnFrame=requestAnimationFrame(tick);
      }
      turnFrame=requestAnimationFrame(tick);
    });
    if(!('IntersectionObserver' in window) || !stage.animate) return;
    let move;
    const halt=()=>move?.cancel();
    resetters.push(halt);
    stage.addEventListener('pointerenter',halt);
    stage.addEventListener('pointerdown',halt);
    document.querySelector('#flip-card')?.addEventListener('click',halt);
    const enter=new IntersectionObserver(([entry])=>{
      if(entry.intersectionRatio<.46) return;
      enter.disconnect();
      if(still() || stage.matches(':hover')) return;
      move=stage.animate([
        {transform:'rotateX(10deg) rotateY(-16deg) translateZ(-36px)'},
        {transform:'rotateX(-2deg) rotateY(3deg) translateZ(2px)',offset:.68},
        {transform:'rotateX(0deg) rotateY(0deg) translateZ(0px)'}
      ],{duration:940,easing:'cubic-bezier(.16,.62,.34,1)'});
    },{threshold:.46});
    enter.observe(stage);
  }
})();
