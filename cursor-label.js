/* Project covers: a "Title - Project" label follows the mouse while it is over a cover.
   The text comes from each cover's data-label, which build.py fills in from that page's title and sub-heading.
   Mouse only (touch screens keep the plain cover). Look: .cursor-label in css/components.css. */
(function () {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var label = document.createElement("div");
  label.className = "cursor-label";
  label.setAttribute("aria-hidden", "true");   // the cover link already says where it goes
  document.body.appendChild(label);
  var x = 0, y = 0, queued = false;

  function place() {
    queued = false;
    var w = label.offsetWidth, h = label.offsetHeight, gap = 16;
    var left = x + gap + w > innerWidth ? x - gap - w : x + gap;   // flip left near the right edge
    var top = y + gap + h > innerHeight ? y - gap - h : y + gap;   // flip up near the bottom
    label.style.transform = "translate(" + left + "px," + top + "px)";
  }
  document.addEventListener("pointermove", function (e) {
    var cover = e.target.closest && e.target.closest(".project-cover[data-label]");
    if (!cover) { label.classList.remove("is-on"); return; }
    if (label.textContent !== cover.dataset.label) label.textContent = cover.dataset.label;
    x = e.clientX; y = e.clientY;
    label.classList.add("is-on");
    if (!queued) { queued = true; requestAnimationFrame(place); }
  }, { passive: true });
  document.addEventListener("pointerleave", function () { label.classList.remove("is-on"); });
  addEventListener("scroll", function () { label.classList.remove("is-on"); }, { passive: true });
})();
