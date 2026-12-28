import { useEffect, useReducer } from "react";
import { checkPracticeAnswer } from "../domain/exercises";
import { generateQuestionForMode, questionSourceMode } from "../domain/mixed";
import type { Settings } from "../domain/music";
import type { OctaveNotation } from "../domain/octaveNotation";
import { createPracticeState, practiceReducer } from "../domain/practice";
import { loadStoredData, saveStoredData } from "../lib/storage";
import { persistImportedBackup, type ParsedBackup } from "../lib/backup";
import type { IntervalNotation } from "../domain/intervals";

export function usePracticeSession() {
  const [state, dispatch] = useReducer(practiceReducer, undefined, () => {
    const saved = loadStoredData();

    return createPracticeState(
      saved.mode,
      saved.profiles,
      saved.legacyTotal,
      generateQuestionForMode(saved.mode, saved.profiles),
    );
  });

  const settings = state.profiles[state.mode].settings;
  const total = state.profiles[state.mode].total;

  useEffect(() => {
    saveStoredData({
      mode: state.mode,
      profiles: state.profiles,
      legacyTotal: state.legacyTotal,
    });
  }, [state.mode, state.profiles, state.legacyTotal]);

  function createQuestion(nextSettings = settings) {
    return generateQuestionForMode(
      state.mode,
      state.profiles,
      nextSettings,
      state.question,
    );
  }

  function nextQuestion() {
    dispatch({
      type: "next",
      question: createQuestion(),
    });
  }

  function submitAnswer(
    answer: string,
    octaveNotation: OctaveNotation,
    intervalNotation: IntervalNotation,
  ) {
    const sourceMode = questionSourceMode(state.mode, state.question);

    const result = checkPracticeAnswer(
      answer,
      state.question,
      state.profiles[sourceMode].settings,
      octaveNotation,
      intervalNotation,
    );

    if (result !== "invalid") {
      dispatch({
        type: "submit",
        correct: result === "correct",
      });
    }

    return result;
  }

  function revealAnswer() {
    dispatch({ type: "submit", correct: false });
  }

  function toggleEarTraining(enabled: boolean) {
    if (state.mode === "keys") return;

    dispatch({
      type: "set-ear-training",
      enabled,
    });
  }

  function changeSettings(nextSettings: Settings) {
    if (nextSettings.practiceMode !== state.mode) {
      const mode = nextSettings.practiceMode;

      dispatch({
        type: "switch-mode",
        mode,
        question: generateQuestionForMode(mode, state.profiles),
      });

      return;
    }

    dispatch({
      type: "change-settings",
      settings: nextSettings,
      question: createQuestion(nextSettings),
    });
  }

  function resetSession() {
    dispatch({
      type: "reset-session",
      question: createQuestion(),
    });
  }

  function resetAll() {
    dispatch({
      type: "reset-all",
      question: createQuestion(),
    });
  }

  function restoreBackup(backup: ParsedBackup) {
    const question = generateQuestionForMode(
      backup.stored.mode,
      backup.stored.profiles,
    );

    // Do not change React state until validation and persistence succeed.
    persistImportedBackup(backup);

    dispatch({
      type: "restore-data",
      ...backup.stored,
      question,
    });
  }

  return {
    state,
    settings,
    total,
    nextQuestion,
    submitAnswer,
    revealAnswer,
    toggleEarTraining,
    changeSettings,
    resetSession,
    resetAll,
    restoreBackup,
  };
}
