import { useEffect, useRef, useState, type FormEvent } from "react";
import AppHeader from "./components/AppHeader";
import BackupPanel from "./components/BackupPanel";
import ExamPanel from "./components/ExamPanel";
import ExamResults from "./components/ExamResults";
import PaperExamView from "./components/PaperExamView";
import PracticePanel from "./components/PracticePanel";
import Scoreboard from "./components/Scoreboard";
import SettingsPanel from "./components/SettingsPanel";
import type { ExamLength } from "./domain/exam";
import { questionSourceMode } from "./domain/mixed";
import type { Settings } from "./domain/music";
import { usesNoteNaming, type NoteNaming } from "./domain/noteNaming";
import type { OctaveNotation } from "./domain/octaveNotation";
import { useExamSession } from "./hooks/useExamSession";
import { usePracticeSession } from "./hooks/usePracticeSession";
import { useQuestionAudio } from "./hooks/useQuestionAudio";
import { useUiPreferences } from "./hooks/useUiPreferences";
import { practiceAnswerCopy } from "./i18n/practicecopy";
import type { ParsedBackup } from "./lib/backup";
import { version } from "../package.json";
import "./App.css";
import PrivacyPolicy from "./components/PrivacyPolicy";
import ContactForm from "./components/ContactForm";
import PracticeLayout from "./components/PracticeLayout";
import type { TranslationKey } from "./i18n/translations";
import MistakeReviewPanel from "./components/MistakeReviewPanel";
import { mistakeSettings } from "./domain/mistakes";
import ProgressPanel from "./components/ProgressPanel";

export default function App() {
  const [resetKey, setResetKey] = useState(0);

  return (
    <MusicNotes
      key={resetKey}
      onReset={() => setResetKey((previous) => previous + 1)}
    />
  );
}

function MusicNotes({ onReset }: { onReset: () => void }) {
  const practice = usePracticeSession();
  const { state, settings, total } = practice;
  const { ui, setUi, t } = useUiPreferences();
  const intervalNotation = ui.language === "en" ? "international" : "croatian";
  const exams = useExamSession(
    state.mode,
    state.profiles,
    ui.octaveNotation,
    ui.noteNaming,
  );
  const { exam, paperExam } = exams;
  const isExamActive = exam !== null && exam.current !== null;
  const isExamFinished = exam !== null && exam.current === null;

  const review = state.review;
  const isReviewActive = review !== null;

  const question = exam?.current ?? review?.current.question ?? state.question;

  const questionMode = questionSourceMode(
    isExamActive ? exam.mode : (review?.current.originMode ?? state.mode),
    question,
  );

  const questionSettings = review
    ? mistakeSettings(review.current)
    : (isExamActive ? exam.profiles : state.profiles)[questionMode].settings;

  const [answer, setAnswer] = useState("");
  const [backupStatus, setBackupStatus] = useState<TranslationKey | null>(null);

  const activeOctaveNotation =
    exam?.octaveNotation ?? review?.current.octaveNotation ?? ui.octaveNotation;

  const activeNoteNaming = exam?.noteNaming ?? ui.noteNaming;

  const invalidAnswerKey = practiceAnswerCopy(
    questionMode,
    questionSettings.answerMode,
    activeOctaveNotation,
    activeNoteNaming,
  ).invalid;

  const [inputError, setInputError] = useState<typeof invalidAnswerKey | null>(
    null,
  );

  const inputRef = useRef<HTMLInputElement>(null);

  const isAnswered =
    !isExamActive && (review?.phase ?? state.phase) === "answered";

  const audio = useQuestionAudio({
    question,
    earTraining: review?.current.earTraining ?? settings.earTraining,
    answerMode: questionSettings.answerMode,
    isAnswered,
    isExamFinished,
  });

  // Focus the input.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      inputRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [question, isReviewActive]);

  function clearInput() {
    audio.resetAudio();
    setAnswer("");
    setInputError(null);
  }

  function startReview() {
    if (exam !== null || state.mistakes.length === 0) return;

    clearInput();
    practice.startReview();

    window.scrollTo(0, 0);
  }

  function stopReview() {
    clearInput();
    practice.stopReview();
  }

  function startExam(length: ExamLength) {
    if (isReviewActive) return;

    clearInput();
    exams.start(length);
  }

  function preparePaperExam(length: ExamLength) {
    if (isReviewActive) return;

    if (exams.preparePaper(length)) {
      audio.stopPlayback();
    }
  }

  function cancelExam() {
    if (exam?.current && !window.confirm(t("examCancelConfirm"))) {
      return;
    }

    clearInput();
    exams.cancel();
  }

  function restartExam() {
    if (!exam) return;

    clearInput();
    exams.restart();
  }

  function nextQuestion() {
    practice.nextQuestion();
    clearInput();

    // A one-item review may repeat the exact same question object.
    if (
      isReviewActive &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      inputRef.current?.focus({
        preventScroll: true,
      });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (exam !== null) {
      const result = exams.submitAnswer(answer, intervalNotation);

      if (result === null) return;

      if (result === "invalid") {
        setInputError(invalidAnswerKey);

        return;
      }

      clearInput();
      return;
    }

    if (isAnswered) {
      nextQuestion();
      return;
    }

    const result = practice.submitAnswer(
      answer,
      activeOctaveNotation,
      intervalNotation,
      activeNoteNaming,
    );

    if (result === "invalid") {
      setInputError(invalidAnswerKey);

      return;
    }

    setInputError(null);
  }

  function handleRevealAnswer() {
    if (exam !== null || isAnswered) return;

    practice.revealAnswer(activeOctaveNotation);

    setAnswer("");
    setInputError(null);
  }

  function handleNoteNamingChange(noteNaming: NoteNaming) {
    if (exam !== null || isReviewActive || noteNaming === ui.noteNaming) return;

    // B can mean a different pitch in the new system.
    if (usesNoteNaming(questionMode)) {
      setAnswer("");
      setInputError(null);
    }

    setUi((previous) => ({ ...previous, noteNaming }));
  }

  function handleEarTrainingToggle(enabled: boolean) {
    if (exam !== null || isReviewActive) return;

    practice.toggleEarTraining(enabled);
  }

  function handleBackupImport(backup: ParsedBackup) {
    if (exam !== null || isReviewActive) {
      throw new Error("Cannot import during an exam or review.");
    }

    practice.restoreBackup(backup);
    clearInput();
    setUi(backup.ui);
  }

  function handleSettingsChange(nextSettings: Settings) {
    if (exam !== null || isReviewActive) return;
    clearInput();
    practice.changeSettings(nextSettings);
  }

  function resetSession() {
    clearInput();
    practice.resetSession();
  }

  function resetAll() {
    if (!window.confirm(t("resetConfirm"))) return;

    clearInput();
    practice.resetAll();
  }

  function clearLegacyStats() {
    if (!window.confirm(t("clearLegacyStatsConfirm"))) return;

    practice.clearLegacyStats();
  }

  if (paperExam !== null) {
    return (
      <PaperExamView
        paper={paperExam}
        onClose={exams.closePaper}
        intervalNotation={intervalNotation}
        language={ui.language}
        t={t}
      />
    );
  }

  return (
    <div className="app-shell">
      <AppHeader
        settings={settings}
        examLocked={exam !== null || isReviewActive}
        ui={ui}
        version={version}
        onSettingsChange={handleSettingsChange}
        onLanguageChange={(language) => {
          // Unsubmitted M/m answers may change meaning with the notation.
          if (
            language !== ui.language &&
            question.kind === "interval" &&
            !isAnswered
          ) {
            setAnswer("");
            setInputError(null);
          }

          setUi((previous) => ({
            ...previous,
            language,
          }));
        }}
        onThemeChange={(theme) =>
          setUi((previous) => ({
            ...previous,
            theme,
          }))
        }
        t={t}
      />

      <main>
        {isExamFinished && exam ? (
          <ExamResults
            intervalNotation={intervalNotation}
            language={ui.language}
            exam={exam}
            onExit={cancelExam}
            onRestart={restartExam}
            t={t}
          />
        ) : (
          <PracticeLayout
            examActive={isExamActive}
            reviewActive={isReviewActive}
            review={
              <MistakeReviewPanel
                pending={state.mistakes.length}
                review={review}
                onStart={startReview}
                onStop={stopReview}
                t={t}
              />
            }
            practice={
              <PracticePanel
                intervalNotation={intervalNotation}
                language={ui.language}
                question={question}
                questionMode={questionMode}
                questionSettings={questionSettings}
                activeOctaveNotation={activeOctaveNotation}
                noteNaming={activeNoteNaming}
                mode={state.mode}
                lastCorrect={review ? review.lastCorrect : state.lastCorrect}
                isReviewActive={isReviewActive}
                isExamActive={isExamActive}
                isAnswered={isAnswered}
                audio={audio}
                form={{
                  answer,
                  inputError,
                  inputRef,
                  onAnswerChange: (value) => {
                    setAnswer(value);
                    setInputError(null);
                  },
                  handleSubmit,
                  nextQuestion,
                  revealAnswer: handleRevealAnswer,
                }}
                t={t}
              />
            }
            statistics={
              <Scoreboard
                session={state.session}
                total={total}
                legacyTotal={state.legacyTotal}
                t={t}
              />
            }
            progress={
              <ProgressPanel
                history={state.progressHistory}
                mode={state.mode}
                language={ui.language}
                t={t}
              />
            }
            settings={
              <SettingsPanel
                settings={settings}
                onChange={handleSettingsChange}
                onToggleEarTraining={handleEarTrainingToggle}
                octaveNotation={ui.octaveNotation}
                noteNaming={ui.noteNaming}
                onNoteNamingChange={handleNoteNamingChange}
                onOctaveNotationChange={(octaveNotation: OctaveNotation) =>
                  setUi((previous) => ({
                    ...previous,
                    octaveNotation,
                  }))
                }
                t={t}
              />
            }
            exam={
              <ExamPanel
                exam={exam}
                onStart={startExam}
                onCancel={cancelExam}
                onPrint={preparePaperExam}
                t={t}
              />
            }
            backup={
              <BackupPanel
                data={{
                  mode: state.mode,
                  profiles: state.profiles,
                  legacyTotal: state.legacyTotal,
                  ...(state.mistakes.length > 0
                    ? { mistakes: state.mistakes }
                    : {}),
                  ...(Object.keys(state.progressHistory).length > 0
                    ? { progressHistory: state.progressHistory }
                    : {}),
                }}
                ui={ui}
                onImport={handleBackupImport}
                status={backupStatus}
                onStatusChange={setBackupStatus}
                t={t}
              />
            }
            reset={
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

                  {state.legacyTotal &&
                    state.legacyTotal.correct + state.legacyTotal.incorrect >
                      0 && (
                      <button
                        type="button"
                        className="button danger"
                        onClick={clearLegacyStats}>
                        {t("clearLegacyStats")}
                      </button>
                    )}
                </div>
              </section>
            }
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-feedback">
          <ContactForm t={t} />
        </div>

        <div className="footer-meta">
          <span>v{version}</span>
          <span>{t("footer")}</span>
          <span>{t("storageNotice")}</span>
          <PrivacyPolicy language={ui.language} onReset={onReset} />
          <span>© 2026 Ivan Beusan</span>
        </div>
      </footer>
    </div>
  );
}
