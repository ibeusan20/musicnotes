import { useEffect, useRef } from "react";

import {
  Accidental,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  Voice,
} from "vexflow/bravura";

import { solmizationScale } from "../domain/solmization";
import type { AccidentalType } from "../domain/music";

import {
  practiceQuestionClef,
  type PracticeQuestion,
} from "../domain/exercises";

import {
  calculateStaffLayout,
  STAFF_HEIGHT,
  type StaffVariant,
} from "./staffLayout";

interface Props {
  question: PracticeQuestion;
  ariaLabel: string;
  variant?: StaffVariant;
}

const ACCIDENTAL_SYMBOLS: Record<Exclude<AccidentalType, "none">, string> = {
  natural: "n",
  sharp: "#",
  flat: "b",
  "double-sharp": "##",
  "double-flat": "bb",
};

export default function MusicStaff({
  question,
  ariaLabel,
  variant = "interactive",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const isScale = question.kind === "scale";
  const isChord = question.kind === "chord";
  const isKeySignature = question.kind === "key-signature";
  const isSolmization = question.kind === "solmization";
  const isDense = isScale || isKeySignature || isSolmization;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const notes =
      question.kind === "note"
        ? [question.value]
        : question.kind === "interval"
          ? [question.value.first, question.value.second]
          : question.kind === "key-signature"
            ? []
            : question.kind === "solmization"
              ? [solmizationScale(question.value).notes[question.value.degree - 1]]
              : question.value.notes;

    const clef = practiceQuestionClef(question);

    let lastRendererWidth = -1;

    function draw() {
      if (!container) return;

      const layout = calculateStaffLayout(
        question.kind,
        container.clientWidth,
        variant,
      );

      if (!layout) return;

      const { rendererWidth, logicalWidth, contextScale, fitToContainer } =
        layout;

      // When the native width is unchanged, SVG/CSS already
      // handles resizing. Avoid unnecessary VexFlow rendering.
      if (rendererWidth === lastRendererWidth) return;

      lastRendererWidth = rendererWidth;

      container.replaceChildren();

      const renderer = new Renderer(container, Renderer.Backends.SVG);

      renderer.resize(rendererWidth, STAFF_HEIGHT);

      const context = renderer.getContext();
      context.scale(contextScale, contextScale);

      // Keep the existing stave sizing rules.
      const staveWidth = isScale
        ? logicalWidth - 24
        : isKeySignature || isSolmization
          ? Math.min(logicalWidth - 24, 290)
          : isChord
            ? Math.min(logicalWidth - 12, 180)
            : Math.min(logicalWidth - 12, notes.length === 1 ? 100 : 130);

      const staveX = (logicalWidth - staveWidth) / 2;

      const stave = new Stave(staveX, 8, staveWidth);

      stave.addClef(clef);

      if (question.kind === "scale" || question.kind === "key-signature" ||
          question.kind === "solmization") {
        stave.addKeySignature(question.value.keySignature);
      }

      stave.setContext(context).draw();

      // The SVG viewport scales the entire staff uniformly.
      // No horizontal scrolling or second stave row.
      if (fitToContainer) {
        const svg = container.querySelector("svg");

        if (svg) {
          svg.setAttribute("viewBox", `0 0 ${rendererWidth} ${STAFF_HEIGHT}`);

          svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

          svg.style.width = "100%";
          svg.style.height = "auto";
        }
      }

      // Key signature exercises contain no written notes.
      if (isKeySignature) return;

      // VexFlow uses B; Croatian note labels are handled
      // elsewhere in the application.
      const noteGroups = isChord ? [notes] : notes.map((note) => [note]);

      const staveNotes = noteGroups.map((group) => {
        const keys = group.map(
          (source) => `${source.letter.toLowerCase()}/${source.octave}`,
        );

        const note = new StaveNote({
          keys,
          duration: "w",
          clef,
        });

        group.forEach((source, index) => {
          if (source.accidental !== "none") {
            note.addModifier(
              new Accidental(ACCIDENTAL_SYMBOLS[source.accidental]),
              index,
            );
          }
        });

        return note;
      });

      const voice = new Voice({
        numBeats: staveNotes.length * 4,
        beatValue: 4,
      });

      voice.addTickables(staveNotes);

      new Formatter().joinVoices([voice]).formatToStave([voice], stave);

      voice.draw(context, stave);
    }

    // Paper SVGs have fixed drawing dimensions; CSS handles their sizing.
    const observer = variant === "paper" ? null : new ResizeObserver(draw);

    observer?.observe(container);
    draw();

    return () => {
      observer?.disconnect();
      container.replaceChildren();
    };
  }, [question, variant]);

  return (
    <div
      className={isDense ? "staff-surface scale-staff" : "staff-surface"}
      role="img"
      aria-label={ariaLabel}>
      <div
        ref={containerRef}
        className="staff-canvas"
        style={
          isDense || variant === "paper" ? undefined : { height: STAFF_HEIGHT }
        }
      />
    </div>
  );
}
