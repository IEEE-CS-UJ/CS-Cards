// If the event changes, also update iteee-cup-iv.ics, both index.html files
// and the sources in tools/, then run tools/make_files.py.
const event = {
  title: "ITEEE Cup IV",
  start: "2026-12-29T07:00:00Z", // 10:00 in Amman (UTC+3)
  end: "2026-12-29T11:00:00Z",   // 14:00 in Amman
  place: "Allouzi Theatre, King Abdullah II School of Information Technology (KASIT), University of Jordan, Amman",
  details: "The fourth ITEEE Cup, organised by the IEEE Computer Society student chapter at the University of Jordan.",
};

const link = (base, params) =>
  base + "?" + Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
const compact = (iso) => iso.replace(/[-:]/g, "");

const outlook = {
  path: "/calendar/action/compose",
  rru: "addevent",
  subject: event.title,
  startdt: event.start,
  enddt: event.end,
  location: event.place,
  body: event.details,
};
const links = {
  google: link("https://calendar.google.com/calendar/render", {
    action: "TEMPLATE",
    text: event.title,
    dates: `${compact(event.start)}/${compact(event.end)}`,
    ctz: "Asia/Amman",
    location: event.place,
    details: event.details,
  }),
  outlook: link("https://outlook.live.com/calendar/0/deeplink/compose", outlook),
  office: link("https://outlook.office.com/calendar/0/deeplink/compose", outlook),
};

const dialog = document.getElementById("calendar");
const choices = document.getElementById("choices");
const choice = (name) => choices.querySelector(`[data-cal="${name}"]`);
for (const [name, url] of Object.entries(links)) choice(name).href = url;

// Put the calendar this device most likely uses first.
const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isApple = isIOS || /Macintosh/.test(ua);
if (!isApple) {
  choices.prepend(choice("google").parentElement);
  choice("apple").parentElement.remove(); // the downloadable file covers it
}
// Browsers built into other iPhone apps often can't hand the event to Calendar.
// Real iPhone browsers always say "Safari/"; the built-in ones usually don't.
const inApp = isIOS && (!/Safari\//.test(ua) || /Instagram|FBAN|FBAV|Line\//.test(ua));
document.getElementById("hint").hidden = !inApp;
if (isIOS) choice("file").parentElement.remove(); // same file as Apple Calendar

// On iPhone and iPad the button is a plain link to the event, which opens Apple's
// own "Add to Calendar" screen in one tap. The menu moves to "Other calendars".
const oneTap = isIOS && !inApp;

// Without dialog support the button stays a plain link to the calendar file.
if (typeof dialog.showModal === "function") {
  for (const other of document.querySelectorAll("[data-other]")) other.hidden = !oneTap;
  for (const button of document.querySelectorAll(oneTap ? "[data-other]" : "[data-add]")) {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      dialog.showModal();
    });
  }
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest("a")) dialog.close();
  });
}

// Countdown, then a short note during and after the event
const show = (id, on) => { document.getElementById(id).hidden = !on; };
function count() {
  const now = Date.now(), start = Date.parse(event.start), end = Date.parse(event.end);
  show("countdown", now < start);
  show("now", now >= start && now < end);
  show("ended", now >= end);
  if (now >= end) return;
  const minutes = Math.ceil((start - now) / 60000);
  const values = { days: Math.floor(minutes / 1440), hours: Math.floor(minutes / 60) % 24, minutes: minutes % 60 };
  for (const [unit, value] of Object.entries(values)) document.querySelector(`[data-unit="${unit}"]`).textContent = value;
  setTimeout(count, 1000);
}
count();

// Scrolling tears the stub off the ticket and lights up each detail as it is reached.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const ticket = document.querySelector(".ticket");
  const parts = document.querySelectorAll(".section h2, .row, .message p");
  const clamp = (n) => Math.min(1, Math.max(0, n));
  let waiting = false;
  const follow = () => {
    waiting = false;
    const view = innerHeight;
    const tops = [...parts].map((el) => el.getBoundingClientRect().top);
    ticket.style.setProperty("--tear", clamp(scrollY / (view * 0.55)).toFixed(3));
    parts.forEach((el, i) => el.style.setProperty("--seen", clamp((view * 0.95 - tops[i]) / (view * 0.3)).toFixed(3)));
  };
  const ask = () => {
    if (!waiting) requestAnimationFrame(follow);
    waiting = true;
  };
  document.documentElement.classList.add("follow");
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  follow();
}
