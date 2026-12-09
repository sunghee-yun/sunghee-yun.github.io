/* Light / dark / auto theme for both homepages (sunghee-homepages, 2026-12-08).
 *
 * Loaded in <head> right after the dark stylesheet
 *   <link id="theme-dark-css" href="/assets/css/main-dark.css" media="(prefers-color-scheme: dark)">
 * so the right theme is applied before the page is drawn (no white flash).
 *
 * Modes, cycled by the button in the top bar:
 *   auto  - follow the system setting (default; nothing stored)
 *   light - always light
 *   dark  - always dark
 * The visitor's choice is kept in localStorage under "theme" on that device.
 */
(function () {
  var KEY = 'theme';
  var MODES = ['auto', 'light', 'dark'];
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getMode() {
    try {
      var m = localStorage.getItem(KEY);
      return MODES.indexOf(m) >= 0 ? m : 'auto';
    } catch (e) { return 'auto'; }
  }

  function setMode(m) {
    try {
      if (m === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, m);
    } catch (e) { /* private window: the choice lasts for this page only */ }
  }

  function isDark(mode) {
    return mode === 'dark' || (mode === 'auto' && !!(mq && mq.matches));
  }

  function apply(mode) {
    var link = document.getElementById('theme-dark-css');
    if (link) {
      link.media = mode === 'dark' ? 'all'
                 : mode === 'light' ? 'not all'
                 : '(prefers-color-scheme: dark)';
    }
    var dark = isDark(mode);
    var root = document.documentElement;
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.setAttribute('data-theme-mode', mode);
    root.style.colorScheme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#252a34' : '#ffffff');
    updateButton(mode);
  }

  var ICONS = {
    auto: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
    light: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/></g></svg>',
    dark: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" fill="currentColor"/></svg>'
  };
  var LABELS = {
    auto: 'Theme: auto (follows your system). Click for light.',
    light: 'Theme: light. Click for dark.',
    dark: 'Theme: dark. Click for auto (follow your system).'
  };

  function updateButton(mode) {
    var b = document.getElementById('theme-toggle');
    if (!b) return;
    b.innerHTML = ICONS[mode];
    b.title = LABELS[mode];
    b.setAttribute('aria-label', LABELS[mode]);
  }

  function addButton() {
    if (document.getElementById('theme-toggle')) return;
    var nav = document.querySelector('#site-nav') || document.querySelector('.greedy-nav');
    if (!nav) return;
    var b = document.createElement('button');
    b.id = 'theme-toggle';
    b.type = 'button';
    b.className = 'theme-toggle';
    b.addEventListener('click', function () {
      var next = MODES[(MODES.indexOf(getMode()) + 1) % MODES.length];
      setMode(next);
      apply(next);
    });
    // Next to the search button, whose start margin makes room for it (see
    // .theme-toggle in /resource/styles.css), so the theme's menu fitting
    // counts its width. Without a search button, put it after the whole menu
    // (outside the nav) so it still never pushes menu items under the title.
    var search = nav.querySelector('button.search__toggle');
    var wrap = nav.closest('.masthead__inner-wrap');
    if (search) nav.insertBefore(b, search);
    else if (wrap) wrap.appendChild(b);
    else nav.appendChild(b);
    updateButton(getMode());
    // Safety net after the theme's own menu fitting, which can still leave a
    // menu item too many on the live site (items then slide under the title):
    // while the first item spills out of the menu row, move the last one into
    // the ≡ menu. Runs after load and after every resize (the theme re-fits on
    // resize first).
    window.addEventListener('load', function () {
      try { window.dispatchEvent(new Event('resize')); } catch (e) { /* old browser */ }
      refitMenu();
    });
    window.addEventListener('resize', function () { setTimeout(refitMenu, 0); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(refitMenu, 0); });
    // The theme can re-fit the menu again later; check whenever the row changes.
    var row = nav.querySelector('.visible-links');
    if (row && window.ResizeObserver) {
      new ResizeObserver(function () { requestAnimationFrame(refitMenu); }).observe(row);
    }
    [300, 1000, 2500].forEach(function (ms) { setTimeout(refitMenu, ms); });
  }

  function refitMenu() {
    var nav = document.querySelector('nav.greedy-nav');
    if (!nav) return;
    var ul = nav.querySelector('.visible-links');
    var hidden = nav.querySelector('.hidden-links');
    var burger = nav.querySelector('.greedy-nav__toggle');
    if (!ul || !hidden || !burger) return;
    var moved = 0, guard = 30;
    while (guard-- && ul.children.length) {
      var first = ul.children[0].getBoundingClientRect();
      if (first.left >= ul.getBoundingClientRect().left - 1) break;
      hidden.insertBefore(ul.children[ul.children.length - 1], hidden.firstChild);
      burger.classList.remove('hidden');
      moved++;
    }
    if (moved) burger.setAttribute('count', ul.children.length);
  }

  apply(getMode());
  if (mq) {
    var onChange = function () { if (getMode() === 'auto') apply('auto'); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(getMode()); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton);
  else addButton();
})();
