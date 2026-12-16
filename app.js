/* ==========================================================
   MEDIA HUB ULTRA - app.js
   Versão 2.2 - Compatível com os cartões premium e logos
   Samsung Smart TV U8600F (Tizen)
   JavaScript puro (ES5)
   ========================================================== */

(function () {
  'use strict';

  /* ---------- Categorias ---------- */

  var CATEGORIES = {
    movies: {
      title: 'Filmes',
      tag: 'PARA ASSISTIR',
      apps: ['lotus', 'youtube', 'samsung', 'globoplay', 'apple']
    },
    series: {
      title: 'Séries',
      tag: 'PARA ASSISTIR',
      apps: ['lotus', 'samsung', 'globoplay', 'apple']
    },
    games: {
      title: 'Jogos',
      tag: 'PARA JOGAR',
      apps: ['xbox', 'geforce', 'boosteroid']
    }
  };

  var PAGES = {
    home: 'Para você',
    explore: 'Explorar',
    movies: 'Filmes',
    series: 'Séries',
    games: 'Jogos',
    apps: 'Aplicativos',
    favorites: 'Favoritos',
    history: 'Histórico',
    settings: 'Configurações'
  };

  var APP_CLASSES = [
    'lotus',
    'youtube',
    'samsung',
    'globoplay',
    'apple',
    'xbox',
    'geforce',
    'boosteroid'
  ];

  var KEY_FAV = 'mhu:favoritos';
  var KEY_HIST = 'mhu:historico';
  var HIST_MAX = 24;

  var KEY = {
    LEFT: 37,
    UP: 38,
    RIGHT: 39,
    DOWN: 40,
    ENTER: 13,
    BACK: 10009,
    ESC: 27,
    BACKSPACE: 8,
    RED: 403,
    F: 70
  };

  /* ---------- Utilitários ---------- */

  var matchFn = Element.prototype.matches ||
    Element.prototype.webkitMatchesSelector ||
    Element.prototype.msMatchesSelector;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call(
      (root || document).querySelectorAll(sel)
    );
  }

  function make(tag, cls, text) {
    var n = document.createElement(tag);

    if (cls) {
      n.className = cls;
    }

    if (text !== undefined && text !== null) {
      n.textContent = text;
    }

    return n;
  }

  function closest(n, sel) {
    while (n && n.nodeType === 1) {
      if (matchFn.call(n, sel)) {
        return n;
      }

      n = n.parentNode;
    }

    return null;
  }

  function clear(n) {
    while (n && n.firstChild) {
      n.removeChild(n.firstChild);
    }
  }

  function isVisible(n) {
    return !!n && (n.offsetWidth > 0 || n.offsetHeight > 0);
  }

  function norm(s) {
    s = String(s || '').toLowerCase();

    if (s.normalize) {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    return s.replace(/^\s+|\s+$/g, '');
  }

  /* ---------- Armazenamento ---------- */

  var storage = (function () {
    try {
      var t = '__mhu_teste__';

      window.localStorage.setItem(t, t);
      window.localStorage.removeItem(t);

      return window.localStorage;
    } catch (e) {
      return null;
    }
  })();

  var state = {
    fav: [],
    hist: []
  };

  function readJSON(key) {
    if (!storage) {
      return null;
    }

    try {
      return JSON.parse(storage.getItem(key));
    } catch (e) {
      return null;
    }
  }

  function saveState() {
    if (!storage) {
      return;
    }

    try {
      storage.setItem(KEY_FAV, JSON.stringify(state.fav));
      storage.setItem(KEY_HIST, JSON.stringify(state.hist));
    } catch (e) {
      /* Continua funcionando em memória */
    }
  }

  /* ---------- Aplicativos ---------- */

  var APP_NODES = {};
  var APP_IDS = [];

  function collectApps() {
    APP_NODES = {};
    APP_IDS = [];

    $$('.app-list .app-card').forEach(function (card) {
      var id = null;
      var i;

      for (i = 0; i < APP_CLASSES.length; i++) {
        if (
          card.classList.contains('logo-' + APP_CLASSES[i]) ||
          card.classList.contains(APP_CLASSES[i])
        ) {
          id = APP_CLASSES[i];
          break;
        }
      }

      if (id && !APP_NODES[id]) {
        APP_NODES[id] = card;
        APP_IDS.push(id);
      }
    });
  }

  function idOf(card) {
    if (!card) {
      return null;
    }

    for (var i = 0; i < APP_CLASSES.length; i++) {
      var id = APP_CLASSES[i];

      if (
        card.classList.contains('logo-' + id) ||
        card.classList.contains(id)
      ) {
        return id;
      }
    }

    return null;
  }

  function appName(id) {
    var card = APP_NODES[id];

    if (!card) {
      return id;
    }

    var spans = card.getElementsByTagName('span');

    return spans.length
      ? spans[spans.length - 1].textContent
      : id;
  }

  function appSearchText(id) {
    return norm(
      appName(id) + ' ' + id + ' ' + APP_NODES[id].textContent
    );
  }

  function cloneApp(id) {
    return APP_NODES[id].cloneNode(true);
  }

  function loadState() {
    var fav = readJSON(KEY_FAV);
    var hist = readJSON(KEY_HIST);
    var i;

    state.fav = [];
    state.hist = [];

    if (fav && fav.length) {
      for (i = 0; i < fav.length; i++) {
        if (
          APP_NODES[fav[i]] &&
          state.fav.indexOf(fav[i]) < 0
        ) {
          state.fav.push(fav[i]);
        }
      }
    }

    if (hist && hist.length) {
      for (
        i = 0;
        i < hist.length && state.hist.length < HIST_MAX;
        i++
      ) {
        if (hist[i] && APP_NODES[hist[i].id]) {
          state.hist.push({
            id: hist[i].id,
            t: Number(hist[i].t) || 0
          });
        }
      }
    }
  }

  /* ---------- Favoritos ---------- */

  function isFav(id) {
    return state.fav.indexOf(id) >= 0;
  }

  function setBadge(card, on) {
    var badge = $('.fav-badge', card);

    if (on && !badge) {
      badge = make('span', 'fav-badge', '\u2605');
      badge.setAttribute('aria-label', 'Favorito');
      card.appendChild(badge);
    } else if (!on && badge) {
      card.removeChild(badge);
    }
  }

  function refreshBadges() {
    $$('.app-card').forEach(function (card) {
      var id = idOf(card);

      if (id) {
        setBadge(card, isFav(id));
      }
    });
  }

  function toggleFav(card) {
    var id = idOf(card);

    if (!id) {
      return;
    }

    var cards = $$('.app-card', view);
    var idx = cards.indexOf(card);
    var i = state.fav.indexOf(id);

    if (i >= 0) {
      state.fav.splice(i, 1);
    } else {
      state.fav.push(id);
    }

    saveState();
    refreshBadges();

    if (current === 'favorites') {
      render('favorites');

      var rest = $$('.app-card', view);

      if (rest.length) {
        focusEl(rest[Math.min(idx, rest.length - 1)]);
      } else {
        focusContent();
      }
    }
  }

  /* ---------- Histórico ---------- */

  function recordHistory(id) {
    if (!id) {
      return;
    }

    var list = [{
      id: id,
      t: new Date().getTime()
    }];

    for (
      var i = 0;
      i < state.hist.length && list.length < HIST_MAX;
      i++
    ) {
      if (state.hist[i].id !== id) {
        list.push(state.hist[i]);
      }
    }

    state.hist = list;
    saveState();

    if (current === 'history') {
      setTimeout(function () {
        if (current === 'history') {
          render('history');
          focusContent();
        }
      }, 80);
    }
  }

  /* ---------- Navegação ---------- */

  var current = 'home';
  var pendingFocus = 'content';

  var hero;
  var appsSection;
  var libSection;
  var view;
  var mainEl;

  function parseHash() {
    var h = window.location.hash || '';

    if (h.indexOf('#/') === 0) {
      var p = h.slice(2);

      if (PAGES.hasOwnProperty(p)) {
        return p;
      }
    }

    return 'home';
  }

  function navigate(page, focusMode) {
    if (!PAGES.hasOwnProperty(page)) {
      page = 'home';
    }

    if (page === current) {
      return;
    }

    pendingFocus = focusMode || 'content';
    window.location.hash = '#/' + page;
  }

  function setDisplay(n, visible) {
    if (n) {
      n.style.display = visible ? '' : 'none';
    }
  }

  function syncNav(page) {
    $$('.navigation .nav-item').forEach(function (b) {
      var on = b.getAttribute('data-page') === page;

      if (on) {
        b.classList.add('active');
        b.setAttribute('aria-current', 'page');
      } else {
        b.classList.remove('active');
        b.removeAttribute('aria-current');
      }
    });
  }

  function show(page) {
    current = page;

    var home = page === 'home';

    setDisplay(hero, home);
    setDisplay(appsSection, home);
    setDisplay(libSection, home);
    setDisplay(view, !home);

    clear(view);

    if (!home) {
      render(page);
    }

    syncNav(page);

    document.title = home
      ? 'MEDIA HUB ULTRA'
      : PAGES[page] + ' - MEDIA HUB ULTRA';

    window.scrollTo(0, 0);

    if (pendingFocus === 'content') {
      focusContent();
    }

    pendingFocus = 'content';
  }

  /* ---------- Renderização ---------- */

  function heading(title, tag) {
    var d = make('div', 'section-heading');

    d.appendChild(make('h2', null, title));
    d.appendChild(make('span', null, tag));

    return d;
  }

  function appGrid(ids) {
    var g = make('div', 'app-list');

    for (var i = 0; i < ids.length; i++) {
      if (APP_NODES[ids[i]]) {
        g.appendChild(cloneApp(ids[i]));
      }
    }

    return g;
  }

  function render(page) {
    clear(view);

    if (page === 'explore') {
      renderExplore();
    } else if (page === 'apps') {
      renderApps();
    } else if (page === 'favorites') {
      renderFavorites();
    } else if (page === 'history') {
      renderHistory();
    } else if (page === 'settings') {
      renderSettings();
    } else if (CATEGORIES[page]) {
      renderCategory(page);
    }

    refreshBadges();
  }

  function renderCategory(page) {
    var cat = CATEGORIES[page];
    var ids = [];

    for (var i = 0; i < cat.apps.length; i++) {
      if (APP_NODES[cat.apps[i]]) {
        ids.push(cat.apps[i]);
      }
    }

    view.appendChild(heading(cat.title, cat.tag));

    view.appendChild(
      make(
        'p',
        'view-message',
        'O MEDIA HUB ainda não tem catálogo próprio de títulos. Aqui estão seus aplicativos para esta categoria.'
      )
    );

    if (ids.length) {
      view.appendChild(appGrid(ids));
    } else {
      view.appendChild(
        make('p', 'view-message', 'Nenhum aplicativo nesta categoria.')
      );
    }
  }

  function renderApps() {
    view.appendChild(
      heading('Aplicativos', APP_IDS.length + ' DISPONÍVEIS')
    );

    view.appendChild(appGrid(APP_IDS));

    view.appendChild(
      make('p', 'hint', favoriteHint())
    );
  }

  function renderFavorites() {
    view.appendChild(
      heading('Favoritos', state.fav.length + ' SALVOS')
    );

    if (state.fav.length) {
      view.appendChild(appGrid(state.fav));

      view.appendChild(
        make(
          'p',
          'hint',
          'Para remover: ' + favoriteHint().toLowerCase()
        )
      );
    } else {
      view.appendChild(
        make(
          'p',
          'view-message',
          'Nenhum favorito ainda. ' + favoriteHint()
        )
      );
    }
  }

  function renderHistory() {
    view.appendChild(
      heading('Histórico', state.hist.length + ' RECENTES')
    );

    if (state.hist.length) {
      var ids = [];

      for (var i = 0; i < state.hist.length; i++) {
        ids.push(state.hist[i].id);
      }

      view.appendChild(
        make('p', 'view-message', 'Do mais recente para o mais antigo.')
      );

      view.appendChild(appGrid(ids));

      view.appendChild(
        actionButton('clear-hist', 'Limpar histórico')
      );
    } else {
      view.appendChild(
        make(
          'p',
          'view-message',
          'Nenhum aplicativo aberto ainda.'
        )
      );
    }
  }

  function renderSettings() {
    view.appendChild(
      heading('Configurações', 'DADOS DO APLICATIVO')
    );

    view.appendChild(
      make(
        'p',
        'view-message',
        storage
          ? 'Favoritos e histórico são salvos neste navegador.'
          : 'Armazenamento local indisponível: favoritos e histórico duram só até fechar a página.'
      )
    );

    view.appendChild(
      make(
        'p',
        'view-message',
        'Favoritos: ' + state.fav.length +
        '  |  Histórico: ' + state.hist.length
      )
    );

    var box = make('div', 'view-actions');

    box.appendChild(
      actionButton('clear-fav', 'Limpar favoritos', true)
    );

    box.appendChild(
      actionButton('clear-hist', 'Limpar histórico', true)
    );

    view.appendChild(box);

    view.appendChild(
      make('p', 'hint', favoriteHint())
    );
  }

  function actionButton(action, label, inline) {
    var b = make('button', 'nav-item', label);

    b.setAttribute('data-action', action);

    if (inline) {
      return b;
    }

    var box = make('div', 'view-actions');
    box.appendChild(b);

    return box;
  }

  function favoriteHint() {
    return 'Para favoritar: tecla vermelha do controle, tecla F ou toque longo no aplicativo.';
  }

  /* ---------- Pesquisa ---------- */

  function renderExplore() {
    view.appendChild(
      heading('Explorar', 'PESQUISAR')
    );

    var box = make('div', 'search-box');
    var input = make('input', 'search-input');

    input.type = 'text';
    input.id = 'search-input';
    input.placeholder = 'Pesquisar aplicativos e categorias';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('aria-label', 'Pesquisar');

    box.appendChild(input);

    var results = make('div', 'search-results');

    view.appendChild(box);
    view.appendChild(results);

    input.addEventListener('input', function () {
      renderResults(results, input.value);
    });

    renderResults(results, '');
  }

  function renderResults(container, query) {
    clear(container);

    var q = norm(query);
    var appIds = [];
    var i;

    for (i = 0; i < APP_IDS.length; i++) {
      if (
        !q ||
        appSearchText(APP_IDS[i]).indexOf(q) >= 0
      ) {
        appIds.push(APP_IDS[i]);
      }
    }

    var cats = $$('#library .library-card').filter(function (c) {
      return !q || norm(c.textContent).indexOf(q) >= 0;
    });

    if (!appIds.length && !cats.length) {
      container.appendChild(
        make(
          'p',
          'view-message',
          'Nenhum resultado para "' + query + '".'
        )
      );

      return;
    }

    if (appIds.length) {
      container.appendChild(
        heading(
          'Aplicativos',
          appIds.length +
          (appIds.length === 1 ? ' ENCONTRADO' : ' ENCONTRADOS')
        )
      );

      container.appendChild(appGrid(appIds));
    }

    if (cats.length) {
      container.appendChild(
        heading(
          'Categorias',
          cats.length +
          (cats.length === 1 ? ' ENCONTRADA' : ' ENCONTRADAS')
        )
      );

      var grid = make('div', 'library-grid');

      for (i = 0; i < cats.length; i++) {
        grid.appendChild(cats[i].cloneNode(true));
      }

      container.appendChild(grid);
    }

    refreshBadges();
  }

  /* ---------- Controle remoto ---------- */

  function focusables() {
    return $$('a[href], button, input').filter(function (n) {
      return !n.disabled && isVisible(n);
    });
  }

  function ensureVisible(n) {
    var r = n.getBoundingClientRect();

    var h = window.innerHeight ||
      document.documentElement.clientHeight;

    var m = h * 0.15;

    if (r.top < m) {
      window.scrollBy(0, r.top - m);
    } else if (r.bottom > h - m) {
      window.scrollBy(0, r.bottom - h + m);
    }
  }

  function focusEl(n) {
    if (!n) {
      return;
    }

    n.focus();
    ensureVisible(n);
  }

  function focusContent() {
    var target = null;

    if (current === 'home') {
      target = $('.primary-button');
    } else {
      var list = $$('a[href], button, input', view);

      for (var i = 0; i < list.length; i++) {
        if (isVisible(list[i])) {
          target = list[i];
          break;
        }
      }
    }

    if (!target) {
      target =
        $('.navigation .nav-item.active') ||
        $('.navigation .nav-item');
    }

    focusEl(target);
  }

  function move(code) {
    var list = focusables();

    if (!list.length) {
      return;
    }

    var cur = document.activeElement;

    if (!cur || list.indexOf(cur) < 0) {
      focusEl(
        $('.navigation .nav-item.active') || list[0]
      );

      return;
    }

    var r = cur.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;

    var horizontal =
      code === KEY.LEFT || code === KEY.RIGHT;

    var best = null;
    var bestScore = Infinity;

    for (var i = 0; i < list.length; i++) {
      var c = list[i];

      if (c === cur) {
        continue;
      }

      var rc = c.getBoundingClientRect();

      var dx = rc.left + rc.width / 2 - cx;
      var dy = rc.top + rc.height / 2 - cy;

      var ok;
      var score;

      if (horizontal) {
        var sameRow =
          Math.abs(dy) <= Math.max(r.height, rc.height) * 0.75;

        ok = sameRow &&
          (code === KEY.RIGHT ? dx > 4 : dx < -4);

        score = Math.abs(dx) + Math.abs(dy) * 2;
      } else {
        ok = code === KEY.DOWN ? dy > 4 : dy < -4;

        score = Math.abs(dy) + Math.abs(dx) * 2;
      }

      if (ok && score < bestScore) {
        best = c;
        bestScore = score;
      }
    }

    if (best) {
      focusEl(best);
    }
  }

  /* ---------- Eventos ---------- */

  function onKeyDown(e) {
    var k = e.keyCode;
    var t = e.target;

    var inInput = !!(t && t.tagName === 'INPUT');

    if (
      k === KEY.LEFT ||
      k === KEY.UP ||
      k === KEY.RIGHT ||
      k === KEY.DOWN
    ) {
      if (
        inInput &&
        (k === KEY.LEFT || k === KEY.RIGHT)
      ) {
        return;
      }

      e.preventDefault();
      move(k);

      return;
    }

    if (
      k === KEY.BACK ||
      k === KEY.ESC ||
      (k === KEY.BACKSPACE && !inInput)
    ) {
      if (current !== 'home') {
        e.preventDefault();
        navigate('home', 'content');
      }

      return;
    }

    if (
      k === KEY.RED ||
      (
        k === KEY.F &&
        !inInput &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      )
    ) {
      var card = closest(
        document.activeElement,
        '.app-card'
      );

      if (card) {
        e.preventDefault();
        toggleFav(card);
      }
    }
  }

  function onClick(e) {
    var card = closest(e.target, '.app-card');

    if (card) {
      recordHistory(idOf(card));
      return;
    }

    var act = closest(e.target, '[data-action]');

    if (act) {
      var a = act.getAttribute('data-action');

      if (a === 'clear-fav') {
        state.fav = [];
      } else if (a === 'clear-hist') {
        state.hist = [];
      }

      saveState();
      refreshBadges();
      render(current);

      var again = $('[data-action="' + a + '"]', view);

      if (again) {
        focusEl(again);
      } else {
        focusContent();
      }

      return;
    }

    var pg = closest(e.target, '[data-page]');

    if (pg) {
      e.preventDefault();

      var keep =
        closest(pg, '.navigation') ||
        closest(pg, '.top-actions');

      navigate(
        pg.getAttribute('data-page'),
        keep ? 'keep' : 'content'
      );
    }
  }

  function onContextMenu(e) {
    var card = closest(e.target, '.app-card');

    if (card) {
      e.preventDefault();
      toggleFav(card);
    }
  }

  function onHashChange() {
    var p = parseHash();

    if (p !== current) {
      show(p);
    }
  }

  function registerTizenKeys() {
    try {
      if (
        window.tizen &&
        window.tizen.tvinputdevice
      ) {
        window.tizen.tvinputdevice.registerKey('ColorF0Red');
      }
    } catch (e) {
      /* Fora do ambiente Tizen */
    }
  }

  /* ---------- Inicialização ---------- */

  function init() {
    mainEl = $('#main-content');
    hero = $('.hero');
    libSection = $('#library');

    var list = $('.app-list');

    appsSection = list ? list.parentNode : null;

    if (!mainEl) {
      return;
    }

    collectApps();
    loadState();

    view = make('section', 'content-section');
    view.id = 'view';
    view.style.display = 'none';

    mainEl.appendChild(view);

    if (appsSection) {
      appsSection.appendChild(
        make('p', 'hint', favoriteHint())
      );
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClick);
    document.addEventListener('contextmenu', onContextMenu);

    window.addEventListener('hashchange', onHashChange);

    registerTizenKeys();
    refreshBadges();

    show(parseHash());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
