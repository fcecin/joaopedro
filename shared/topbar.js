// Top bar of the game pages.
// Use: <script src="../shared/topbar.js" data-game="garfo"></script> in the body.
// A game does not need this file. Without it, the game page has no bar.
(function () {
  'use strict';

  const GAMES = [
    { id: 'garfo', name: 'Garfo', color: '#5b2bc4' },
    { id: 'capivara', name: 'Capivara', color: '#08705a' },
    { id: 'dinossauro', name: 'Dino', color: '#c2352b' }
  ];

  const script = document.currentScript;
  const current = script.dataset.game;
  const shared = new URL('.', script.src);
  const root = new URL('..', shared);
  // A local file has no directory index, so the links name the page.
  const page = root.protocol === 'file:' ? 'index.html' : '';

  function add(parent, tag, props) {
    const el = Object.assign(document.createElement(tag), props);
    parent.append(el);
    return el;
  }

  add(document.head, 'link', { rel: 'stylesheet', href: new URL('topbar.css', shared).href });
  add(document.head, 'link', { rel: 'icon', href: new URL('icon.svg', shared).href });

  const bar = document.createElement('nav');
  bar.className = 'jp-bar';
  bar.setAttribute('aria-label', 'Jogos do João Pedro');

  const home = add(bar, 'a', { className: 'jp-bar__home', href: new URL(page, root).href });
  home.setAttribute('aria-label', 'Jogos do João Pedro, página inicial');
  add(home, 'img', { src: new URL('icon.svg', shared).href, alt: '' });
  add(home, 'span', { textContent: 'Jogos do João Pedro' });

  const list = add(bar, 'div', { className: 'jp-bar__games' });
  for (const game of GAMES) {
    const here = game.id === current;
    // The current game is not a link. A click on it would restart the game.
    const tab = add(list, here ? 'span' : 'a', { className: 'jp-bar__game', textContent: game.name });
    tab.style.setProperty('--tab', game.color);
    if (here) {
      tab.setAttribute('aria-current', 'page');
      bar.style.setProperty('--jp-color', game.color);
    } else {
      tab.href = new URL(game.id + '/' + page, root).href;
    }
  }

  document.body.classList.add('jp-has-bar');
  document.body.prepend(bar);
})();
