import { useRef, type FormEventHandler, type RefObject } from "react";
import MusicStaff from "./MusicStaff";
import ChordSymbol from "./ChordSymbol";
import {
  practiceAnswerLabel,
  practiceQuestionClef,
  type PracticeQuestion,
} from "../domain/exercises";
import { INTERVALS, type IntervalNotation } from "../domain/intervals";
import type {
  Clef,
  ExerciseMode,
  PracticeMode,
  Settings,
} from "../domain/music";
import { usesNoteNaming, type NoteNaming } from "../domain/noteNaming";
import type { OctaveNotation } from "../domain/octaveNotation";
import {
  NOTE_NAMING_HINTS,
  PRACTICE_COPY,
  formatLocalizedPracticeAnswer,
  practiceAnswerCopy,
  intervalCopy,
  practiceQuestionTitle,
  solmizationContext,
} from "../i18n/practicecopy";
import type { Language, Translate, TranslationKey } from "../i18n/translations";

const CLEF_LABELS: Record<Clef, TranslationKey> = {
  treble: "clefTreble",
  bass: "clefBass",
  alto: "clefAlto",
  tenor: "clefTenor",
};

interface Props {
  question: PracticeQuestion;
  questionMode: ExerciseMode;
  questionSettings: Settings;
  activeOctaveNotation: OctaveNotation;
  noteNaming: NoteNaming;
  mode: PracticeMode;
  lastCorrect: boolean | null;
  isExamActive: boolean;
  isAnswered: boolean;
  intervalNotation: IntervalNotation;
  language: Language;
  isReviewActive: boolean;

  audio: {
    canPlay: boolean;
    isNotationHidden: boolean;
    audioError: boolean;
    playCurrentQuestion: () => void;
  };

  form: {
    answer: string;
    inputError: TranslationKey | null;
    inputRef: RefObject<HTMLInputElement | null>;
    onAnswerChange: (answer: string) => void;
    handleSubmit: FormEventHandler<HTMLFormElement>;
    nextQuestion: () => void;
    revealAnswer: () => void;
  };

  t: Translate;
}

export default function PracticePanel({
  question,
  questionMode,
  questionSettings,
  activeOctaveNotation,
  noteNaming,
  mode,
  intervalNotation,
  language,
  lastCorrect,
  isExamActive,
  isReviewActive,
  isAnswered,
  audio,
  form,
  t,
}: Props) {
  const { canPlay, isNotationHidden, audioError, playCurrentQuestion } = audio;

  const {
    answer,
    inputError,
    inputRef,
    onAnswerChange,
    handleSubmit,
    nextQuestion,
    revealAnswer,
  } = form;

  const submitButtonRef = useRef<HTMLButtonElement>(null);

  const copy = PRACTICE_COPY[questionMode];
  const answerCopy = practiceAnswerCopy(
    questionMode,
    questionSettings.answerMode,
    activeOctaveNotation,
    noteNaming,
    language,
    intervalNotation,
  );

  const baseNotationHint =
    questionMode === "intervals"
      ? t(intervalCopy(language, intervalNotation).hint)
      : questionMode !== "chords"
        ? t(copy.hint)
        : questionSettings.chordLevel === "sevenths"
          ? t("chordHint")
          : questionSettings.chordLevel === "all"
            ? `${t("chordTriadHint")} ${t("chordHint")}`
            : t("chordTriadHint");

  const notationHint =
    questionMode === "notes"
      ? t(NOTE_NAMING_HINTS[noteNaming])
      : noteNaming !== "croatian" && usesNoteNaming(questionMode)
        ? `${baseNotationHint} ${t(NOTE_NAMING_HINTS[noteNaming])}`
        : baseNotationHint;

  const correctAnswer = practiceAnswerLabel(
    question,
    questionSettings,
    activeOctaveNotation,
    noteNaming,
  );

  const tonalContext = solmizationContext(question, noteNaming, language);
  const questionTitle = t(practiceQuestionTitle(question, copy.question));

  const displayedAnswer =
    question.kind === "chord" ? (
      <ChordSymbol code={correctAnswer} />
    ) : (
      formatLocalizedPracticeAnswer(
        question,
        correctAnswer,
        intervalNotation,
        noteNaming,
        language,
      )
    );
  const intervalDetails =
    question.kind === "interval"
      ? INTERVALS.find((item) => item.code === correctAnswer)
      : undefined;

  const currentClef = practiceQuestionClef(question);
  const clefName = t(CLEF_LABELS[currentClef]);

  return (
    <section className="panel practice-panel">
      <div className="section-heading">
        <div>
          {(isExamActive || isReviewActive || mode === "mixed") && (
            <span className="eyebrow">
              {isExamActive && <>{t("examTitle")} - </>}

              {isReviewActive && <>{t("reviewTitle")} - </>}

              {!isExamActive && !isReviewActive && mode === "mixed" && (
                <>{t("mixedPracticeLabel")} - </>
              )}

              {t(copy.heading)}
            </span>
          )}

          <h2>{questionTitle}</h2>
          {tonalContext && (
            <p>{t("solmizationKey")}: {tonalContext}</p>
          )}
        </div>

        <span className="clef-tag">{clefName}</span>
      </div>

      <div
        className={
          "notation-stage" + (isNotationHidden ? " notation-stage--hidden" : "")
        }>
        <div className="notation-stage__staff" aria-hidden={isNotationHidden}>
          <MusicStaff
            question={question}
            ariaLabel={
              `${t("staffDescription")} ${clefName}. ` + t(copy.instruction)
            }
          />
        </div>

        {isNotationHidden && (
          <div className="notation-stage__overlay">
            <p>{t("earTrainingPrompt")}</p>

            <button
              type="button"
              className="button primary play-button"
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
              className="button secondary play-button"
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

        <div
          className={
            isExamActive ? "answer-row" : "answer-row answer-row--practice"
          }>
          <input
            id="note-answer"
            ref={inputRef}
            type="text"
            value={answer}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={t(answerCopy.placeholder)}
            aria-invalid={inputError !== null}
            aria-describedby={inputError ? "answer-error" : undefined}
            onChange={(event) => {
              if (isAnswered) return;

              onAnswerChange(event.target.value);
            }}
            onKeyDown={(event) => {
              if (isAnswered && event.key === "Enter") {
                event.preventDefault();
                nextQuestion();
              }
            }}
          />

          <button
            ref={submitButtonRef}
            className="button primary"
            type="submit">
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

          {!isExamActive && (
            <button
              type="button"
              className="button secondary"
              disabled={isAnswered}
              onClick={() => {
                revealAnswer();
                submitButtonRef.current?.focus({ preventScroll: true });
              }}>
              {t("dontKnow")}
            </button>
          )}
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
              ? lastCorrect
                ? "feedback-correct"
                : "feedback-incorrect"
              : "feedback-neutral")
          }
          role="status"
          aria-live="polite">
          {isAnswered ? (
            <>
              <strong>
                {t(lastCorrect ? "correctFeedback" : "incorrectFeedback")}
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
            {t(questionMode === "keys" ? "keyboardHintKeys" : "keyboardHint")}
          </p>

          <p className="notation-hint">{notationHint}</p>
        </>
      )}
    </section>
  );
}
