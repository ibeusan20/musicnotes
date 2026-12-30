import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlaybackEvent } from "../src/domain/playback";

const event: PlaybackEvent = {
  notes: [{ letter: "A", octave: 4, clef: "treble", accidental: "none" }],
  start: 0.5,
  duration: 1,
};

function oscillator() {
  return {
    type: "",
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn<(time?: number) => void>(),
    stop: vi.fn<(time?: number) => void>(),
    onended: null as (() => void) | null,
  };
}

function gain() {
  return {
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
}

function mockAudioContext() {
  const oscillators: ReturnType<typeof oscillator>[] = [];
  const gains: ReturnType<typeof gain>[] = [];

  const context = {
    state: "running",
    currentTime: 10,
    destination: {},
    resume: vi.fn(async () => {}),
    createOscillator: vi.fn(() => {
      const node = oscillator();
      oscillators.push(node);
      return node;
    }),
    createGain: vi.fn(() => {
      const node = gain();
      gains.push(node);
      return node;
    }),
  };

  const AudioContext = vi.fn(function () {
    return context;
  });

  vi.stubGlobal("window", { AudioContext });
  vi.stubGlobal("AudioContext", AudioContext);

  return { context, oscillators, gains, AudioContext };
}

describe("Web Audio playback", () => {
  beforeEach(() => {
    // The engine caches its AudioContext and playback state in the module.
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not create an audio context for empty playback", async () => {
    const { AudioContext } = mockAudioContext();
    const { playEvents } = await import("../src/lib/audio");

    await playEvents([]);

    expect(AudioContext).not.toHaveBeenCalled();
  });

  it("reports unavailable Web Audio without starting playback", async () => {
    vi.stubGlobal("window", {});
    const { playEvents } = await import("../src/lib/audio");

    await expect(playEvents([event])).rejects.toThrow("Web Audio");
  });

  it("schedules pitch, timing and a smooth gain envelope", async () => {
    const { oscillators, gains } = mockAudioContext();
    const { playEvents } = await import("../src/lib/audio");

    await playEvents([event]);

    const node = oscillators[0];
    const start = node.start.mock.calls[0][0]!;
    const end = node.stop.mock.calls[0][0]!;

    expect(node.type).toBe("sine");
    expect(start).toBeCloseTo(10.53);
    expect(end - start).toBeCloseTo(1);
    expect(node.frequency.setValueAtTime).toHaveBeenCalledWith(440, start);
    expect(gains[0].gain.setValueAtTime).toHaveBeenCalledWith(0, start);
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(
      0.16,
      start + 0.02,
    );
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(
      0,
      end,
    );
  });

  it("preserves the original octave only when requested", async () => {
    const { oscillators } = mockAudioContext();
    const { playEvents } = await import("../src/lib/audio");
    const low = { ...event, notes: [{ ...event.notes[0], octave: 2 }] };

    await playEvents([low]);
    expect(oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(
      440,
      expect.any(Number),
    );

    oscillators[0].onended?.();
    await playEvents([low], { preserveOctave: true });

    expect(oscillators[1].frequency.setValueAtTime).toHaveBeenCalledWith(
      110,
      expect.any(Number),
    );
  });

  it("prevents overlapping playback and reuses the context after completion", async () => {
    const { oscillators, gains, AudioContext } = mockAudioContext();
    const { playEvents } = await import("../src/lib/audio");

    await playEvents([event]);
    await playEvents([event]);
    expect(oscillators).toHaveLength(1);

    oscillators[0].onended?.();
    expect(oscillators[0].disconnect).toHaveBeenCalledOnce();
    expect(gains[0].disconnect).toHaveBeenCalledOnce();

    await playEvents([event]);
    expect(oscillators).toHaveLength(2);
    expect(AudioContext).toHaveBeenCalledOnce();
  });

  it("stops every active oscillator and permits a new playback", async () => {
    const { oscillators, gains } = mockAudioContext();
    const { playEvents, stopPlayback } = await import("../src/lib/audio");

    await playEvents([
      { ...event, notes: [...event.notes, { ...event.notes[0], letter: "C" }] },
    ]);
    expect(oscillators).toHaveLength(2);
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(
      0.16 / Math.sqrt(2),
      expect.any(Number),
    );

    stopPlayback();

    for (const node of oscillators) {
      expect(node.stop).toHaveBeenLastCalledWith();
      node.onended?.();
    }

    await playEvents([event]);
    expect(oscillators).toHaveLength(3);
  });

  it("cancels a pending start while a suspended context resumes", async () => {
    const { context, oscillators } = mockAudioContext();
    const { playEvents, stopPlayback } = await import("../src/lib/audio");

    context.state = "suspended";
    let resume!: () => void;
    context.resume.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resume = resolve;
        }),
    );

    const pending = playEvents([event]);
    expect(context.resume).toHaveBeenCalledOnce();
    stopPlayback();
    context.state = "running";
    resume();
    await pending;

    expect(oscillators).toHaveLength(0);

    await playEvents([event]);
    expect(oscillators).toHaveLength(1);
  });

  it("can recover from a failed audio context resume", async () => {
    const { context, oscillators } = mockAudioContext();
    const { playEvents } = await import("../src/lib/audio");

    context.state = "suspended";
    context.resume.mockRejectedValueOnce(new Error("Audio unavailable"));
    await expect(playEvents([event])).rejects.toThrow("Audio unavailable");
    expect(oscillators).toHaveLength(0);

    context.state = "running";
    await playEvents([event]);
    expect(oscillators).toHaveLength(1);
  });
});
