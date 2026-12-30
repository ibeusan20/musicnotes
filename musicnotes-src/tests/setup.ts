import { afterEach, beforeEach, vi } from "vitest";

// A reproducible pseudorandom sequence, rather than a constant.
beforeEach(() => {
  let state = 0x9e3779b9;

  vi.spyOn(Math, "random").mockImplementation(() => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});
