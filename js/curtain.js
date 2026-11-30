// =============================================================================
// The curtain carries the person between the dashboard and the live room. A blue sheet
// sweeps over the old page and stays over the new one until its first content is ready.
// =============================================================================
var Curtain = (() => {
  // =============================================================================
  // The motion curves of the curtain: a smooth start and finish while it sweeps, and a
  // quick close for the circle.
  // =============================================================================
  const EASE_COVER = "cubic-bezier(0.76, 0, 0.24, 1)";
  const EASE_REVEAL = "cubic-bezier(0.22, 0.68, 0, 1)";
  const EASE_CIRCLE = "cubic-bezier(0.025, 0.99, 0.08, 1)";

  // =============================================================================
  // True when the person asked their system for less motion.
  // =============================================================================
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // =============================================================================
  // Where we remember, between pages, that a curtain is on its way.
  // =============================================================================
  const KEY = "cp.curtain";
  let busy = false,
    revealed = false,
    lenis = null;

  // =============================================================================
  // True for the dark live pages (projector and scan).
  // =============================================================================
  const isLiveRoom = (url) =>
    /\/(?:lecturer\/live|student\/scan)\.html$/.test(url.pathname);

  // =============================================================================
  // Finds the curtain sheet on the page, or makes one.
  // =============================================================================
  function sheet() {
    let c = document.querySelector(".curtain");
    if (!c) {
      c = document.createElement("div");
      c.className = "curtain";
      c.setAttribute("aria-hidden", "true");
      c.innerHTML =
        '<span class="curtain-loader"><span class="curtain-copy">Almost there</span><span class="curtain-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="curtain-note">GETTING THE LIVE ROOM READY</span></span>';
      document.body.appendChild(c);
    }
    return c;
  }

  // Keep the playful dots and useful copy inside the existing shaped paper curtain.
  function setMessage(c, message, note) {
    if (!c) return;
    let label = c.querySelector(".curtain-copy");
    if (!label) {
      const loader = document.createElement("span");
      loader.className = "curtain-loader";
      loader.innerHTML =
        '<span class="curtain-copy"></span><span class="curtain-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="curtain-note"></span>';
      c.append(loader);
      label = loader.querySelector(".curtain-copy");
    }
    label.textContent = message;
    const caption = c.querySelector(".curtain-note");
    if (caption) caption.textContent = note;
  }

  // =============================================================================
  // Rounds the sheet's leading edge on the side it comes from.
  // =============================================================================
  const edge = (c, side) => {
    c.classList.toggle("edge-left", side === "left");
    c.classList.toggle("edge-right", side === "right");
  };

  // =============================================================================
  // Plays an animation on the sheet and waits until it ends.
  // =============================================================================
  async function play(c, frames, opts) {
    const a = c.animate(frames, { fill: "forwards", ...opts });
    await a.finished.catch(() => {});
    try {
      a.commitStyles();
    } catch (e) {}
    a.cancel();
  }

  // =============================================================================
  // Leaving a page: the sheet sweeps in and covers it.
  // =============================================================================
  async function cover(dir, color, message, note) {
    const c = sheet();
    c.classList.remove("ink", "blue", "dark");
    c.classList.add(color);
    c.style.clipPath = "";
    c.style.opacity = "";
    c.style.pointerEvents = "auto";
    setMessage(c, message, note);
    if (reduce()) {
      c.style.transform = "translateX(0)";
      return play(c, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 180,
        easing: "ease",
      });
    }
    edge(c, dir === "back" ? "right" : "left");
    await play(
      c,
      [
        { transform: `translateX(${dir === "back" ? -100 : 100}%)` },
        { transform: "translateX(0)" },
      ],
      { duration: 600, easing: EASE_COVER },
    );
  }

  // =============================================================================
  // Arriving on a page: the sheet slides away (into the live room it closes like a
  // camera iris instead).
  // =============================================================================
  async function reveal(o = {}) {
    const c = document.querySelector(".curtain");
    if (!c || revealed) return;
    revealed = true;
    const dir = o.dir || c.dataset.dir || "forward",
      mode = o.mode || c.dataset.mode || "slide";
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    uncovered();
    if (reduce())
      await play(c, [{ opacity: 1 }, { opacity: 0 }], {
        duration: 220,
        easing: "ease",
      });
    else if (mode === "circle") {
      edge(c, "none");
      c.style.transform = "translateX(0)";
      await play(
        c,
        [
          { clipPath: "circle(150vmax at 50% 50%)" },
          { clipPath: "circle(0vmax at 50% 50%)" },
        ],
        { duration: 640, easing: EASE_CIRCLE },
      );
    } else {
      edge(c, dir === "back" ? "left" : "right");
      await play(
        c,
        [
          { transform: "translateX(0)" },
          { transform: `translateX(${dir === "back" ? 100 : -100}%)` },
        ],
        { duration: 600, easing: EASE_REVEAL },
      );
    }
    c.remove();
    busy = false;
    lenis?.start();
  }

  // =============================================================================
  // Goes to another page: covers the old one first, then navigates.
  // =============================================================================
  async function go(href, o = {}) {
    const url = new URL(href, location.href);
    if (!wantsCurtain(url))
      return o.replace
        ? location.replace(url.href)
        : (location.href = url.href);
    if (busy) return;
    busy = true;
    lenis?.stop();
    const dir = o.dir || "forward";
    // The curtain is reserved for crossing the dashboard/live-room boundary. Keep its
    // blue-paper look for every crossing, including stale hand-offs from older builds.
    const color = "blue";
    const entering = isLiveRoom(url);
    const message = entering ? "Almost there" : "Back to your dashboard";
    const note = entering
      ? "GETTING THE LIVE ROOM READY"
      : "RETURNING TO YOUR CLASS";
    try {
      sessionStorage.setItem(
        KEY,
        JSON.stringify({ dir, color, mode: "slide", message, note }),
      );
      sessionStorage.setItem("cp.navdir", dir);
    } catch (e) {}
    await cover(dir, color, message, note);
    o.replace ? location.replace(url.href) : (location.href = url.href);
  }

  // =============================================================================
  // True when this page is one of the dark live pages.
  // =============================================================================
  const dark = () => document.body.classList.contains("dark-screen");

  // =============================================================================
  // Use the curtain only when entering or leaving the projector/check-in live room.
  // Dashboard pages keep their lighter shared-element view transitions.
  // =============================================================================
  const wantsCurtain = (url) =>
    isLiveRoom(url) !== isLiveRoom(new URL(location.href));

  // =============================================================================
  // When the user clicks a normal link that crosses into or out of the live room, run
  // the curtain instead of jumping straight there.
  // =============================================================================
  document.addEventListener("click", (e) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self"))
      return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname))
      return;
    if (url.pathname === location.pathname && url.search === location.search)
      return;
    if (!wantsCurtain(url)) return;
    e.preventDefault();
    go(url.href, {
      dir: a.matches(
        '.back-link, [aria-label="Back"], [aria-label="Cancel"], [data-back]',
      )
        ? "back"
        : "forward",
    });
  });

  addEventListener("pageswap", (e) => {
    try {
      if (sessionStorage.getItem(KEY)) e.viewTransition?.skipTransition();
    } catch (x) {}
  });
  addEventListener("pagereveal", (e) => {
    if (document.querySelector(".curtain")) e.viewTransition?.skipTransition();
  });
  addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem("cp.fromDark", dark() ? "1" : "");
    } catch (x) {}
  });

  // =============================================================================
  // When the user comes back with the Back button, the browser may show the page still
  // covered. Uncover it.
  // =============================================================================
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    busy = false;
    revealed = false;
    const c = document.querySelector(".curtain");
    if (c) {
      c.dataset.dir = "back";
      c.dataset.mode = "slide";
      reveal({ dir: "back", mode: "slide" });
    } else lenis?.start();
  });

  // =============================================================================
  // Tells the page it is now uncovered (so its content can show).
  // =============================================================================
  function uncovered() {
    document.documentElement.classList.add("uncovered");
  }

  // =============================================================================
  // Called by a page when it has drawn its content: the curtain can now leave.
  // =============================================================================
  function ready() {
    if (!document.querySelector(".curtain")) return uncovered();
    reveal();
  }
  function waiting() {
    const c = document.querySelector(".curtain");
    if (!c) return;
    setMessage(
      c,
      "Still getting things ready",
      "YOUR CONNECTION IS TAKING A LITTLE LONGER",
    );
    c.classList.add("curtain-waiting");
  }
  if (!document.querySelector(".curtain")) uncovered();
  // BOOT calls ready() when the destination has its first content or reaches its
  // bounded fallback. Do not uncover on a timer: slow data must not expose an empty page.
  if (typeof BOOT === "object" && BOOT.done) setTimeout(ready, 0);

  // =============================================================================
  // Smooth scrolling with the mouse wheel on the light pages (touch keeps its own
  // scrolling). Pauses while a dialog is open.
  // =============================================================================
  function startLenis() {
    if (
      !window.Lenis ||
      reduce() ||
      document.body.classList.contains("dark-screen")
    )
      return;
    lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
      anchors: true,
      prevent: (node) => {
        if (node.closest?.("dialog, .table-scroll, [data-lenis-prevent]"))
          return true;
        const side = node.closest?.(".split > .side, .split > .side-col");
        return !!side && side.scrollHeight > side.clientHeight + 1;
      },
    });
    let dialogOpen = false,
      n = 0;
    // Moves the smooth scroll one step, every screen refresh.
    const raf = (t) => {
      if (++n % 6 === 0) {
        const open = !!document.querySelector("dialog[open], .pr-overlay");
        if (open !== dialogOpen) {
          dialogOpen = open;
          open ? lenis.stop() : busy || lenis.start();
        }
      }
      lenis.raf(t);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    if (document.querySelector(".curtain")) lenis.stop();
  }
  if (document.readyState === "loading")
    addEventListener("DOMContentLoaded", startLenis);
  else startLenis();

  return {
    go,
    ready,
    waiting,
    // The smooth scroll, so other code can glide the page with the same feel.
    get lenis() {
      return lenis;
    },
  };
})();
