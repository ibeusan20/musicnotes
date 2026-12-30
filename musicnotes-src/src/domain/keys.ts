import {
  selectedClefs,
  type Clef,
  type KeyLevel,
  type Settings,
} from "./music";

import {
  MAJOR_KEYS,
  allowedMajorKeys,
  tonicName,
  tonicAliases,
  normalizeTonalAnswer,
  type MajorKey,
} from "./scales";

import type { AnswerResult } from "./quiz";
import { DEFAULT_NOTE_NAMING, type NoteNaming } from "./noteNaming";

export type KeyQuality = Exclude<KeyLevel, "mixed">;

export interface KeySignatureQuestion {
  keySignature: MajorKey;
  quality: KeyQuality;
  clef: Clef;
}

function allowedQualities(level: KeyLevel): readonly KeyQuality[] {
  return level === "mixed" ? ["major", "minor"] : [level];
}

/**
 * Each key signature belongs to a relative major/minor pair.
 * The question explicitly selects which quality to identify.
 */
export function generateKeySignatureQuestion(
  settings: Settings,
  previous?: KeySignatureQuestion,
): KeySignatureQuestion {
  const clefs = selectedClefs(settings.clef);
  const qualities = allowedQualities(settings.keyLevel);

  const pool = allowedMajorKeys(settings).flatMap((keySignature) =>
    qualities.flatMap((quality) =>
      clefs.map((clef) => ({
        keySignature,
        quality,
        clef,
      })),
    ),
  );

  const candidates = previous
    ? pool.filter(
        (question) =>
          question.keySignature !== previous.keySignature ||
          question.quality !== previous.quality ||
          question.clef !== previous.clef,
      )
    : pool;

  // With zero sharps, zero flats, one quality and one clef,
  // the previous question may be the only available question.
  const choices = candidates.length > 0 ? candidates : pool;

  return choices[Math.floor(Math.random() * choices.length)];
}

function scaleType(question: KeySignatureQuestion) {
  return question.quality === "major" ? "major" : "minor-natural";
}

export function keyAnswerLabel(
  question: KeySignatureQuestion,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): string {
  const tonic = tonicName(question.keySignature, scaleType(question), naming);
  const suffix = question.quality === "major" ? "dur" : "mol";

  return `${tonic}-${suffix}`;
}

function answerAliases(
  question: KeySignatureQuestion,
  naming: NoteNaming,
): string[] {
  const names = tonicAliases(
    question.keySignature,
    scaleType(question),
    naming,
  );
  const suffix = question.quality === "major" ? "dur" : "mol";

  return names
    .flatMap((name) => [
      `${name}-${suffix}`,
      ...(naming !== "croatian" ? [`${name} ${question.quality}`] : []),
    ])
    .map(normalizeTonalAnswer);
}

function createAnswerSet(naming: NoteNaming): ReadonlySet<string> {
  return new Set(
    MAJOR_KEYS.flatMap((keySignature) =>
      (["major", "minor"] as const).flatMap((quality) =>
        answerAliases({ keySignature, quality, clef: "treble" }, naming),
      ),
    ),
  );
}

const VALID_ANSWERS = {
  croatian: createAnswerSet("croatian"),
  international: createAnswerSet("international"),
  solfege: createAnswerSet("solfege"),
};

export function checkKeyAnswer(
  raw: string,
  question: KeySignatureQuestion,
  naming: NoteNaming = DEFAULT_NOTE_NAMING,
): AnswerResult {
  const input = normalizeTonalAnswer(raw);

  if (!VALID_ANSWERS[naming].has(input)) return "invalid";

  return answerAliases(question, naming).includes(input)
    ? "correct"
    : "incorrect";
}
