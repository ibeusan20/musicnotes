import { selectedClefs, type Clef, type Settings } from "./music";
import {
  allowedMajorKeys,
  buildScaleQuestion,
  type MajorKey,
} from "./scales";
import type { KeyQuality } from "./keys";
import type { AnswerResult } from "./quiz";

export const SCALE_DEGREES = [1, 2, 3, 4, 5, 6, 7] as const;
export type ScaleDegree = (typeof SCALE_DEGREES)[number];

export interface SolmizationQuestion {
  keySignature: MajorKey;
  quality: KeyQuality;
  clef: Clef;
  degree: ScaleDegree;
}

// Do-based minor uses lowered 3rd, 6th and 7th syllables.
const SYLLABLES = {
  major: ["do", "re", "mi", "fa", "sol", "la", "si"],
  minor: ["do", "re", "me", "fa", "sol", "le", "te"],
} as const;

export function solmizationAnswer(question: SolmizationQuestion): string {
  return SYLLABLES[question.quality][question.degree - 1];
}

export function checkSolmizationAnswer(
  raw: string,
  question: SolmizationQuestion,
): AnswerResult {
  const input = raw.trim().toLowerCase();
  const normalized = input === "so" ? "sol" : input === "ti" ? "si" : input;
  // A real syllable from either supported scale is a valid attempt.
  const valid = [...SYLLABLES.major, ...SYLLABLES.minor].some(
    (syllable) => syllable === normalized,
  );

  if (!valid) return "invalid";
  return normalized === solmizationAnswer(question) ? "correct" : "incorrect";
}

export function solmizationScale(question: SolmizationQuestion) {
  return buildScaleQuestion(
    question.keySignature,
    question.quality === "major" ? "major" : "minor-natural",
    question.clef,
  );
}

export function generateSolmizationQuestion(
  settings: Settings,
  previous?: SolmizationQuestion,
): SolmizationQuestion {
  const qualities: readonly KeyQuality[] =
    settings.keyLevel === "mixed" ? ["major", "minor"] : [settings.keyLevel];
  const pool = allowedMajorKeys(settings).flatMap((keySignature) =>
    qualities.flatMap((quality) =>
      selectedClefs(settings.clef).flatMap((clef) =>
        SCALE_DEGREES.map((degree) => ({ keySignature, quality, clef, degree })),
      ),
    ),
  );

  const candidates = previous
    ? pool.filter((question) =>
        question.keySignature !== previous.keySignature ||
        question.quality !== previous.quality ||
        question.clef !== previous.clef ||
        question.degree !== previous.degree,
      )
    : pool;

  return candidates[Math.floor(Math.random() * candidates.length)];
}
