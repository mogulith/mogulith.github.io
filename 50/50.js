// Lights up one group of the 50 at a time. The page reads the same without it.
(() => {
  const map = document.getElementById('map');
  const say = map.querySelector('.say');
  const lines = {
    box: say.textContent,
    any: 'Nine of the 24 boxes contain the word “anything”. Six of those nine also show categories or examples under the box.',
    task: 'Only Arena, QuillBot, Adot and Replit show a specific request you could use as it stands. Three more, Lovable, Base44 and OpenEvidence, hint at one as the box types itself.'
  };
  const buttons = [...map.querySelectorAll('button')];
  const show = kind => {
    map.dataset.now = kind;
    say.textContent = lines[kind];
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.show === kind));
    map.querySelectorAll('.cells li').forEach(li => li.classList.toggle('on', li.dataset.k.split(' ').includes(kind)));
  };
  buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.show)));
  show('box');
})();
