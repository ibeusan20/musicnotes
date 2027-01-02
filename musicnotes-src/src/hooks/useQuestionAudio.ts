import { useCallback, useEffect, useRef, useState } from "react";
import type { PracticeQuestion } from "../domain/exercises";
import type { AnswerMode } from "../domain/music";
import { practicePlaybackEvents } from "../domain/playback";
import { playEvents, stopPlayback } from "../lib/audio";

interface Options {
  question: PracticeQuestion;
  earTraining: boolean;
  answerMode: AnswerMode;
  isAnswered: boolean;
  active: boolean;
}

export function useQuestionAudio({
  question,
  earTraining,
  answerMode,
  isAnswered,
  active,
}: Options) {
  const [audioError, setAudioError] = useState(false);
  const playbackGeneration = useRef(0);

  const canPlay = active && question.kind !== "key-signature";

  const isNotationHidden = earTraining && canPlay && !isAnswered;

  const playCurrentQuestion = useCallback(() => {
    if (!canPlay) return;

    const events = practicePlaybackEvents(question);

    if (events.length === 0) return;

    const preserveOctave =
      earTraining && question.kind === "note" && answerMode === "letter-octave";

    const generation = ++playbackGeneration.current;
    setAudioError(false);

    void playEvents(events, { preserveOctave }).catch(() => {
      if (generation === playbackGeneration.current) setAudioError(true);
    });
  }, [canPlay, question, earTraining, answerMode]);

  // P plays the exercise when the user is not typing.
  useEffect(() => {
    if (!canPlay) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        document.querySelector("dialog[open]") ||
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
    return () => {
      playbackGeneration.current++;
      stopPlayback();
    };
  }, []);

  function resetAudio() {
    playbackGeneration.current++;
    stopPlayback();
    setAudioError(false);
  }

  return {
    canPlay,
    isNotationHidden,
    audioError,
    playCurrentQuestion,
    stopPlayback,
    resetAudio,
  };
}
