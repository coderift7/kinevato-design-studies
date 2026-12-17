(() => {
  'use strict';
  const page = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || page.classList.contains('still') || matchMedia('(forced-colors: active)').matches;
  const each = (selector, visit) => document.querySelectorAll(selector).forEach(visit);
  const easing = 'cubic-bezier(.16,.76,.19,1)';
  const playing = new Set();
  function track(animation) {
    playing.add(animation);
    const forget = () => playing.delete(animation);
    animation.addEventListener('finish',forget);
    animation.addEventListener('cancel',forget);
    return animation;
  }
  const stop = () => {
    if (!still()) return;
    playing.forEach(a => a.finish());
  };
  document.addEventListener('ath-motion',stop);
  reduced.addEventListener('change',stop);

  // Mouse light follows only the large action surface. Touch gets a short physical response.
  each('.launch', link => {
    let lightFrame;
    link.addEventListener('pointermove', ({clientX, clientY, pointerType})=>{
      if (pointerType!=='mouse' || still() || lightFrame) return;
      lightFrame = requestAnimationFrame(()=>{
        lightFrame = 0;
        const bounds=link.getBoundingClientRect();
        link.style.setProperty('--light-x', (clientX-bounds.left)+'px');
        link.style.setProperty('--light-y', (clientY-bounds.top)+'px');
      });
    },{passive:true});
    let release;
    function reset() {
      clearTimeout(release);
      link.classList.remove('pressed');
    }
    link.addEventListener('pointerdown', e=>{
      if(e.button!==0 || !e.isPrimary || still()) return;
      reset();
      link.classList.add('pressed');
      release=setTimeout(reset,185);
    });
    link.addEventListener('pointercancel', reset);
    link.addEventListener('pointerleave', reset);
    link.addEventListener('blur', reset);
  });

  // Preserve native disclosure semantics and support a second tap mid-transition.
  each('details.answer', details => {
    const summary=details.querySelector('summary');
    let transition, target;
    summary.addEventListener('click', event=>{
      if(still() || !details.animate || event.defaultPrevented) return;
      event.preventDefault();
      const start=details.getBoundingClientRect().height;
      target=transition ? !target : !details.open;
      if(transition) {
        transition.onfinish=null;
        transition.cancel();
      }
      details.open=target;
      const end=details.getBoundingClientRect().height;
      details.open=true;
      details.style.overflow='clip';
      details.classList.toggle('folding',!target);
      transition=track(details.animate([{height:start+'px'},{height:end+'px'}],{
        duration:target?350:245,easing:target?easing:'cubic-bezier(.52,.08,.28,.96)',fill:'both'
      }));
      const current=transition;
      transition.onfinish=()=>{
        if(transition!==current) return;
        details.open=target;
        details.style.removeProperty('overflow');
        details.classList.remove('folding');
        transition=null;
        current.cancel();
      };
    });
  });
  const fades=new WeakMap();
  function reveal(el) {
    if (!el || still()) return;
    fades.get(el)?.cancel();
    fades.set(el,track(el.animate([{opacity:.43,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:350,easing})));
  }
  each('.edition-picker button', b=>b.addEventListener('click',()=>reveal(document.getElementById('edition-copy'))));
  each('.audience-switch button', b=>b.addEventListener('click',()=>reveal(document.getElementById(b.getAttribute('aria-controls')))));
  each('.variant-switch button', b=>b.addEventListener('click',()=>reveal(document.getElementById(b.dataset.concept+'-opening'))));
  const card=document.querySelector('.card-stage');
  if (card) {
    const turn=document.getElementById('flip-card');
    turn.setAttribute('aria-controls','award-preview');
    card.id='award-preview';
    card.addEventListener('click',()=>{
      if (!getSelection()?.isCollapsed) return;
      turn.click();
    });
  }
  // Internal links retain their history and keyboard behavior. Stop an in-progress story on jump.
  each('a[href^="#"]',a=>a.addEventListener('click',()=>{
    document.querySelector('#spot.running .play')?.click();
  }));
})();
