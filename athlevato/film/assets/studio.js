(() => {
  const page = document.documentElement;
  const en = page.lang === 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.createElement('button');
  const header = document.querySelector('.site-header');
  let off = false;
  try { off = sessionStorage.getItem('ath-motion') === 'off'; } catch {}
  function syncMotion() {
    page.classList.toggle('still', reduced.matches || off);
    button.hidden = reduced.matches;
    const label = off ? (en ? 'Enable effects' : 'Effekte aktivieren') : (en ? 'Pause effects' : 'Effekte pausieren');
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="' +
      (off ? 'M6 3L21 12L6 21Z' : 'M5 4H10V20H5ZM14 4H19V20H14Z') + '"/></svg>';
  }
  if (header) {
    button.type = 'button';
    button.className = 'motion-control';
    header.querySelector('.languages')?.before(button);
    button.onclick = () => {
      off = !off;
      try { sessionStorage.setItem('ath-motion', off ? 'off' : 'on'); } catch {}
      syncMotion();
    };
  }
  syncMotion();
  reduced.addEventListener('change', syncMotion);
  const scene = document.querySelectorAll('.arena, .shot, .track-body, .hero-copy, .metal-card, .take, .flow-intro, .status-panel, .legal, .portrait-frame, .motion-caption, .steps, .progress, .contact-layout, .request-grid, .deliverables, .creator-section, .faq-heading, .faq-grid, .footer-top');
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
    let original, originalAlt, name;
    function change(action) {
      controls.forEach((b,i) => b.setAttribute('aria-pressed',String(i===Number(action))));
      img.classList.toggle('action-shot',action);
      img.src = action ? original.replace('-daylight.', '-run.') : original;
      img.alt = action ? name+' '+(en ? 'sprinting on the track, AI image.' : 'im Sprint auf der Laufbahn, KI-Motiv.') : originalAlt;
    }
    dialog.addEventListener('close',()=>{ if (original) change(false); });
    document.querySelectorAll('[data-open-profile]').forEach(opener => {
      opener.addEventListener('click', () => {
        original = img.getAttribute('src');
        originalAlt = img.alt;
        name = dialog.querySelector('#profile-title').textContent.replace('.', '');
        change(false);
      });
      const photo = opener.closest('figure').querySelector('img');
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
      s.id = i ? 'faq-marken' : 'faq-models';
      b.textContent = i ? (en?'For brands':'Für Unternehmen') : (en?'For models':'Für Models');
      b.setAttribute('aria-controls',s.id);
      b.onclick = () => select(i);
      group.append(b);
      return b;
    });
    function select(i) {
      sections.forEach((s,j) => {
        s.hidden=i!==j;
        tabs[j].setAttribute('aria-pressed',String(i===j));
      });
    }
    function route() {
      if(['#unternehmen','#produktionsanfrage','#faq-marken'].includes(location.hash)) select(1);
      else if(['#menschen','#bewerbung','#faq-models','#auszeichnungen'].includes(location.hash))select(0);
    }
    select(0);route();
    window.addEventListener('hashchange',route);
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
  paint();
})();
