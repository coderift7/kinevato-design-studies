(() => {
  const en = document.documentElement.lang === 'en';
  const ns = 'http://www.w3.org/2000/svg';
  const names = {fashion:['Fashion','Fashion'],gear:['Equipment','Equipment'],food:['Ernährung','Nutrition']};
  const paths = {
    fashion:'M8 3 2 6l2 5 3-1v11h10V10l3 1 2-5-6-3a4 4 0 0 1-8 0Z',
    gear:'M8 10h8v4H8zM4 5h4v14H4zM16 5h4v14h-4zM1 9v6M23 9v6',
    food:'M9 3h6v4H9zM8 7h8l2 4v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-9zM6 12h12M6 17h12'
  };
  const labels = {yes:['willkommen','welcome'],no:['ausgeschlossen','excluded'],exclusive:['exklusiv gebunden','exclusive contract'],open:['auf Anfrage','on request']};
  function symbol(key, status) {
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 28 26');
    svg.setAttribute('aria-hidden','true');
    const draw = (d,cls) => {
      const path = document.createElementNS(ns,'path');
      path.setAttribute('d',d);
      if (cls) path.setAttribute('class',cls);
      svg.append(path);
    };
    draw(paths[key]);
    const mark = status==='yes'?'M15 19l4 4 8-10':!status||status==='open'?'':'M3 23 23 2';
    if (mark) {draw(mark,'fit-gap');draw(mark,'fit-mark')}
    return svg;
  }
  function fit(profile, compact=false) {
    const list=document.createElement('ul');
    list.className='product-fit'+(compact?' compact':'');
    list.setAttribute('aria-label',en?'Product categories':'Produktbereiche');
    for (const key of compact?['fashion']:Object.keys(names)) {
      const status = profile.products[key] || 'open';
      const row=document.createElement('li');
      row.dataset.fit=status;
      const label=document.createElement('strong');
      label.textContent=names[key][+en];
      const text=document.createElement('span');
      text.append(label,' '+labels[status][+en]);
      row.append(symbol(key,status),text);
      list.append(row);
    }
    return list;
  }
  window.athFit={fit,symbol};
  const note=document.querySelector('#profile-disclaimer');
  if (note && window.athExamples) {
    for(const button of document.querySelectorAll('[data-open-profile]')){
      button.addEventListener('click',()=>{
        const profile=window.athExamples.find(item=>item.id===button.dataset.openProfile);
        if (!profile) return;
        const frame=note.parentElement;
        frame.querySelector('.product-fit')?.remove();
        frame.querySelector('.profile-line').after(fit(profile));
        const first=frame.querySelector('dd');
        first.textContent=en?'How would you present a new training accessory in the gym?':'Wie würdest du ein neues Trainingsgerät im Gym vorstellen?';
      });
    }
  }
})();
