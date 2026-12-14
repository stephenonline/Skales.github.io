/* Home page on phones: the project covers become a wheel (a vertical carousel). The cover in the slot under the
   heading is the selected one: it shows its hover image, the heading shows its title, and tapping it opens the
   project. Tapping another cover rolls it into the slot. On load the wheel starts on the last cover, spins up to
   the first, flies a little past it and rubber-bands back.
   Built from the normal cover grid, which stays as it is on computers and tablets. Look: css/wheel.css.
   Prototype: Stephen personal/Portfolio HTML rebuild/Prototypes (v4, speed 0.80). */
(function () {
  /* ---- the knobs ---- */
  var WHEN = "(max-width: 767px) and (hover: none)";   // phones only
  var HOLD_MS = 350;        // pause on the last cover before the spin
  var SPIN_MS = 1875;       // bottom-to-top spin (the prototype's 1.5 s at 0.80 speed)
  var OVERSHOOT = 0.45;     // how far past the first cover it flies, in covers
  var BOUNCE_MS = 700;      // rubber band settle
  var SLOT_GAP = 40;        // space between the heading and the selected cover, px (room for the fade behind the text)
  var BEHIND_TEXT = 0.45;   // how much of a cover shows at the bottom of the heading (0.45 = black 55% over it)

  var mq = matchMedia(WHEN);
  mq.addEventListener && mq.addEventListener("change", function () { location.reload(); });
  var grid = document.querySelector("main > .project-covers");
  var head = document.querySelector("main > .page-title");
  if (!mq.matches || !grid || !head) return;

  var h1 = head.querySelector(".page-title-main"), subEl = head.querySelector(".page-title-sub");
  var role = head.querySelector(".page-title-role"), logo = document.querySelector(".site-header .logo-wrap");
  function placeRole() {     // job line goes under the logo (pinned, so the header keeps its own layout)
    var hb = logo.parentNode.getBoundingClientRect(), lb = logo.getBoundingClientRect();
    role.style.left = Math.round(lb.left - hb.left) + "px";
    role.style.top = Math.round(lb.bottom - hb.top + 12) + "px";
  }
  if (role && logo) {
    role.insertBefore(document.createTextNode((subEl ? subEl.textContent : "") + " "), role.firstChild);   // "Stephen Sales is currently working as a ..."
    logo.parentNode.appendChild(role); placeRole();
    if (window.ResizeObserver) new ResizeObserver(placeRole).observe(logo);   // again once the logo image has loaded
    else addEventListener("load", placeRole);
  }
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("has-wheel");
  h1.classList.remove("is-swappable");                 // cover-title.js is for mouse hover; the wheel drives the heading here
  h1.textContent = "";
  var titleEl = document.createElement("span");
  h1.appendChild(titleEl);

  /* build the wheel from the cover grid */
  var covers = [].slice.call(grid.querySelectorAll(".project-cover[data-title]")).map(function (a) {
    function img(sel) {
      var i = a.querySelector(sel);
      return i && { src: i.getAttribute("data-src") || i.getAttribute("src"), srcset: i.getAttribute("data-srcset") || "" };
    }
    var title = a.dataset.title, label = a.dataset.label || title;
    return { href: a.getAttribute("href"), title: title, sub: label.slice(title.length + 3),
             img: img(".cover-normal img"), hov: img(".cover-rollover img") };
  });
  var wheel = document.createElement("div"); wheel.className = "wheel";
  wheel.innerHTML = '<div class="wheel-scroller"><ul class="wheel-track"></ul></div>' +
                    '<div class="wheel-slot" aria-hidden="true"><span class="wheel-pointer"></span></div>';
  var scroller = wheel.firstChild, track = scroller.firstChild, slot = wheel.lastChild;
  var links = covers.map(function (c, i) {
    var li = document.createElement("li"), a = document.createElement("a");
    a.href = c.href; a.dataset.i = i;
    [c.img, c.hov].forEach(function (s, n) {
      if (!s) return;
      var im = document.createElement("img");
      im.src = s.src; if (s.srcset) { im.srcset = s.srcset; im.sizes = "100vw"; }
      im.alt = n ? "" : c.title + (c.sub ? " - " + c.sub : ""); im.decoding = "async";
      if (n) { im.className = "hov"; im.loading = "lazy"; }
      a.appendChild(im);
    });
    li.appendChild(a); track.appendChild(li);
    return a;
  });
  document.body.appendChild(wheel);
  if (!links.length) return;

  var pitch = 0, current = -1, intro = null, original = subEl ? subEl.textContent : "";

  function layout() {
    var h = scroller.clientHeight, itemH = links[0].parentNode.offsetHeight;
    var headBottom = head.getBoundingClientRect().bottom;
    var textBottom = (subEl || h1).getBoundingClientRect().bottom;   // bottom of the heading's text
    var top = Math.round(headBottom + SLOT_GAP);                 // where the selected cover sits
    track.style.paddingTop = top + "px";
    track.style.paddingBottom = Math.max(0, h - top - itemH) + "px";
    scroller.style.scrollPaddingTop = top + "px";
    slot.style.top = top + "px"; slot.style.height = itemH + "px";
    pitch = itemH;
    fade(textBottom, top, top + itemH, h);
  }

  /* the fade: one smooth curve from nothing at the top to full strength at the selected cover, passing BEHIND_TEXT
     at the bottom of the heading's text; below the selected cover it eases out to nothing */
  function fade(textBottom, top, bottom, h) {
    var p = Math.max(1, Math.min(8, Math.log(BEHIND_TEXT) / Math.log(Math.min(.98, textBottom / top))));
    var stops = [], i;
    for (i = 0; i <= 12; i++) stops.push("rgb(0 0 0 / " + Math.pow(i / 12, p).toFixed(3) + ") " + (top * i / 12).toFixed(1) + "px");
    for (i = 0; i <= 12; i++) stops.push("rgb(0 0 0 / " + Math.pow(1 - i / 12, 1.6).toFixed(3) + ") " + (bottom + (h - bottom) * i / 12).toFixed(1) + "px");
    var css = "linear-gradient(" + stops.join(", ") + ")";
    scroller.style.webkitMaskImage = css; scroller.style.maskImage = css;
  }

  function fit() {             // shrink a long title until it fits the heading's two lines
    var size = 1; titleEl.style.fontSize = "";
    while (titleEl.offsetHeight > h1.clientHeight + 1 && size > .45) { size -= .04; titleEl.style.fontSize = size + "em"; }
  }

  function select(i) {
    if (i === current) return;
    current = i;
    titleEl.textContent = covers[i].title;
    if (subEl) subEl.textContent = covers[i].sub || original;
    fit();
    links.forEach(function (a, n) { a.setAttribute("aria-current", n === i ? "true" : "false"); });
  }
  function render(pos) { select(Math.max(0, Math.min(links.length - 1, Math.round(pos / pitch)))); }

  var queued = false;
  scroller.addEventListener("scroll", function () {
    if (intro || queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; render(scroller.scrollTop); });
  }, { passive: true });

  /* intro: start on the last cover, spin up to the first, fly a little past it and rubber-band back */
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function playIntro() {
    layout();
    var max = (links.length - 1) * pitch, over = OVERSHOOT * pitch;
    scroller.scrollTop = 0;
    if (reduce) { render(0); return; }
    scroller.classList.add("is-intro");
    var start = performance.now();
    function frame(now) {
      var t = now - start - HOLD_MS, pos;
      if (t < 0) pos = max;
      else if (t < SPIN_MS) pos = max - (max + over) * easeOut(t / SPIN_MS);
      else {
        var s = (t - SPIN_MS) / 1000, w = 2 * Math.PI / (BOUNCE_MS / 1000 * .62);
        pos = -over * Math.exp(-6.5 * s) * Math.cos(w * s);
        if (t > SPIN_MS + BOUNCE_MS) return finish();
      }
      track.style.transform = "translateY(" + (-pos) + "px)";
      render(pos);
      intro = requestAnimationFrame(frame);
    }
    intro = requestAnimationFrame(frame);
  }
  function finish() {
    if (intro) cancelAnimationFrame(intro);
    intro = null;
    track.style.transform = "";
    scroller.classList.remove("is-intro");
    scroller.scrollTop = 0;
    render(0);
  }

  track.addEventListener("click", function (e) {
    var a = e.target.closest("a"); if (!a) return;
    if (intro) { e.preventDefault(); finish(); return; }
    var i = +a.dataset.i;
    if (i !== current) { e.preventDefault(); scroller.scrollTo({ top: i * pitch, behavior: reduce ? "auto" : "smooth" }); }
  });
  scroller.addEventListener("pointerdown", function () { if (intro) finish(); });   // touching skips the intro
  addEventListener("resize", function () { if (!intro) { var i = current; layout(); scroller.scrollTop = i * pitch; } });

  select(links.length - 1);
  playIntro();
})();
