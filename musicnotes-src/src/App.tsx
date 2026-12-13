import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
} from "react";

import MusicStaff from "./components/MusicStaff";
import Scoreboard from "./components/Scoreboard";
import SettingsPanel from "./components/SettingsPanel";
import type { Clef, PracticeMode, Settings } from "./domain/music";

import {
  practiceAnswerLabel,
  checkPracticeAnswer,
  practiceQuestionClef,
} from "./domain/exercises";

import { generateQuestionForMode, questionSourceMode } from "./domain/mixed";

import { INTERVALS } from "./domain/intervals";
import { createPracticeState, practiceReducer } from "./domain/practice";
import { loadStoredData, saveStoredData } from "./lib/storage";
import { playEvents, stopPlayback } from "./lib/audio";
import { practicePlaybackEvents } from "./domain/playback";
import ChordSymbol from "./components/ChordSymbol";

import {
  loadUiPreferences,
  resolveTheme,
  saveUiPreferences,
  type ThemeSetting,
} from "./lib/uiPreferences";

import {
  translations,
  type Language,
  type Translate,
  type TranslationKey,
} from "./i18n/translations";

import { version } from "../package.json";
import "./App.css";
import { PRACTICE_COPY } from "./i18n/practicecopy";

import ExamPanel from "./components/ExamPanel";
import ExamResults from "./components/ExamResults";

import {
  startExamSession,
  submitExamAnswer,
  type ExamLength,
  type ExamSession,
} from "./domain/exam";

import BackupPanel from "./components/BackupPanel";
import { persistImportedBackup, type ParsedBackup } from "./lib/backup";
import PaperExamView from "./components/PaperExamView";
import { createPaperExam, type PaperExam } from "./domain/paperExam";
import type { OctaveNotation } from "./domain/octaveNotation";

const CLEF_LABELS: Record<Clef, TranslationKey> = {
  treble: "clefTreble",
  bass: "clefBass",
  alto: "clefAlto",
  tenor: "clefTenor",
};

export default function App() {
  const [state, dispatch] = useReducer(practiceReducer, undefined, () => {
    const saved = loadStoredData();

    return createPracticeState(
      saved.mode,
      saved.profiles,
      saved.legacyTotal,
      generateQuestionForMode(saved.mode, saved.profiles),
    );
  });

  const [exam, setExam] = useState<ExamSession | null>(null);

  const [paperExam, setPaperExam] = useState<PaperExam | null>(null);

  const settings = state.profiles[state.mode].settings;

  const isExamActive = exam !== null && exam.current !== null;
  const isExamFinished = exam !== null && exam.current === null;

  const question = exam?.current ?? state.question;

  const questionMode = questionSourceMode(
    isExamActive ? exam.mode : state.mode,
    question,
  );

  const questionSettings = (isExamActive ? exam.profiles : state.profiles)[
    questionMode
  ].settings;

  const copy = PRACTICE_COPY[questionMode];
  const total = state.profiles[state.mode].total;

  const [ui, setUi] = useState(loadUiPreferences);
  const [answer, setAnswer] = useState("");

  const [inputError, setInputError] = useState<
    | "invalidLetter"
    | "invalidOctave"
    | "invalidOctaveTraditional"
    | "invalidInterval"
    | "invalidScale"
    | "invalidChord"
    | "invalidKey"
    | null
  >(null);

  const [audioError, setAudioError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const t: Translate = (key) => translations[ui.language][key];
  const activeOctaveNotation = exam?.octaveNotation ?? ui.octaveNotation;

  const notationHint =
    questionMode !== "chords"
      ? t(copy.hint)
      : questionSettings.chordLevel === "sevenths"
        ? t("chordHint")
        : questionSettings.chordLevel === "all"
          ? `${t("chordTriadHint")} ${t("chordHint")}`
          : t("chordTriadHint");

  const isAnswered = !isExamActive && state.phase === "answered";

  const correctAnswer = practiceAnswerLabel(
    question,
    questionSettings,
    activeOctaveNotation,
  );

  const questionTitle =
    question.kind === "key-signature"
      ? t(
          question.value.quality === "major"
            ? "keyQuestionMajor"
            : "keyQuestionMinor",
        )
      : t(copy.question);

  const displayedAnswer =
    state.question.kind === "chord" ? (
      <ChordSymbol code={correctAnswer} />
    ) : (
      correctAnswer
    );

  const intervalDetails =
    state.question.kind === "interval"
      ? INTERVALS.find((item) => item.code === correctAnswer)
      : undefined;

  const currentClef = practiceQuestionClef(question);
  const clefName = t(CLEF_LABELS[currentClef]);
  const canPlay = !isExamFinished && question.kind !== "key-signature";
  const isNotationHidden = settings.earTraining && canPlay && !isAnswered;
  const playCurrentQuestion = useCallback(() => {
    const events = practicePlaybackEvents(question);

    if (events.length === 0) return;

    const preserveOctave =
      settings.earTraining &&
      question.kind === "note" &&
      questionSettings.answerMode === "letter-octave";

    setAudioError(false);

    void playEvents(events, { preserveOctave }).catch(() => {
      setAudioError(true);
    });
  }, [question, settings.earTraining, questionSettings.answerMode]);

  // Persist quiz settings and all-time statistics.
  useEffect(() => {
    saveStoredData({
      mode: state.mode,
      profiles: state.profiles,
      legacyTotal: state.legacyTotal,
    });
  }, [state.mode, state.profiles, state.legacyTotal]);

  // Persist UI settings and update document language.
  useEffect(() => {
    saveUiPreferences(ui);

    document.documentElement.lang = ui.language;
    document.title = translations[ui.language].documentTitle;
  }, [ui]);

  // Apply the selected theme and follow OS changes.
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const theme = resolveTheme(ui.theme, media.matches);

      document.documentElement.dataset.theme = theme;

      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", theme === "dark" ? "#0b1220" : "#f5f7fb");
    };

    applyTheme();

    media.addEventListener("change", applyTheme);

    return () => {
      media.removeEventListener("change", applyTheme);
    };
  }, [ui.theme]);

  // Focus the input.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [question]);

  // P plays the exercise when the user is not typing.

  useEffect(() => {
    if (!canPlay) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== "p" ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }

      const target = event.target;

      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [contenteditable="true"]'));

      // Preserve P in answers (P53, Pov7...).
      // After submitting, P plays even if the input remains focused.
      // Alt+P always plays.
      if (isTyping && !isAnswered && !event.altKey) {
        return;
      }

      event.preventDefault();
      playCurrentQuestion();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [canPlay, isAnswered, playCurrentQuestion]);

  // Stop audio when the component unmounts.
  useEffect(() => {
    return () => stopPlayback();
  }, []);

  function clearInput() {
    stopPlayback();
    setAnswer("");
    setInputError(null);
    setAudioError(false);
  }

  function startExam(length: ExamLength) {
    clearInput();

    setExam(
      startExamSession(state.mode, state.profiles, length, ui.octaveNotation),
    );
  }

  function preparePaperExam(length: ExamLength) {
    if (exam !== null) return;

    const paper = createPaperExam(
      state.mode,
      state.profiles,
      length,
      ui.octaveNotation,
    );

    stopPlayback();
    setPaperExam(paper);
  }

  function closePaperExam() {
    setPaperExam(null);
  }

  function cancelExam() {
    if (exam?.current && !window.confirm(t("examCancelConfirm"))) {
      return;
    }

    clearInput();
    setExam(null);
  }

  function restartExam() {
    if (!exam) return;

    clearInput();

    setExam(
      startExamSession(
        exam.mode,
        exam.profiles,
        exam.length,
        exam.octaveNotation,
      ),
    );
  }

  function createQuestion(
    mode: PracticeMode,
    nextSettings: Settings,
    previous?: typeof state.question,
  ) {
    return generateQuestionForMode(
      mode,
      state.profiles,
      nextSettings,
      previous,
    );
  }

  function nextQuestion() {
    const question = createQuestion(state.mode, settings, state.question);
    clearInput();

    dispatch({
      type: "next",
      question,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (exam !== null) {
      if (!exam.current) return;

      const submission = submitExamAnswer(exam, answer);

      if (submission.result === "invalid") {
        setInputError(
          question.kind === "note" &&
            questionSettings.answerMode === "letter-octave"
            ? activeOctaveNotation === "traditional"
              ? "invalidOctaveTraditional"
              : "invalidOctave"
            : copy.invalid,
        );

        return;
      }

      clearInput();
      setExam(submission.session);
      return;
    }

    if (isAnswered) {
      nextQuestion();
      return;
    }

    const result = checkPracticeAnswer(
      answer,
      state.question,
      questionSettings,
      activeOctaveNotation,
    );

    if (result === "invalid") {
      setInputError(
        state.question.kind === "note" &&
          questionSettings.answerMode === "letter-octave"
          ? activeOctaveNotation === "traditional"
            ? "invalidOctaveTraditional"
            : "invalidOctave"
          : copy.invalid,
      );

      return;
    }

    dispatch({
      type: "submit",
      correct: result === "correct",
    });
    setInputError(null);
  }

  function handleEarTrainingToggle(enabled: boolean) {
    if (exam !== null) return;
    if (state.mode === "keys") return;

    dispatch({
      type: "set-ear-training",
      enabled,
    });
  }

  function handleBackupImport(backup: ParsedBackup) {
    if (exam !== null) {
      throw new Error("Cannot import during an exam.");
    }

    // Generate a new question from the imported profiles.
    const nextQuestion = generateQuestionForMode(
      backup.stored.mode,
      backup.stored.profiles,
    );

    // Persist validated data before updating the interface.
    persistImportedBackup(backup);

    clearInput();

    dispatch({
      type: "restore-data",
      mode: backup.stored.mode,
      profiles: backup.stored.profiles,
      legacyTotal: backup.stored.legacyTotal,
      question: nextQuestion,
    });

    setUi(backup.ui);
  }

  function handleSettingsChange(nextSettings: Settings) {
    if (exam !== null) return;
    clearInput();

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
      question: createQuestion(state.mode, nextSettings, state.question),
    });
  }

  function resetSession() {
    clearInput();

    dispatch({
      type: "reset-session",
      question: createQuestion(state.mode, settings, state.question),
    });
  }

  function resetAll() {
    if (!window.confirm(t("resetConfirm"))) {
      return;
    }

    clearInput();

    dispatch({
      type: "reset-all",
      question: createQuestion(state.mode, settings, state.question),
    });
  }

  if (paperExam !== null) {
    return <PaperExamView paper={paperExam} onClose={closePaperExam} t={t} />;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-intro">
          <a className="home-link" href="/">
            {t("back")}
          </a>

          <h1>MusicNotes {version}</h1>
          {/* <p>{t("subtitle")}</p> */}
        </div>

        <div className="header-controls">
          <label className="header-control mode-control">
            <span>{t("practiceMode")}</span>
            <select
              value={settings.practiceMode}
              disabled={exam !== null}
              onChange={(event) =>
                handleSettingsChange({
                  ...settings,
                  practiceMode: event.target.value as Settings["practiceMode"],
                })
              }>
              <option value="notes">{t("modeNotesShort")}</option>
              <option value="intervals">{t("modeIntervalsShort")}</option>
              <option value="scales">{t("modeScalesShort")}</option>
              <option value="modes">{t("modeModesShort")}</option>
              <option value="chords">{t("modeChordsShort")}</option>
              <option value="keys">{t("modeKeysShort")}</option>
              <option value="mixed">{t("modeMixedShort")}</option>
            </select>
          </label>

          <label className="header-control header-control-compact">
            <span>{t("language")}</span>

            <select
              value={ui.language}
              onChange={(event) =>
                setUi((previous) => ({
                  ...previous,
                  language: event.target.value as Language,
                }))
              }>
              <option value="hr">Hrvatski</option>
              <option value="en">English</option>
            </select>
          </label>

          <label className="header-control header-control-compact">
            <span>{t("appearance")}</span>

            <select
              value={ui.theme}
              onChange={(event) =>
                setUi((previous) => ({
                  ...previous,
                  theme: event.target.value as ThemeSetting,
                }))
              }>
              <option value="system">{t("themeSystem")}</option>
              <option value="light">{t("themeLight")}</option>
              <option value="dark">{t("themeDark")}</option>
            </select>
          </label>
        </div>
      </header>

      <main>
        {isExamFinished && exam ? (
          <ExamResults
            exam={exam}
            onExit={cancelExam}
            onRestart={restartExam}
            t={t}
          />
        ) : (
          <div className="main-grid">
            <section className="panel practice-panel">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    {isExamActive && <>{t("examTitle")} - </>}

                    {!isExamActive && state.mode === "mixed" && (
                      <>{t("mixedPracticeLabel")} - </>
                    )}

                    {t(copy.heading)}
                  </span>

                  <h2>{questionTitle}</h2>
                </div>

                <span className="clef-tag">{clefName}</span>
              </div>

              <div
                className={
                  "notation-stage" +
                  (isNotationHidden ? " notation-stage--hidden" : "")
                }>
                <div
                  className="notation-stage__staff"
                  aria-hidden={isNotationHidden}>
                  <MusicStaff
                    question={question}
                    ariaLabel={
                      `${t("staffDescription")} ${clefName}. ` +
                      t(copy.instruction)
                    }
                  />
                </div>

                {isNotationHidden && (
                  <div className="notation-stage__overlay">
                    <p>{t("earTrainingPrompt")}</p>

                    <button
                      type="button"
                      className="button primary"
                      onClick={playCurrentQuestion}
                      aria-keyshortcuts="Alt+P">
                      {t("play")}
                    </button>
                  </div>
                )}
              </div>

              {canPlay && (!isNotationHidden || audioError) && (
                <div className="audio-controls">
                  {!isNotationHidden && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={playCurrentQuestion}
                      aria-keyshortcuts="P Alt+P">
                      {t("play")}
                    </button>
                  )}

                  {audioError && (
                    <p className="input-error" role="alert">
                      {t("audioError")}
                    </p>
                  )}
                </div>
              )}

              <form className="answer-form" onSubmit={handleSubmit}>
                <label htmlFor="note-answer">{t("yourAnswer")}</label>

                <div className="answer-row">
                  <input
                    id="note-answer"
                    ref={inputRef}
                    type="text"
                    value={answer}
                    maxLength={40}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder={t(
                      questionMode === "notes" &&
                        questionSettings.answerMode === "letter-octave"
                        ? activeOctaveNotation === "traditional"
                          ? "placeholderOctaveTraditional"
                          : "placeholderOctave"
                        : copy.placeholder,
                    )}
                    aria-invalid={inputError !== null}
                    aria-describedby={inputError ? "answer-error" : undefined}
                    onChange={(event) => {
                      if (isAnswered) return;

                      setAnswer(event.target.value);
                      setInputError(null);
                    }}
                    onKeyDown={(event) => {
                      if (isAnswered && event.key === "Enter") {
                        event.preventDefault();
                        nextQuestion();
                      }
                    }}
                  />

                  <button className="button primary" type="submit">
                    {t(
                      isExamActive
                        ? "examSubmit"
                        : isAnswered
                          ? questionMode === "notes"
                            ? "next"
                            : "nextQuestion"
                          : "check",
                    )}
                  </button>
                </div>

                {inputError && (
                  <p id="answer-error" className="input-error" role="alert">
                    {t(inputError)}
                  </p>
                )}
              </form>

              {!isExamActive && (
                <div
                  className={
                    "feedback " +
                    (isAnswered
                      ? state.lastCorrect
                        ? "feedback-correct"
                        : "feedback-incorrect"
                      : "feedback-neutral")
                  }
                  role="status"
                  aria-live="polite">
                  {isAnswered ? (
                    <>
                      <strong>
                        {t(
                          state.lastCorrect
                            ? "correctFeedback"
                            : "incorrectFeedback",
                        )}
                      </strong>
                      <span>
                        {t("answerIs")} {displayedAnswer}.
                      </span>
                    </>
                  ) : (
                    <span>{t(copy.waiting)}</span>
                  )}
                </div>
              )}
              {isAnswered && intervalDetails && (
                <p className="notation-hint">
                  {t("intervalStructure")}: {t("diatonicNumber")}{" "}
                  {intervalDetails.degree}
                  {" - "}
                  {intervalDetails.semitones} {t("semitones")}
                </p>
              )}

              {isExamActive ? (
                <p className="keyboard-hint">{t("examNoHints")}</p>
              ) : (
                <>
                  <p className="keyboard-hint">
                    {t(
                      questionMode === "keys"
                        ? "keyboardHintKeys"
                        : "keyboardHint",
                    )}
                  </p>

                  <p className="notation-hint">{notationHint}</p>
                </>
              )}
            </section>

            <div className="sidebar">
              {exam === null ? (
                <>
                  <Scoreboard
                    session={state.session}
                    total={total}
                    legacyTotal={state.legacyTotal}
                    t={t}
                  />

                  <ExamPanel
                    exam={null}
                    onStart={startExam}
                    onCancel={cancelExam}
                    onPrint={preparePaperExam}
                    t={t}
                  />

                  <SettingsPanel
                    settings={settings}
                    onChange={handleSettingsChange}
                    onToggleEarTraining={handleEarTrainingToggle}
                    octaveNotation={ui.octaveNotation}
                    onOctaveNotationChange={(octaveNotation: OctaveNotation) =>
                      setUi((previous) => ({
                        ...previous,
                        octaveNotation,
                      }))
                    }
                    t={t}
                  />

                  <BackupPanel
                    data={{
                      mode: state.mode,
                      profiles: state.profiles,
                      legacyTotal: state.legacyTotal,
                    }}
                    ui={ui}
                    onImport={handleBackupImport}
                    t={t}
                  />

                  <section className="panel reset-panel">
                    <h2>{t("reset")}</h2>

                    <div className="reset-actions">
                      <button
                        type="button"
                        className="button secondary"
                        onClick={resetSession}>
                        {t("resetSession")}
                      </button>

                      <button
                        type="button"
                        className="button danger"
                        onClick={resetAll}>
                        {t("resetAll")}
                      </button>
                    </div>
                  </section>
                </>
              ) : (
                <ExamPanel
                  exam={exam}
                  onStart={startExam}
                  onCancel={cancelExam}
                  onPrint={preparePaperExam}
                  t={t}
                />
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <span>v{version}</span>
        <span>-</span>
        <span>{t("footer")}</span>
        <span>-</span>
        <span>{t("storageNotice")}</span>
        <span>-</span>
        <span>© 2026 Ivan Beusan</span>
      </footer>
    </div>
  );
}
