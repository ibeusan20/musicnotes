import type { PracticeQuestion } from "../domain/exercises";

export const STAFF_HEIGHT = 185;
export const STAFF_SCALE = 1.3;

const MIN_SCALE_WIDTH = 660;
const MIN_KEY_SIGNATURE_WIDTH = 330;

export interface StaffLayout {
  rendererWidth: number;
  logicalWidth: number;
  contextScale: number;
  fitToContainer: boolean;
}

/**
 * Calculate the native drawing dimensions.
 *
 * Dense notation is drawn at a safe logical width,
 * then scaled down uniformly by the SVG viewport.
 *
 * Ordinary notes, intervals and chords retain
 * their original VexFlow rendering scale.
 */
export function calculateStaffLayout(
  kind: PracticeQuestion["kind"],
  containerWidth: number,
): StaffLayout | null {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return null;
  }

  const width = Math.floor(containerWidth);

  if (width <= 0) return null;

  const isScale = kind === "scale";
  const isKeySignature = kind === "key-signature";

  const fitToContainer = isScale || isKeySignature;

  const minimumWidth = isScale
    ? MIN_SCALE_WIDTH
    : isKeySignature
      ? MIN_KEY_SIGNATURE_WIDTH
      : 0;

  const rendererWidth = Math.max(width, minimumWidth);
  const contextScale = fitToContainer ? 1 : STAFF_SCALE;

  return {
    rendererWidth,
    logicalWidth: rendererWidth / contextScale,
    contextScale,
    fitToContainer,
  };
}
