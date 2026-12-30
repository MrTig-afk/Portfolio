// Small client behaviours. Every page works without them (PRD section 5, branch "JS off").
import { isOpen, toggle } from "./genie";
// Booted once per page load (native cross-document view transitions; no client router, so the CSP holds).

declare global { interface Window { va?: (...a: unknown[]) => void } }

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function theme() {
  const root = document.documentElement;
  const isDark = () => root.dataset.theme === "dark" || (!root.dataset.theme && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((b) => {
    b.hidden = false; // shown only when JS can make it work
    b.dataset.mode = isDark() ? "dark" : "light"; // CSS shows the sun in dark mode, the moon in light
    b.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme");
    b.onclick = () => {
      const next = isDark() ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch { /* private mode: choice lasts this page only */ }
      theme();
      root.classList.add("theming"); // colours ease over instead of flashing
      setTimeout(() => root.classList.remove("theming"), 400);
      b.classList.remove("squash");
      void b.offsetWidth; // restart the animation on a quick second press
      b.classList.add("squash");
    };
  });
}

function footerScene() {
  const scene = document.querySelector<HTMLElement>("[data-scene]");
  if (!scene || reduceMotion()) return;
  const sheets = Array.from(scene.querySelectorAll<HTMLElement>(".sheet"));
  const rot = (s: HTMLElement) => parseFloat(getComputedStyle(s).getPropertyValue("--r")) || 0;
  const pull = (e: PointerEvent) => {
    const b = scene.getBoundingClientRect();
    const px = e.clientX - b.left, py = e.clientY - b.top;
    for (const s of sheets) {
      const dx = (px - (s.offsetLeft + s.offsetWidth / 2)) * 0.45;
      const dy = (py - (s.offsetTop + s.offsetHeight / 2)) * 0.45;
      s.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${(rot(s) * 0.3).toFixed(1)}deg)`;
    }
  };
  const settle = () => sheets.forEach((s) => (s.style.transform = "")); // back to the CSS rotation
  scene.addEventListener("pointermove", pull);
  scene.addEventListener("pointerdown", pull);
  scene.addEventListener("pointerleave", settle);
  scene.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") setTimeout(settle, 700); });
}

// Card videos play only while on screen, and never under reduced motion (the poster stays).
function cardVideos() {
  const vids = Array.from(document.querySelectorAll<HTMLVideoElement>("video[data-card]"));
  if (!vids.length || reduceMotion() || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
    }
  }, { threshold: 0.25 });
  vids.forEach((v) => io.observe(v));
}

// Email opens a panel (Gmail or mail app). Without JS the control stays a plain mail link.
function emailPanels() {
  document.querySelectorAll<HTMLElement>("[data-mail]").forEach((button) => {
    const panel = button.closest(".wrap, .dock")?.querySelector<HTMLElement>("[data-mail-panel]");
    if (!panel) return;
    const flip = () => toggle(panel, button, reduceMotion(), () => {
      if (isOpen(panel)) panel.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    });
    button.setAttribute("role", "button");
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", (e) => { e.preventDefault(); flip(); });
    button.addEventListener("keydown", (e) => {
      if (e.repeat && (e.code === "Space" || e.code === "Enter")) e.preventDefault(); // a held key counts once
      else if (e.code === "Space") { e.preventDefault(); button.click(); }
    });
    document.addEventListener("pointerdown", (e) => { // iOS sends no click for a tap on plain text
      const t = e.target as Node;
      if (isOpen(panel) && !panel.contains(t) && !button.contains(t)) flip();
    });
    document.addEventListener("keydown", (e) => {
      if (e.code !== "Escape" || !isOpen(panel)) return;
      button.focus();
      flip();
    });
    const copy = panel.querySelector<HTMLButtonElement>("[data-copy]");
    copy?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(copy.dataset.copy!); } catch { return; } // refused: the address is there to select
      copy.classList.add("on");
      copy.setAttribute("aria-label", "Copied");
      setTimeout(() => { copy.classList.remove("on"); copy.setAttribute("aria-label", "Copy address"); }, 1600);
    });
  });
}

function analytics() {
  document.addEventListener("click", (e) => {
    const el = (e.target as Element).closest<HTMLElement>("[data-event]");
    if (el) window.va?.("event", { name: el.dataset.event });
  });
}

export function boot() {
  theme();
  footerScene();
  cardVideos();
  emailPanels();
  analytics();
}
