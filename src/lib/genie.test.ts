import { describe, expect, it } from "vitest";
import { slice, type Geometry } from "./genie";

const down: Geometry = { x: 700, y: 60, w: 300, h: 200, bx: 900, bw: 100, ty: 46, up: false };
const up: Geometry = { x: 14, y: -210, w: 280, h: 200, bx: 0, bw: 75, ty: 4, up: true };

describe("genie slice", () => {
  it("leaves the open panel exactly where it is", () => {
    for (const g of [down, up]) for (const o of [0, 100, 199]) {
      expect(slice(g, o, 0)).toMatchObject({ top: g.y + o, left: g.x, scale: 1, gone: false });
    }
  });

  it("puts every slice past the button edge when closed", () => {
    for (const o of [0, 100, 199]) {
      expect(slice(down, o, 1).top).toBeLessThanOrEqual(down.ty);
      expect(slice(up, o, 1).top).toBeGreaterThanOrEqual(up.ty);
    }
  });

  it("narrows the end near the button first", () => {
    expect(slice(down, 0, 0.3).scale).toBeLessThan(slice(down, 199, 0.3).scale);
    expect(slice(up, 199, 0.3).scale).toBeLessThan(slice(up, 0, 0.3).scale);
  });
});
