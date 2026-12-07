/* Replaces Adobe Portfolio's runtime: lazy images, lightbox, back-to-top, contact form. */
(function () {
  // ---- lazy images: Portfolio ships a 1px placeholder plus data-src ----
  var lazy = [].slice.call(document.querySelectorAll('img[data-src]'));
  function load(img) {
    if (img.dataset.loaded) return;
    img.dataset.loaded = '1';
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    if (img.dataset.sizes) img.sizes = img.dataset.sizes;
    img.src = img.dataset.src;
    img.addEventListener('load', function () {
      // drop the space-holding padding Portfolio puts on module images
      if (img.classList.contains('e2e-site-project-module-image')) {
        img.style.paddingBottom = ''; img.style.background = ''; img.removeAttribute('height');
      }
      img.classList.add('image-loaded', 'clone-loaded');
      var item = img.closest('.grid__item-container'); if (item) item.classList.add('clone-loaded');
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '600px 0px' });
    lazy.forEach(function (i) { io.observe(i); });
  } else lazy.forEach(load);

  // ---- lightbox: single images (.js-lightbox) and photo-grid items ----
  var items = [];
  document.querySelectorAll('#project-modules .js-lightbox, #project-modules .grid__item-container').forEach(function (el) {
    // use the page's own large web image (up to 3840px), not the ~16 MB original upload
    var inner = el.querySelector('img[data-src]'), tpl = el.querySelector('.clone-full');
    var full = (inner && inner.dataset.src) || (tpl && tpl.dataset.full) || el.dataset.src;
    if (!full) return;
    var n = items.length; items.push(full);
    el.style.cursor = 'zoom-in';
    el.addEventListener('click', function (e) { e.preventDefault(); open(n); });
  });
  var lb, img, cur = 0;
  function build() {
    lb = document.createElement('div');
    lb.className = 'clone-lb';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = '<img alt=""><button class="x" aria-label="Close">&times;</button>' +
      '<button class="prev" aria-label="Previous">&lsaquo;</button><button class="next" aria-label="Next">&rsaquo;</button>';
    document.body.appendChild(lb);
    img = lb.querySelector('img');
    lb.querySelector('.x').onclick = close;
    lb.querySelector('.prev').onclick = function (e) { e.stopPropagation(); open(cur - 1); };
    lb.querySelector('.next').onclick = function (e) { e.stopPropagation(); open(cur + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    if (items.length < 2) lb.classList.add('single');
  }
  function open(n) {
    if (!lb) build();
    cur = (n + items.length) % items.length;
    img.src = items[cur];
    lb.classList.add('open'); document.documentElement.style.overflow = 'hidden';
  }
  function close() { lb.classList.remove('open'); img.removeAttribute('src'); document.documentElement.style.overflow = ''; }
  document.addEventListener('keydown', function (e) {
    if (!lb || !lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') open(cur - 1);
    if (e.key === 'ArrowRight') open(cur + 1);
  });

  // ---- back to top ----
  var top = document.querySelector('.js-back-to-top');
  if (top) {
    var tick = function () { top.classList.toggle('clone-show', window.scrollY > 400); };
    addEventListener('scroll', tick, { passive: true }); tick();
    top.addEventListener('click', function (e) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });
  }
  document.querySelectorAll('.back-to-top a').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });
  });

  // ---- contact form: opens the visitor's email app (no Portfolio server) ----
  var form = document.querySelector('.contact-form');
  if (form) {
    var mail = document.querySelector('a[href^="mailto:"]');
    var to = mail ? mail.getAttribute('href').slice(7) : '';
    var send = function () {
      if (!form.reportValidity()) return;
      var v = function (n) { var f = form.querySelector('[name="' + n + '"]'); return f ? f.value : ''; };
      location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Portfolio enquiry from ' + v('field1')) +
        '&body=' + encodeURIComponent(v('field2') + '\n\n' + v('field1') + ' (' + v('email') + ')');
    };
    form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    var btn = form.querySelector('.js-submit');
    if (btn) { btn.setAttribute('role', 'button'); btn.tabIndex = 0; btn.addEventListener('click', send); }
  }
})();
