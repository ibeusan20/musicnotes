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

/**
 * Selects one enabled exercise mode with equal probability.
 * Existing generators retain responsibility for music theory.
 */
export function generateMixedQuestion(
  settings: Settings,
  profiles: ModeProfiles,
  previous?: PracticeQuestion,
): PracticeQuestion {
  // Defensively ignore unsupported values.
  const enabled = EXERCISE_MODES.filter((mode) =>
    settings.mixedModes.includes(mode),
  );

  // Keep the generator functional even with invalid settings.
  const modes = enabled.length > 0 ? enabled : EXERCISE_MODES;

  const sourceMode: ExerciseMode =
    modes[Math.floor(Math.random() * modes.length)];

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
