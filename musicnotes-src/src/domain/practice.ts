import { DEFAULT_SETTINGS, type PracticeMode, type Settings } from "./music";
import type { PracticeQuestion } from "./exercises";

import {
  emptySession,
  emptyTotal,
  recordResult,
  type SessionStats,
  type TotalStats,
} from "./statistics";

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
    mixed: createProfile("mixed"),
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
}

export type PracticeAction =
  | { type: "submit"; correct: boolean }
  | { type: "next"; question: PracticeQuestion }
  | {
      type: "change-settings";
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
    };

export function createPracticeState(
  mode: PracticeMode,
  profiles: ModeProfiles,
  legacyTotal: TotalStats | null,
  question: PracticeQuestion,
): PracticeState {
  return {
    mode,
    profiles,
    legacyTotal,
    question,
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
  switch (action.type) {
    case "submit": {
      // One question may only be scored once.
      if (state.phase !== "asking") return state;

      const current = state.profiles[state.mode];

      const updated = recordResult(
        state.session,
        current.total,
        action.correct,
      );

      return {
        ...state,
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

    case "reset-all":
      return restart(
        {
          ...state,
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

    case "restore-data":
      return createPracticeState(
        action.mode,
        action.profiles,
        action.legacyTotal,
        action.question,
      );
  }
}
