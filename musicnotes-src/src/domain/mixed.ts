import {
  EXERCISE_MODES,
  type ExerciseMode,
  type PracticeMode,
  type Settings,
} from "./music";

import { generatePracticeQuestion, type PracticeQuestion } from "./exercises";

import type { ModeProfiles } from "./practice";

/**
 * Resolves the original exercise mode.
 *
 * In mixed practice, the question carries its source mode.
 * In standalone practice, the active mode is the source.
 */
export function questionSourceMode(
  activeMode: PracticeMode,
  question: PracticeQuestion,
): ExerciseMode {
  if (activeMode !== "mixed") {
    return activeMode;
  }

  if (!question.sourceMode) {
    throw new Error("Mixed question is missing its source mode.");
  }

  return question.sourceMode;
}

/** Valid, unique source modes, with the existing all-modes fallback. */
export function enabledMixedModes(
  settings: Settings,
): readonly ExerciseMode[] {
  const enabled = EXERCISE_MODES.filter((mode) =>
    settings.mixedModes.includes(mode),
  );

  return enabled.length > 0 ? enabled : EXERCISE_MODES;
}

/**
 * Selects one enabled exercise mode with equal probability.
 * Existing generators retain responsibility for music theory.
 */
export function generateMixedQuestion(
  settings: Settings,
  profiles: ModeProfiles,
  previous?: PracticeQuestion,
): PracticeQuestion {
  const modes = enabledMixedModes(settings);
  const sourceMode = modes[Math.floor(Math.random() * modes.length)];

  return generateMixedQuestionForMode(sourceMode, profiles, previous);
}

/** Generate a mixed question from a specific source mode. */
export function generateMixedQuestionForMode(
  sourceMode: ExerciseMode,
  profiles: ModeProfiles,
  previous?: PracticeQuestion,
): PracticeQuestion {
  const sourceSettings: Settings = {
    ...profiles[sourceMode].settings,
    practiceMode: sourceMode,
  };

  // Only compare against the previous question when it came
  // from the same source mode.
  const previousFromSameMode =
    previous?.sourceMode === sourceMode ? previous : undefined;

  const question = generatePracticeQuestion(
    sourceSettings,
    previousFromSameMode,
  );

  return {
    ...question,
    sourceMode,
  };
}

/**
 * Common entry point used by the application.
 *
 * Standalone modes keep their existing behavior.
 * Mixed mode selects a source and delegates generation.
 */
export function generateQuestionForMode(
  mode: PracticeMode,
  profiles: ModeProfiles,
  settings: Settings = profiles[mode].settings,
  previous?: PracticeQuestion,
): PracticeQuestion {
  if (mode === "mixed") {
    return generateMixedQuestion(settings, profiles, previous);
  }

  return generatePracticeQuestion(
    {
      ...settings,
      practiceMode: mode,
    },
    previous,
  );
}