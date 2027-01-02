import { DEFAULT_SETTINGS, type PracticeMode, type Settings } from "./music";
import type { PracticeQuestion } from "./exercises";

import {
  emptySession,
  emptyTotal,
  recordResult,
  type SessionStats,
  type TotalStats,
} from "./statistics";

import { enabledMixedModes, questionSourceMode } from "./mixed";
import type { OctaveNotation } from "./octaveNotation";

import {
  createMistake,
  rememberMistake,
  startMistakeReview,
  submitMistakeReview,
  nextMistakeReview,
  type Mistake,
  type MistakeReview,
} from "./mistakes";

import { recordProgress, type ProgressHistory } from "./progress";

export interface ModeProfile {
  settings: Settings;
  total: TotalStats;
}

export type ModeProfiles = Record<PracticeMode, ModeProfile>;

export function createDefaultProfiles(): ModeProfiles {
  const createProfile = (practiceMode: PracticeMode): ModeProfile => ({
    settings: {
      ...DEFAULT_SETTINGS,
      practiceMode,
      mixedModes: [...DEFAULT_SETTINGS.mixedModes],
    },
    total: emptyTotal(),
  });

  return {
    notes: createProfile("notes"),
    intervals: createProfile("intervals"),
    scales: createProfile("scales"),
    modes: createProfile("modes"),
    chords: createProfile("chords"),
    keys: createProfile("keys"),
    solmization: createProfile("solmization"),
    mixed: createProfile("mixed"),
  };
}

/** Update an enabled source profile without switching out of mixed practice. */
export function mixedSourceProfiles(
  mode: PracticeMode,
  profiles: ModeProfiles,
  settings: Settings,
): ModeProfiles | null {
  const source = settings.practiceMode;
  if (mode !== "mixed" || source === "mixed" ||
      !enabledMixedModes(profiles.mixed.settings).includes(source)) return null;

  return {
    ...profiles,
    [source]: { ...profiles[source], settings },
  };
}

export interface PracticeState {
  mode: PracticeMode;
  profiles: ModeProfiles;
  legacyTotal: TotalStats | null;
  question: PracticeQuestion;
  session: SessionStats;
  phase: "asking" | "answered";
  lastCorrect: boolean | null;
  mistakes: Mistake[];
  review: MistakeReview | null;
  progressHistory: ProgressHistory;
}

export type PracticeAction =
  | {
      type: "submit";
      correct: boolean;
      date: string;
      octaveNotation?: OctaveNotation;
    }
  | { type: "start-review" }
  | { type: "stop-review" }
  | { type: "next-review" }
  | { type: "next"; question: PracticeQuestion }
  | {
      type: "change-settings" | "change-mixed-source-settings";
      settings: Settings;
      question: PracticeQuestion;
    }
  | {
      type: "switch-mode";
      mode: PracticeMode;
      question: PracticeQuestion;
    }
  | { type: "reset-session"; question: PracticeQuestion }
  | { type: "reset-all"; question: PracticeQuestion }
  | { type: "set-ear-training"; enabled: boolean }
  | {
      type: "restore-data";
      mode: PracticeMode;
      profiles: ModeProfiles;
      legacyTotal: TotalStats | null;
      question: PracticeQuestion;
      mistakes?: Mistake[];
      progressHistory?: ProgressHistory;
    }
  | { type: "clear-legacy-stats" };

export function createPracticeState(
  mode: PracticeMode,
  profiles: ModeProfiles,
  legacyTotal: TotalStats | null,
  question: PracticeQuestion,
  mistakes: Mistake[] = [],
  progressHistory: ProgressHistory = {},
): PracticeState {
  return {
    mode,
    profiles,
    legacyTotal,
    progressHistory,
    question,
    mistakes,
    review: null,
    session: emptySession(),
    phase: "asking",
    lastCorrect: null,
  };
}

function restart(
  state: PracticeState,
  question: PracticeQuestion,
): PracticeState {
  return {
    ...state,
    question,
    session: emptySession(),
    phase: "asking",
    lastCorrect: null,
  };
}

export function practiceReducer(
  state: PracticeState,
  action: PracticeAction,
): PracticeState {
  if (
    state.review &&
    !["submit", "next-review", "stop-review", "restore-data"].includes(
      action.type,
    )
  ) {
    return state;
  }
  switch (action.type) {
    case "start-review":
      return state.review
        ? state
        : {
            ...state,
            review: startMistakeReview(state.mistakes),
          };

    case "stop-review":
      return {
        ...state,
        review: null,
      };

    case "next-review":
      return state.review
        ? {
            ...state,
            review: nextMistakeReview(state.mistakes, state.review),
          }
        : state;

    case "submit": {
      if (state.review) {
        if (state.review.phase !== "asking") return state;

        return {
          ...state,
          ...submitMistakeReview(state.mistakes, state.review, action.correct),
        };
      }

      // One question may only be scored once.
      if (state.phase !== "asking") return state;

      const current = state.profiles[state.mode];

      const updated = recordResult(
        state.session,
        current.total,
        action.correct,
      );

      const sourceMode = questionSourceMode(state.mode, state.question);

      const mistakes = action.correct
        ? state.mistakes
        : rememberMistake(
            state.mistakes,
            createMistake(
              state.mode,
              state.question,
              state.profiles[sourceMode].settings,
              action.octaveNotation ?? "scientific",
              current.settings.earTraining,
            ),
          );

      return {
        ...state,
        mistakes,
        progressHistory: recordProgress(
          state.progressHistory,
          state.mode,
          action.correct,
          action.date,
        ),
        session: updated.session,
        profiles: {
          ...state.profiles,
          [state.mode]: {
            ...current,
            total: updated.total,
          },
        },
        phase: "answered",
        lastCorrect: action.correct,
      };
    }

    case "next":
      if (state.phase !== "answered") return state;

      return {
        ...state,
        question: action.question,
        phase: "asking",
        lastCorrect: null,
      };

    case "change-mixed-source-settings": {
      const profiles = mixedSourceProfiles(state.mode, state.profiles, action.settings);
      return profiles ? restart({ ...state, profiles }, action.question) : state;
    }

    case "change-settings":
      if (action.settings.practiceMode !== state.mode) {
        return state;
      }

      return restart(
        {
          ...state,
          profiles: {
            ...state.profiles,
            [state.mode]: {
              ...state.profiles[state.mode],
              settings: action.settings,
            },
          },
        },
        action.question,
      );

    case "set-ear-training": {
      const current = state.profiles[state.mode];

      if (current.settings.earTraining === action.enabled) {
        return state;
      }

      return {
        ...state,
        profiles: {
          ...state.profiles,
          [state.mode]: {
            ...current,
            settings: {
              ...current.settings,
              earTraining: action.enabled,
            },
          },
        },
      };
    }

    case "switch-mode":
      return restart({ ...state, mode: action.mode }, action.question);

    case "reset-session":
      return restart(state, action.question);

    case "reset-all": {
      const progressHistory = { ...state.progressHistory };

      delete progressHistory[state.mode];

      return restart(
        {
          ...state,
          progressHistory,
          mistakes: state.mistakes.filter(
            (mistake) => mistake.originMode !== state.mode,
          ),
          profiles: {
            ...state.profiles,
            [state.mode]: {
              ...state.profiles[state.mode],
              total: emptyTotal(),
            },
          },
        },
        action.question,
      );
    }

    case "clear-legacy-stats":
      return state.legacyTotal === null
        ? state
        : { ...state, legacyTotal: null };

    case "restore-data":
      return createPracticeState(
        action.mode,
        action.profiles,
        action.legacyTotal,
        action.question,
        action.mistakes,
        action.progressHistory,
      );
  }
}
