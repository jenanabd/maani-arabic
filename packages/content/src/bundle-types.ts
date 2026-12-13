/** What the app downloads. Authoring fields are already stripped. */
import type { Ayahs, Card, Lesson } from "./schema.js";

export type PublicCard = Omit<Card, "reviewer" | "voice">;

export type BundledLesson = Omit<Lesson, "reviewer" | "status" | "audioDir" | "cards"> & {
  cards: Card[];
  /** Only the ayahs this lesson uses. */
  ayahs: Ayahs;
  /** Card index → audio path, relative to the language folder. */
  audio: Record<string, string>;
  /** Hash of everything the learner sees. Saved with progress and feedback. */
  contentVersion: string;
};

export type ManifestEntry = Pick<Lesson, "id" | "title" | "course" | "minutes"> & {
  cards: number;
  contentVersion: string;
};

export type Manifest = { language: string; lessons: ManifestEntry[] };
