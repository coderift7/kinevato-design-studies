const openings = {
  "daily": {
    "a": "„Noch zehn Minuten bis zum Start. Was fehlt in meiner Tasche?“",
    "b": "„Schuhe, Handtuch … und das hier hätte ich fast vergessen.“"
  },
  "detail": {
    "a": "„Was fällt dir an der Flasche zuerst auf?“",
    "b": "„Warum greife ich ausgerechnet hier hin?“"
  }
};

document.querySelectorAll('[data-concept]').forEach(button => {
  button.addEventListener('click', () => {
    const {concept, variant} = button.dataset;
    const scene = button.closest('article');
    scene.classList.toggle('cut-b', variant === 'b');
    scene.querySelector('.take b').textContent = (concept === 'daily' ? '01 / ' : '02 / ') + variant.toUpperCase();
    document.querySelectorAll(`[data-concept="${concept}"]`).forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.getElementById(`${concept}-opening`).textContent = openings[concept][variant];
  });
});
