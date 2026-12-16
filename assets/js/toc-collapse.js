(function () {
  // Collapsible table of contents, kept in step with the page.
  //
  // Every TOC item that has sub-items gets an arrow. The matching heading on
  // the page gets the same arrow, and everything under that heading (up to
  // the next heading of the same or a higher level) folds with it. Opening or
  // closing either arrow opens or closes both. Following a link to something
  // inside a closed section opens that section first.

  // Pages may also opt individual headings into folding without sub-items.
  var folds = (document.currentScript && document.currentScript.dataset.foldClosed) || '';
  var closed = new Set(folds.split(/\s+/).filter(Boolean));

  var startOpen = new Set(((document.currentScript && document.currentScript.dataset.foldOpen) || '').split(/\s+/).filter(Boolean));

  // Inject the CSS once
  var style = document.createElement('style');
  style.textContent = [
    '.toc-collapsible {',
    '  overflow: hidden;',
    '  max-height: 0;',
    '  transition: max-height 0.28s cubic-bezier(0.4, 0, 0.2, 1),',
    '              opacity   0.22s ease;',
    '  opacity: 0;',
    '}',
    '.toc-collapsible.toc-open {',
    '  max-height: 1200px;',     /* big enough to fit any subtree */
    '  opacity: 1;',
    '}',
    '.toc-arrow {',
    '  cursor: pointer;',
    '  user-select: none;',
    '  display: inline-block;',
    '  font-size: 0.90em;',
    '  padding-left: 4px;',
    '  opacity: 0.60;',
    '  transition: transform 0.22s cubic-bezier(0.4, 0, 0.2, 1),',
    '              opacity   0.15s ease;',
    '  transform-origin: center center;',
    '}',
    '.toc-arrow.toc-arrow-open {',
    '  transform: rotate(90deg);',
    '  opacity: 0.75;',
    '}',
    '.toc-arrow:hover {',
    '  opacity: 1 !important;',
    '}',
    '.toc-arrow.sec-arrow {',
    '  font-size: 0.55em;',
    '  padding-left: 8px;',
    '  vertical-align: middle;',
    '}',
    '.sec-body.sec-closed {',
    '  display: none;',
    '}',
  ].join('\n');
  document.head.appendChild(style);

  function headingLevel(el) {
    var m = /^H([1-6])$/.exec(el.tagName);
    return m ? +m[1] : 0;
  }

  // Move everything after the heading, up to the next heading of the same or
  // a higher level, into one wrapper that can be hidden.
  function wrapSection(h) {
    var level = headingLevel(h);
    var body = document.createElement('div');
    body.className = 'sec-body';
    var n = h.nextSibling;
    while (n) {
      var lv = n.nodeType === 1 ? headingLevel(n) : 0;
      if (lv && lv <= level) break;
      var next = n.nextSibling;
      body.appendChild(n);
      n = next;
    }
    h.parentNode.insertBefore(body, h.nextSibling);
    return body;
  }

  function initTocCollapse() {
    var tocMenu = document.querySelector('.toc__menu');
    if (!tocMenu) return;

    var sections = {};   // heading id -> {open, set(open)}

    tocMenu.querySelectorAll('li').forEach(function (li) {
      // find direct child <ul>
      var childUl = null;
      for (var i = 0; i < li.children.length; i++) {
        if (li.children[i].tagName === 'UL') { childUl = li.children[i]; break; }
      }


      var link = li.querySelector('a');
      if (!link) return;
      var id = decodeURIComponent((link.getAttribute('href') || '').replace(/^#/, ''));
      var toggleHeading = closed.has(id) || startOpen.has(id);
      if (!childUl && !toggleHeading) return;

      // mark the ul for animation
      if (childUl) childUl.classList.add('toc-collapsible');

      // add the arrow ▶ in the TOC
      var arrow = document.createElement('span');
      arrow.className = 'toc-arrow';
      arrow.textContent = '▶';
      link.appendChild(arrow);
      var arrows = [arrow];

      // the same arrow on the page heading, and its section to fold
      var heading = id && document.getElementById(id);
      var body = null;
      if (heading && headingLevel(heading)) {
        body = wrapSection(heading);
        if (toggleHeading) {
          body.id = id + '-content';
          heading.style.cursor = 'pointer';
          heading.addEventListener('click', function (e) {
            if (!e.target.closest('a, .sec-arrow')) sec.set(!sec.open);
          });
        }
        var pageArrow = document.createElement('span');
        pageArrow.className = 'toc-arrow sec-arrow';
        pageArrow.textContent = '▶';
        pageArrow.title = 'Show or hide';
        var anchor = heading.querySelector('.header-link');
        heading.insertBefore(pageArrow, anchor);
        arrows.push(pageArrow);
        if (toggleHeading) {
          pageArrow.setAttribute('role', 'button');
          pageArrow.tabIndex = 0;
          pageArrow.setAttribute('aria-label', 'Toggle ' + link.textContent.replace(/▶$/, '').trim());
          pageArrow.setAttribute('aria-controls', body.id);
          pageArrow.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!e.repeat) sec.set(!sec.open);
            }
          });
        }
      }

      var sec = { open: false, heading: heading, body: body };
      sec.set = function (open) {
        sec.open = open;
        if (toggleHeading && body) {
          link.setAttribute('aria-expanded', String(open));
          pageArrow.setAttribute('aria-expanded', String(open));
        }
        li.dataset.tocOpen = open ? 'true' : 'false';
        if (childUl) childUl.classList.toggle('toc-open', open);
        arrows.forEach(function (a) { a.classList.toggle('toc-arrow-open', open); });
        if (body) body.classList.toggle('sec-closed', !open);
      };
      if (id) sections[id] = sec;

      arrows.forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          sec.set(!sec.open);
        });
      });

      sec.set(false);
    });

    // Open every closed section that holds the target, and the target's own
    // section when it is one, so a jump never lands on hidden content.
    function reveal(id) {
      var target = id && document.getElementById(id);
      if (!target) return;
      if (sections[id]) sections[id].set(true);
      Object.keys(sections).forEach(function (key) {
        var s = sections[key];
        if (s.body && s.body.contains(target)) s.set(true);
      });
    }

    // Runs before the theme's smooth scroll, so the target is visible first.
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.target.classList.contains('toc-arrow')) return;
      reveal(decodeURIComponent(a.getAttribute('href').slice(1)));
    }, true);
    window.addEventListener('hashchange', function () {
      reveal(decodeURIComponent(location.hash.slice(1)));
    });

    // On load the top-level sections open unless explicitly listed, and
    // every year under them is closed, on the page and in the table of
    // contents alike.
    tocMenu.querySelectorAll(':scope > li[data-toc-open]').forEach(function (li) {
      var link = li.querySelector('a');
      var id = link && decodeURIComponent((link.getAttribute('href') || '').replace(/^#/, ''));
      if (sections[id] && !closed.has(id)) sections[id].set(true);
    });

    // Arrived with an address like /#sem-2024-jun: open it and go there.
    if (location.hash) {
      var id = decodeURIComponent(location.hash.slice(1));
      reveal(id);
      var t = document.getElementById(id);
      if (t) t.scrollIntoView();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTocCollapse);
  } else {
    initTocCollapse();
  }
})();
