// The macOS "genie": a panel bends into the button that opened it. Drawn as thin slices of the panel,
// each moved and narrowed on its own; only transforms change, so it stays smooth.

export interface Geometry {
  x: number; y: number; w: number; h: number; // the open panel
  bx: number; bw: number; // the button's left edge and width
  ty: number; // the button edge the panel goes into
  up: boolean; // the panel sits above the button (phone bar)
}

const ease = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

/** Where one slice of the panel is at progress p (0 = open, 1 = inside the button). */
export function slice(g: Geometry, offset: number, p: number) {
  const far = g.up ? g.y : g.y + g.h;
  const top = g.y + offset - ease((p - 0.2) / 0.8) * (far - g.ty);
  const t = ease((top - g.ty) / (far - g.ty)); // 0 at the button, 1 at the far edge
  const bend = ease(p / 0.5);
  return {
    top,
    left: g.x + (g.bx - g.x) * (1 - t) * bend,
    scale: 1 + (g.bw / g.w - 1) * (1 - t) * bend,
    gone: g.up ? top > g.ty : top < g.ty,
  };
}

const MS = 460;
interface State { p: number; dir: 1 | -1; running: boolean }
const states = new WeakMap<HTMLElement, State>();

export const isOpen = (panel: HTMLElement) => states.get(panel)?.dir === -1;

/** Open or close the panel. A call half way turns it round from where it is. */
export function toggle(panel: HTMLElement, button: HTMLElement, reduce: boolean, done: () => void) {
  const s = states.get(panel) ?? { p: 1, dir: 1, running: false };
  states.set(panel, s);
  s.dir = s.dir === 1 ? -1 : 1;
  button.setAttribute("aria-expanded", String(s.dir === -1));
  if (s.running) return;
  panel.hidden = false;
  if (reduce) { s.p = s.dir === -1 ? 0 : 1; panel.hidden = s.dir === 1; done(); return; }

  s.running = true;
  const host = panel.parentElement!;
  const h = host.getBoundingClientRect(), a = panel.getBoundingClientRect(), b = button.getBoundingClientRect();
  const up = b.top > a.top;
  const g: Geometry = {
    x: a.left - h.left, y: a.top - h.top, w: a.width, h: a.height, bx: b.left - h.left, bw: b.width, up,
    ty: up ? b.top - h.top + 4 : b.bottom - h.top - 4,
  };
  const step = 2; // px per slice: 1 stalls a slow phone while they are built, 4 shows steps on the edge
  const box = document.createElement("div");
  box.className = "slices";
  box.inert = true; // the copies must not take focus
  const rows: HTMLElement[] = [];
  for (let y = 0; y < g.h; y += step) {
    const row = document.createElement("div"), copy = panel.cloneNode(true) as HTMLElement;
    row.style.width = copy.style.width = `${g.w}px`;
    row.style.height = `${Math.min(step + 2, g.h - y)}px`; // slices overlap, so no gaps show while they spread
    copy.style.top = `${-y}px`;
    copy.removeAttribute("role");
    copy.removeAttribute("data-mail-panel");
    row.append(copy);
    box.append(row);
    rows.push(row);
  }
  host.append(box);
  panel.style.visibility = "hidden";
  const draw = () => rows.forEach((row, i) => {
    const at = slice(g, i * step, s.p);
    row.style.opacity = at.gone ? "0" : "1";
    row.style.transform = `translate(${at.left.toFixed(2)}px, ${Math.round(at.top)}px) scaleX(${at.scale.toFixed(4)})`;
  });
  draw();
  let last = 0; // the clock starts at the first frame, after the slices are built
  const tick = (now: number) => {
    s.p += (s.dir * (last ? now - last : 0)) / MS;
    last = now;
    if (s.dir === -1 ? s.p > 0 : s.p < 1) { draw(); requestAnimationFrame(tick); return; }
    s.p = s.dir === -1 ? 0 : 1;
    s.running = false;
    box.remove();
    panel.style.visibility = "";
    panel.hidden = s.dir === 1;
    done();
  };
  requestAnimationFrame(tick);
}
