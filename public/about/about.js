// One scroll, one section. Touch screens do this natively with scroll snapping
// (see about.css); here it is for mouse wheels, trackpads, keys and the V.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const shots = [...document.querySelectorAll(".shot")];
const mouse = matchMedia("(pointer: fine) and (min-height: 30rem)");
const paging = () => mouse.matches && document.documentElement.classList.contains("hall-on");

const stops = () => [
  ...shots.map((s) => s.offsetTop),
  document.documentElement.scrollHeight - innerHeight, // footer
];
let gliding = 0, restedAt = 0;
function go(direction) {
  const all = stops();
  const to = direction > 0 ? all.find((y) => y > scrollY + 3) : all.findLast((y) => y < scrollY - 3);
  if (to === undefined) return;
  if (calm) return scrollTo(0, to);
  if (!mouse.matches) return scrollTo({ top: to, behavior: "smooth" });
  const from = scrollY, began = performance.now();
  const time = Math.abs(to - from) < innerHeight / 2 ? 500 : 1000;
  cancelAnimationFrame(gliding);
  gliding = requestAnimationFrame(function step(now) {
    const t = Math.min(1, Math.max(0, (now - began) / time));
    scrollTo(0, from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2));
    gliding = t < 1 ? requestAnimationFrame(step) : 0;
    if (!gliding) restedAt = now;
  });
}

for (const shot of shots.slice(0, -1)) {
  const next = document.createElement("button");
  next.className = "next";
  next.type = "button";
  next.dataset.next = "";
  next.setAttribute("aria-label", document.body.dataset.next);
  shot.append(next);
}
for (const button of document.querySelectorAll("[data-next]")) button.addEventListener("click", () => gliding || go(1));

let lastWheel = 0, lastSize = 0;
addEventListener("wheel", (e) => {
  if (e.ctrlKey || !paging()) return; // ctrl + wheel is browser zoom
  e.preventDefault();
  const now = performance.now(), size = Math.abs(e.deltaY);
  // A trackpad keeps sending shrinking events after the fingers lift: ignore those
  const deliberate = now - lastWheel > 150 || (size >= 30 && size >= lastSize);
  lastWheel = now;
  lastSize = size;
  if (size && deliberate && !gliding && now - restedAt > 250) go(Math.sign(e.deltaY));
}, { passive: false });

addEventListener("keydown", (e) => {
  if (!paging() || e.ctrlKey || e.metaKey || e.altKey) return;
  const onControl = e.target.closest?.("a, button");
  const direction = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]
    ?? (e.key === " " && !onControl ? (e.shiftKey ? -1 : 1) : 0);
  if (!direction) return;
  e.preventDefault();
  if (!gliding) go(direction);
});
addEventListener("pointerdown", (e) => { // let go if someone grabs the scrollbar
  if (gliding && e.target === document.documentElement) {
    cancelAnimationFrame(gliding);
    gliding = 0;
  }
});
