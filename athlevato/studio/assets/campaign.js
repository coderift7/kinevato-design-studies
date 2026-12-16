(() => {
  const stage = document.querySelector('.track');
  const picker = stage.querySelector('.track-picker');
  const credit = stage.querySelector('.track-credit b');
  const index = picker.querySelector('b');
  const images = stage.querySelectorAll('img');
  const description = stage.querySelector('.track-description');
  const firstDescription = description.textContent;
  function change() {
    const second = stage.classList.toggle('is-second');
    credit.textContent = second ? 'Mara' : 'Noah';
    description.textContent = second ? description.dataset.second : firstDescription;
    index.textContent = second ? '02' : '01';
  }
  Promise.all([...images].map(image => image.decode())).then(() => {
    picker.hidden = false;
    picker.querySelectorAll('button').forEach(button => button.addEventListener('click', change));
    let start;
    stage.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    stage.addEventListener('touchend', event => {
      if (!start || event.touches.length) return;
      const end = event.changedTouches[0];
      const dx = Math.abs(start.clientX - end.clientX);
      if (dx > 60 && dx > 2 * Math.abs(start.clientY - end.clientY)) change();
      start = null;
    });
  }).catch(() => { picker.hidden = true; });
})();
