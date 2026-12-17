(() => {
  const alternate = document.querySelector('.languages a:not([aria-current])');
  const current = document.querySelector('.languages a[aria-current]');
  // The selected language should never refresh a half-filled enquiry.
  current.addEventListener('click', event => event.preventDefault());
  function copyFragment() { alternate.hash = location.hash; }
  copyFragment();
  window.addEventListener('hashchange', copyFragment);
  document.addEventListener('ath-section', copyFragment);
  document.addEventListener('submit', event => event.preventDefault(), true);
  const nav = document.querySelector('.site-header nav, .portal-header nav');
  if (!nav) return;
  const header = nav.parentElement;
  const extra = header.querySelector(':scope > .nav-contact');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'local-menu';
  button.dataset.surface = 'menu';
  button.textContent = document.documentElement.lang === 'en' ? 'Menu' : 'Menü';
  nav.id ||= 'main-navigation';
  button.setAttribute('aria-controls', nav.id);
  nav.before(button);
  const narrow = matchMedia('(max-width: 1090px)');
  function toggle(open) {
    button.setAttribute('aria-expanded', String(open));
    nav.hidden = narrow.matches && !open;
  }
  function resize() {
    button.hidden = !narrow.matches;
    if (extra) {
      if (narrow.matches) nav.append(extra);
      else nav.after(extra);
    }
    toggle(false);
  }
  resize();
  narrow.addEventListener('change', resize);
  button.onclick = () => toggle(nav.hidden);
  nav.addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && narrow.matches && !nav.hidden) {
      toggle(false);
      button.focus();
    }
  });
})();
