(() => {
  const page = document.documentElement;
  const en = page.lang === 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.createElement('button');
  const header = document.querySelector('.topline');
  let off = false;
  try { off = sessionStorage.getItem('ath-motion') === 'off'; } catch {}
  function syncMotion() {
    page.classList.toggle('still', reduced.matches || off);
    button.hidden = reduced.matches;
    const label = off ? (en ? 'Enable effects' : 'Effekte aktivieren') : (en ? 'Disable effects' : 'Effekte ausschalten');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>';
  }
  if (header) {
    button.type = 'button';
    button.className = 'motion-control';
    button.dataset.surface = 'motion';
    document.querySelector('footer')?.append(button);
    button.onclick = () => {
      off = !off;
      try { sessionStorage.setItem('ath-motion', off ? 'off' : 'on'); } catch {}
      syncMotion();
      document.dispatchEvent(new Event("ath-motion"));
    };
  }
  syncMotion();
  reduced.addEventListener('change', syncMotion);
  const scene = document.querySelectorAll('.chapter-title, .arena, .shot, .track-body, .hero-copy, .metal-card, .take, .flow-intro, .status-panel, .legal, .portrait-frame, .motion-caption, .steps, .progress, .contact-layout, .request-grid, .deliverables, .creator-section, .faq-heading, .faq-grid, .footer-top');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(items => {
      items.forEach(item => {
        if(item.isIntersecting) {
          item.target.classList.add('arrived');
          observer.unobserve(item.target);
        }
      });
    }, {threshold:0.07});
    scene.forEach(el => observer.observe(el));
  }
  const dialog = document.querySelector('#profile-dialog');
  if (dialog) {
    const img = dialog.querySelector('#profile-image');
    const controls = dialog.querySelectorAll('.view-mode button');
    const surface = img.parentElement;
    let version = 0;
    let gesture;
    const clearPhoto = () => {
      version++;
      surface.querySelectorAll('.previous').forEach(el => el.remove());
    };
    let original, originalAlt, name;
    function change(action) {
      clearPhoto();
      const seq = version;
      const isNew = controls[Number(action)].getAttribute('aria-pressed') !== 'true';
      // Keep the current exposure in place while the next file decodes.
      let previous;
      if (isNew && dialog.open && !page.classList.contains('still') && img.naturalWidth) {
        previous = img.cloneNode(false);
        previous.removeAttribute('id');
        previous.removeAttribute('loading');
        previous.className='previous';
        previous.setAttribute('aria-hidden','true');
        surface.append(previous);
      }
      controls.forEach((b,i) => b.setAttribute('aria-pressed',String(i===Number(action))));
      img.classList.toggle('action-shot',action);
      img.src = action ? original.replace('-gym.', '-set.') : original;
      img.alt = action ? name+' '+(en ? 'at a campaign shoot, AI image.' : 'bei einem Fotoshooting, KI-Motiv.') : originalAlt;
      if (previous) img.decode().then(() => {
        if (version !== seq || !previous.isConnected) return;
        if(page.classList.contains('still')) return previous.remove();
        const fade = previous.animate([{opacity:1},{opacity:0}],{duration:380,easing:'ease-out',fill:'forwards'});
        fade.onfinish = fade.oncancel = () => previous.remove();
      }).catch(() => previous.remove());
    }
    dialog.addEventListener('close',()=>{ if (original) change(false); });
    dialog.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const index=e.key==='ArrowRight'?1:0;
      controls[index].click();
      controls[index].focus({preventScroll:true});
    });
    surface.addEventListener('touchstart',e=>{gesture=e.touches.length===1 ? e.touches[0] : null},{passive:true});
    surface.addEventListener('touchcancel',()=>{gesture=null},{passive:true});
    surface.addEventListener('touchend',e=>{
      if(!gesture) return;
      const dx=e.changedTouches[0].clientX-gesture.clientX, dy=e.changedTouches[0].clientY-gesture.clientY;
      if(Math.abs(dx)>40 && Math.abs(dx)>1.5*Math.abs(dy)) change(dx<0);
      gesture=null;
    },{passive:true});
    document.querySelectorAll('[data-open-profile]').forEach(opener => {
      opener.addEventListener('click', () => {
        original = img.getAttribute('src');
        originalAlt = img.alt;
        name = dialog.querySelector('#profile-title').textContent.replace('.', '');
        change(false);
      });
      const photo = opener.closest('figure').querySelector('.photo-window');
      photo.addEventListener('click',()=>opener.click());
    });
    controls.forEach((b,i) => b.onclick = () => change(i===1));
    document.querySelectorAll('.edition-picker button').forEach(btn => btn.addEventListener('click',()=>{
      const card = document.querySelector('.metal-card');
      card.classList.remove('arrived');
      void card.offsetWidth;
      card.classList.add('arrived');
    }));
  }
  // Change the shareable fragment without scrolling away from the tapped control.
  function rememberSection(id) {
    if (!id || location.hash === '#'+id) return;
    history.replaceState(history.state, '', '#'+id);
  }
  // A language link is in the header. Reopen a matching FAQ without jumping
  // to a fragment left behind by a previous visit further down the page.
  const languageLink=document.querySelector('.languages a:not([aria-current])');
  const translatedQuestion=new URLSearchParams(location.search).get('faq') || '';
  languageLink?.addEventListener('click',()=>{
    const dest=new URL(languageLink.href);
    const selected=document.getElementById(location.hash.slice(1) || translatedQuestion);
    if(selected?.matches('.audience-faq,details.answer,.faq-section')) dest.searchParams.set('faq',selected.id);
    else dest.searchParams.delete('faq');
    languageLink.href=dest.href;
  });
  const faq = document.querySelector('.audience-faq');
  if (faq) {
    const sections = [faq,document.querySelector('.business-faq')];
    const group = document.createElement('div');
    group.className = 'audience-switch wrap';
    group.setAttribute('role','group');
    group.setAttribute('aria-label',en?'Choose questions':'Fragen auswählen');
    faq.before(group);
    const tabs = sections.map((s,i)=>{
      const b = document.createElement('button');
      b.type='button';
      b.dataset.surface='switch';
      s.id = i ? 'faq-marken' : 'faq-models';
      b.textContent = i ? (en?'For brands':'Für Marken') : (en?'For models':'Für Models');
      b.setAttribute('aria-controls',s.id);
      b.onclick = () => {
        select(i);
        rememberSection(s.querySelector('details[open]')?.id || s.id);
      };
      group.append(b);
      return b;
    });
    function select(i) {
      sections.forEach((s,j) => {
        s.hidden=i!==j;
        tabs[j].setAttribute('aria-pressed',String(i===j));
      });
    }
    function route(hash=location.hash) {
      const owner=document.getElementById(hash.slice(1))?.closest('.audience-faq');
      if (owner) select(sections.indexOf(owner));
      else if(['#unternehmen','#produktionsanfrage'].includes(hash)) select(1);
      else if(['#menschen','#bewerbung','#auszeichnungen'].includes(hash))select(0);
    }
    select(0);route(location.hash || '#'+translatedQuestion);
    // Switch the FAQ before native fragment navigation measures the destination.
    document.querySelectorAll('a[href^="#"]').forEach(link=>{
      link.addEventListener('click',e=>{
        if (!e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) route(link.hash);
      });
    });
    window.addEventListener('hashchange',()=>route());
  }
  // The German and English pages use matching IDs for each question.
  const answers=document.querySelectorAll('details.answer[id]');
  if(answers.length) {
    function revealQuestion() {
      const linked=document.getElementById(location.hash.slice(1) || translatedQuestion);
      if(linked?.matches('details.answer')) linked.open=true;
    }
    revealQuestion();
    window.addEventListener('hashchange',revealQuestion);
    answers.forEach(answer=>answer.addEventListener('toggle',()=>{
      if (answer.closest('[hidden]') || answer.classList.contains('folding')) return;
      if (answer.open && (location.hash || answer.id!==translatedQuestion)) rememberSection(answer.id);
      else if (location.hash==='#'+answer.id) {
        const section=answer.closest('.audience-faq, .faq-section');
        rememberSection(section?.querySelector('details[open]')?.id || section?.id || 'angebot');
      }
    }));
  }
  const progress=document.createElement('div');
  progress.className='reading-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.append(progress);
  function paint() {
    progress.style.transform='scaleX('+ Math.min(1,Math.max(0,scrollY/Math.max(1,page.scrollHeight-innerHeight))) +')';
  }
  window.addEventListener('scroll',paint,{passive:true});
  window.addEventListener('resize',paint);
  if (window.ResizeObserver) new ResizeObserver(paint).observe(document.body);
  paint();
})();
