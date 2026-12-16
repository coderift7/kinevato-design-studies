const openings = {
  "daily": {
    "a": "“Ten minutes to the start. What’s missing from my bag?”",
    "b": "“Shoes, towel… and I nearly forgot this.”"
  },
  "detail": {
    "a": "“What’s the first thing you notice about this bottle?”",
    "b": "“Why do I grab it right here?”"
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
