import { describe, expect, it } from "vitest";

import {
  calculateStaffLayout,
  STAFF_HEIGHT,
  STAFF_SCALE,
} from "../src/components/staffLayout";

describe("Responsive staff layout", () => {
  it.each([280, 320, 375, 430, 600, 768])(
    "keeps eight-note scale layout valid at %ipx",
    (width) => {
      const layout = calculateStaffLayout("scale", width);

      expect(layout).not.toBeNull();
      expect(layout!.fitToContainer).toBe(true);
      expect(layout!.rendererWidth).toBeGreaterThanOrEqual(660);
      expect(layout!.logicalWidth).toBe(layout!.rendererWidth);
    },
  );

  it("uses the available space on wide screens", () => {
    const layout = calculateStaffLayout("scale", 920);

    expect(layout).toMatchObject({
      rendererWidth: 920,
      logicalWidth: 920,
      contextScale: 1,
      fitToContainer: true,
    });
  });

  it("retains sufficient drawing space for key signatures", () => {
    const layout = calculateStaffLayout("key-signature", 280);

    expect(layout).toMatchObject({
      rendererWidth: 330,
      contextScale: 1,
      fitToContainer: true,
    });
  });

  it.each(["note", "interval", "chord"] as const)(
    "preserves the original scale for %s",
    (kind) => {
      const layout = calculateStaffLayout(kind, 420);

      expect(layout).toMatchObject({
        rendererWidth: 420,
        contextScale: STAFF_SCALE,
        fitToContainer: false,
      });

      expect(layout!.logicalWidth).toBeCloseTo(420 / STAFF_SCALE);
    },
  );

  it("rejects unavailable or invalid widths", () => {
    expect(calculateStaffLayout("scale", 0)).toBeNull();
    expect(calculateStaffLayout("scale", -5)).toBeNull();
    expect(calculateStaffLayout("scale", Number.NaN)).toBeNull();
  });

  it("retains the original logical staff height", () => {
    expect(STAFF_HEIGHT).toBe(185);
  });
});

describe("Paper staff layout", () => {
  it.each([
    ["note", 330, STAFF_SCALE, false],
    ["interval", 330, STAFF_SCALE, false],
    ["chord", 330, STAFF_SCALE, false],
    ["key-signature", 330, 1, true],
    ["scale", 660, 1, true],
  ] as const)(
    "keeps %s notation independent of the screen width",
    (kind, rendererWidth, contextScale, fitToContainer) => {
      for (const width of [0, 280, 390, 768, 1920]) {
        expect(calculateStaffLayout(kind, width, "paper")).toEqual({
          rendererWidth,
          logicalWidth: rendererWidth / contextScale,
          contextScale,
          fitToContainer,
        });
      }
    },
  );
});
