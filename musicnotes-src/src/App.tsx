import { useEffect, useRef, useState, type FormEvent } from "react";
import AppHeader from "./components/AppHeader";
import AppNavigation, { type AppView } from "./components/AppNavigation";
import BackupPanel from "./components/BackupPanel";
import ExamPanel from "./components/ExamPanel";
import ExamResults from "./components/ExamResults";
import PaperExamView from "./components/PaperExamView";
import PracticePanel from "./components/PracticePanel";
import Scoreboard from "./components/Scoreboard";
import GlobalPreferencesPanel from "./components/GlobalPreferencesPanel";
import { resolveIntervalNotation } from "./lib/uiPreferences";
import type { IntervalNotation } from "./domain/intervals";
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

interface AnswerDraft {
  answer: string;
  inputError: TranslationKey | null;
}

const EMPTY_DRAFT: AnswerDraft = { answer: "", inputError: null };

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
  const intervalNotation = resolveIntervalNotation(ui);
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

  const [view, setView] = useState<AppView>("practice");
  const [examLength, setExamLength] = useState<ExamLength>(20);
  const [practiceDraft, setPracticeDraft] = useState(EMPTY_DRAFT);
  const [activityDraft, setActivityDraft] = useState(EMPTY_DRAFT);
  const locked = exam !== null || isReviewActive;
  const { answer, inputError } = locked ? activityDraft : practiceDraft;
  const setDraft = locked ? setActivityDraft : setPracticeDraft;

  function setAnswer(answer: string) {
    setDraft((previous) => ({ ...previous, answer }));
  }

  function setInputError(inputError: TranslationKey | null) {
    setDraft((previous) => ({ ...previous, inputError }));
  }

  const questionVisible =
    paperExam === null &&
    (view === "practice" ||
      (view === "exams" && isExamActive) ||
      (view === "progress" && isReviewActive));
  const [backupStatus, setBackupStatus] = useState<TranslationKey | null>(null);

  const activeOctaveNotation =
    exam?.octaveNotation ?? review?.current.octaveNotation ?? ui.octaveNotation;

  const activeNoteNaming = exam?.noteNaming ?? ui.noteNaming;

  const invalidAnswerKey = practiceAnswerCopy(
    questionMode,
    questionSettings.answerMode,
    activeOctaveNotation,
    activeNoteNaming,
    ui.language,
    intervalNotation,
  ).invalid;

  const inputRef = useRef<HTMLInputElement>(null);

  const isAnswered =
    !isExamActive && (review?.phase ?? state.phase) === "answered";

  const audio = useQuestionAudio({
    question,
    earTraining: review?.current.earTraining ?? settings.earTraining,
    answerMode: questionSettings.answerMode,
    isAnswered,
    active: questionVisible,
  });

  // Focus the input.
  useEffect(() => {
    if (
      questionVisible &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      inputRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [question, isReviewActive, questionVisible]);

  function clearInput() {
    audio.resetAudio();
    setDraft(EMPTY_DRAFT);
  }

  function changeView(next: AppView) {
    if (locked || next === view) return;

    audio.resetAudio();
    setView(next);
    window.scrollTo(0, 0);
  }

  function startReview() {
    if (exam !== null || state.mistakes.length === 0) return;

    audio.resetAudio();
    setActivityDraft(EMPTY_DRAFT);
    practice.startReview();

    window.scrollTo(0, 0);
  }

  function stopReview() {
    clearInput();
    practice.stopReview();
    setView("practice");
  }

  function startExam(length: ExamLength) {
    if (isReviewActive) return;

    audio.resetAudio();
    setActivityDraft(EMPTY_DRAFT);
    exams.start(length);
    window.scrollTo(0, 0);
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
    setView("practice");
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

  function handleOctaveNotationChange(octaveNotation: OctaveNotation) {
    if (locked || octaveNotation === ui.octaveNotation) return;
    if (questionMode === "notes" && questionSettings.answerMode === "letter-octave" && !isAnswered) {
      setPracticeDraft(EMPTY_DRAFT);
    }
    setUi((previous) => ({ ...previous, octaveNotation }));
  }

  function handleIntervalNotationChange(value: IntervalNotation | undefined) {
    if (locked || value === ui.intervalNotation) return;
    if (resolveIntervalNotation({ ...ui, intervalNotation: value }) !== intervalNotation &&
        state.question.kind === "interval" && state.phase !== "answered") {
      setPracticeDraft(EMPTY_DRAFT);
    }
    setUi((previous) => ({ ...previous, intervalNotation: value }));
  }

  function handleMixedSourceSettingsChange(nextSettings: Settings) {
    if (locked) return;
    clearInput();
    practice.changeMixedSourceSettings(nextSettings);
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
        onClose={() => {
          exams.closePaper();
          window.scrollTo(0, 0);
        }}
        intervalNotation={intervalNotation}
        language={ui.language}
        t={t}
      />
    );
  }

  const practicePanel = (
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
  );

  const settingsPanel = (
    <SettingsPanel
      settings={settings}
      onChange={handleSettingsChange}
      onToggleEarTraining={handleEarTrainingToggle}
      profiles={state.profiles}
      onSourceChange={handleMixedSourceSettingsChange}
      t={t}
    />
  );

  const examPanel = (
    <ExamPanel
      exam={exam}
      length={examLength}
      onLengthChange={setExamLength}
      onStart={startExam}
      onCancel={cancelExam}
      onPrint={preparePaperExam}
      t={t}
    />
  );

  const reviewPanel = (
    <MistakeReviewPanel
      pending={state.mistakes.length}
      review={review}
      onStart={startReview}
      onStop={stopReview}
      t={t}
    />
  );

  return (
    <div className="app-shell">
      <AppHeader
        settings={settings}
        examLocked={locked}
        ui={ui}
        version={version}
        onSettingsChange={handleSettingsChange}
        onLanguageChange={(language) => {
          // Unsubmitted M/m answers may change meaning with the notation.
          if (resolveIntervalNotation({ ...ui, language }) !== intervalNotation) {
            if (
              state.question.kind === "interval" &&
              state.phase !== "answered"
            ) {
              setPracticeDraft(EMPTY_DRAFT);
            }

            if (locked && question.kind === "interval" && !isAnswered) {
              setActivityDraft(EMPTY_DRAFT);
            }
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

      <AppNavigation view={view} locked={locked} onChange={changeView} t={t} />

      <main>
        {view === "practice" && (
          <PracticeLayout
            practice={practicePanel}
            tools={
              <>
                <Scoreboard
                  scope="session"
                  session={state.session}
                  total={total}
                  t={t}
                />
                {settingsPanel}
                <section className="panel reset-panel">
                  <h2>{t("reset")}</h2>
                  <div className="reset-actions">
                    <button type="button" className="button secondary" onClick={resetSession}>
                      {t("resetSession")}
                    </button>
                  </div>
                </section>
              </>
            }
          />
        )}

        {view === "exams" && (
          isExamFinished && exam ? (
            <ExamResults
              intervalNotation={intervalNotation}
              language={ui.language}
              exam={exam}
              onExit={cancelExam}
              onRestart={restartExam}
              t={t}
            />
          ) : isExamActive ? (
            <PracticeLayout practice={practicePanel} tools={examPanel} />
          ) : (
            <div className="view-grid">
              {examPanel}
              {settingsPanel}
            </div>
          )
        )}

        {view === "progress" && (
          isReviewActive ? (
            <PracticeLayout practice={practicePanel} tools={reviewPanel} />
          ) : (
            <div className="view-grid">
              <div className="panel-column">
                <Scoreboard
                  scope="total"
                  session={state.session}
                  total={total}
                  legacyTotal={state.legacyTotal}
                  t={t}
                />
                {reviewPanel}
              </div>
              <ProgressPanel
                history={state.progressHistory}
                mode={state.mode}
                language={ui.language}
                t={t}
              />
            </div>
          )
        )}

        {view === "settings" && (
          <div className="view-grid">
            <GlobalPreferencesPanel
              ui={ui}
              onNoteNamingChange={handleNoteNamingChange}
              onOctaveNotationChange={handleOctaveNotationChange}
              onIntervalNotationChange={handleIntervalNotationChange}
              t={t}
            />
            <div className="panel-column">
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
              <section className="panel reset-panel">
                <h2>{t("reset")}</h2>
                <div className="reset-actions">
                  <button type="button" className="button danger" onClick={resetAll}>
                    {t("resetAll")}
                  </button>
                  {state.legacyTotal &&
                    state.legacyTotal.correct + state.legacyTotal.incorrect > 0 && (
                      <button type="button" className="button danger" onClick={clearLegacyStats}>
                        {t("clearLegacyStats")}
                      </button>
                    )}
                </div>
              </section>
            </div>
          </div>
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
