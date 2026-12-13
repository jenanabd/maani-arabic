import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom has no media playback or Web Audio: a teacher voice that "plays" and never ends on its own.
class FakeAudio {
  src: string;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(src: string) {
    this.src = src;
    FakeAudio.last = this;
  }
  static last: FakeAudio | null = null;
  play() {
    return Promise.resolve();
  }
  pause() {}
}
vi.stubGlobal("Audio", FakeAudio);
(globalThis as { FakeAudio?: typeof FakeAudio }).FakeAudio = FakeAudio;
