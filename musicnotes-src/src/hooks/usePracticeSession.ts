import { useEffect, useReducer } from "react";
import { checkPracticeAnswer } from "../domain/exercises";
import { generateQuestionForMode, questionSourceMode } from "../domain/mixed";
import type { Settings } from "../domain/music";
import type { NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import { createPracticeState, mixedSourceProfiles, practiceReducer } from "../domain/practice";
import { loadStoredData, saveStoredData } from "../lib/storage";
import { persistImportedBackup, type ParsedBackup } from "../lib/backup";
import type { IntervalNotation } from "../domain/intervals";
import { mistakeSettings } from "../domain/mistakes";
import { localDateKey } from "../domain/progress";

export function usePracticeSession() {
  const [state, dispatch] = useReducer(practiceReducer, undefined, () => {
    const saved = loadStoredData();

    return createPracticeState(
      saved.mode,
      saved.profiles,
      saved.legacyTotal,
      generateQuestionForMode(saved.mode, saved.profiles),
      saved.mistakes,
      saved.progressHistory,
    );
  });

  const settings = state.profiles[state.mode].settings;
  const total = state.profiles[state.mode].total;

  useEffect(() => {
    saveStoredData({
      mode: state.mode,
      profiles: state.profiles,
      legacyTotal: state.legacyTotal,

      ...(state.mistakes.length > 0 ? { mistakes: state.mistakes } : {}),

      ...(Object.keys(state.progressHistory).length > 0
        ? { progressHistory: state.progressHistory }
        : {}),
    });
  }, [
    state.mode,
    state.profiles,
    state.legacyTotal,
    state.mistakes,
    state.progressHistory,
  ]);

  function createQuestion(nextSettings = settings) {
    return generateQuestionForMode(
      state.mode,
      state.profiles,
      nextSettings,
      state.question,
    );
  }

  function nextQuestion() {
    if (state.review) {
      dispatch({ type: "next-review" });
      return;
    }

    dispatch({
      type: "next",
      question: createQuestion(),
    });
  }

  function submitAnswer(
    answer: string,
    octaveNotation: OctaveNotation,
    intervalNotation: IntervalNotation,
    noteNaming: NoteNaming,
  ) {
    const mistake = state.review?.current;

    const question = mistake?.question ?? state.question;

    const questionSettings = mistake
      ? mistakeSettings(mistake)
      : state.profiles[questionSourceMode(state.mode, question)].settings;

    const result = checkPracticeAnswer(
      answer,
      question,
      questionSettings,
      mistake?.octaveNotation ?? octaveNotation,
      intervalNotation,
      noteNaming,
    );

    if (result !== "invalid") {
      dispatch({
        type: "submit",
        date: localDateKey(),
        correct: result === "correct",
        octaveNotation,
      });
    }

    return result;
  }

  function revealAnswer(octaveNotation: OctaveNotation) {
    dispatch({
      type: "submit",
      date: localDateKey(),
      correct: false,
      octaveNotation,
    });
  }

  function startReview() {
    dispatch({ type: "start-review" });
  }

  function stopReview() {
    dispatch({ type: "stop-review" });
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

  function changeMixedSourceSettings(nextSettings: Settings) {
    const profiles = mixedSourceProfiles(state.mode, state.profiles, nextSettings);
    if (!profiles) return;

    dispatch({
      type: "change-mixed-source-settings",
      settings: nextSettings,
      question: generateQuestionForMode("mixed", profiles, settings, state.question),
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

  function clearLegacyStats() {
    dispatch({ type: "clear-legacy-stats" });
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
    changeMixedSourceSettings,
    resetSession,
    resetAll,
    clearLegacyStats,
    restoreBackup,
    startReview,
    stopReview,
  };
}
