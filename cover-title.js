/* Home page: while the mouse is over a project cover (or a cover has keyboard focus), the big "Work" heading
   shows that project's title. It goes back to "Work" when the mouse leaves the covers.
   The titles come from each cover's data-title, which build.py fills in from that page's title: setting.
   A long title is shrunk to fit on one line, so the heading never changes height and the covers never move.
   Look: .page-title-swap in css/components.css. */
(function () {
  var h1 = document.querySelector("main > .page-title .page-title-main");
  var covers = document.querySelector("main > .project-covers");
  if (!h1 || !covers) return;
  var original = h1.textContent;
  var swap = document.createElement("span");
  swap.className = "page-title-swap";
  swap.textContent = original;
  h1.textContent = "";
  h1.appendChild(swap);
  h1.classList.add("is-swappable");

  function show(text) {
    if (document.documentElement.classList.contains("has-wheel")) return;   // phones: wheel.js drives the heading
    if (swap.textContent === text) return;
    swap.textContent = text;
    swap.style.fontSize = "";
    var room = h1.clientWidth, need = swap.offsetWidth;
    if (need > room) swap.style.fontSize = Math.floor(parseFloat(getComputedStyle(h1).fontSize) * room / need) + "px";
  }
  function coverTitle(e) {
    var cover = e.target.closest && e.target.closest(".project-cover[data-title]");
    if (cover) show(cover.dataset.title);
  }
  covers.addEventListener("pointerover", coverTitle);
  covers.addEventListener("focusin", coverTitle);
  covers.addEventListener("pointerleave", function () { show(original); });
  covers.addEventListener("focusout", function (e) { if (!covers.contains(e.relatedTarget)) show(original); });
  addEventListener("resize", function () { var t = swap.textContent; swap.textContent = ""; show(t); });
})();
