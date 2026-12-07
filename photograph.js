/* Photograph page: a tile opens its large photo full screen.
   Prev/next by buttons, arrow keys or swipe; Esc, the close button or a click outside closes;
   focus goes back to the tile of the photo last shown. */
(function () {
  var grid = document.querySelector('.ph-grid');
  var view = document.querySelector('.ph-view');
  if (!grid || !view || !view.showModal) return;   // no <dialog>: tiles stay plain links
  var tiles = [].slice.call(grid.querySelectorAll('.ph-tile'));
  var img = view.querySelector('.ph-view-img');
  var err = view.querySelector('.ph-error');
  var cur = 0, touchX = null, touchY = 0;

  function load(el, a) {                 // srcset first, so the browser picks one size only
    el.sizes = '100vw';
    if (a.dataset.srcset) el.srcset = a.dataset.srcset; else el.removeAttribute('srcset');
    el.src = a.getAttribute('href');
  }
  function show(n) {
    cur = (n + tiles.length) % tiles.length;
    view.classList.remove('is-ready');
    err.hidden = true;
    img.alt = tiles[cur].querySelector('img').alt;
    load(img, tiles[cur]);
    load(new Image(), tiles[(cur + 1) % tiles.length]);   // warm the next one
  }
  img.addEventListener('load', function () { view.classList.add('is-ready'); });
  img.addEventListener('error', function () { if (img.getAttribute('src')) { err.hidden = false; view.classList.add('is-ready'); } });

  grid.addEventListener('click', function (e) {
    var a = e.target.closest('.ph-tile');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    view.showModal();
    show(tiles.indexOf(a));
  });
  view.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b && b.dataset.step) show(cur + +b.dataset.step);
    else if (b || e.target === view) view.close();
  });
  view.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  view.addEventListener('touchstart', function (e) {
    touchX = e.touches.length === 1 ? e.touches[0].clientX : null;
    if (touchX !== null) touchY = e.touches[0].clientY;
  }, { passive: true });
  view.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      e.preventDefault();                // a swipe is not a click-out
      show(cur + (dx < 0 ? 1 : -1));
    }
  });
  view.addEventListener('close', function () {
    img.removeAttribute('srcset');
    img.removeAttribute('src');
    view.classList.remove('is-ready');
    tiles[cur].focus();
  });
})();
