/**
 * The lesson format: the v2 card format, plus course metadata.
 *
 * Authoring fields (`reviewer`, `status`, `voice`) live in the source files under content/
 * and are stripped by the bundler, so they never reach the app.
 */
import { z } from "zod";

export const Role = z.enum(["ism", "harf", "fiil"]);
export type Role = z.infer<typeof Role>;

/** Text the learner sees. Supports **bold**, *italic*, ==orange highlight==, and Arabic runs (wrapped automatically). */
const Text = z.string().min(1);
const Arabic = z.string().regex(/[؀-ۿ]/, "must contain Arabic script");

const authoring = {
  /** Notes for the founder and reviewers. Never shown to learners. */
  reviewer: z.string().optional(),
  /** What the teacher's voice says on this card (Gemini TTS script). Not shown. */
  voice: z.string().optional(),
};

const base = {
  stage: z.number().int().min(0),
  title: Text,
  /**
   * The teacher's explanation, written to be read [F, 2026-12-14: learners choose Read or Listen].
   * Shown in Read mode (and whenever a card has no audio). Also the default voice script.
   */
  teach: Text.optional(),
  /** A reassuring line under the title, e.g. "No need to memorise these words." */
  calm: Text.optional(),
  takeaway: Text.optional(),
  sources: z.array(z.string()).optional(),
  quote: z.object({ ar: Arabic, en: Text, source: z.string() }).strict().optional(),
  ...authoring,
};

export const Option = z
  .object({
    t: Text,
    ar: Arabic.optional(),
    /** Used only for layout (two short options side by side). Never coloured before answering. */
    role: Role.optional(),
    ok: z.boolean(),
    fb: Text,
  })
  .strict();
export type Option = z.infer<typeof Option>;

export const Question = z
  .object({ q: Text, ar: Arabic.optional(), options: z.array(Option).min(2).max(4) })
  .strict();
export type Question = z.infer<typeof Question>;

const Phrase = z
  .object({ parts: z.array(z.object({ ar: Arabic, role: Role }).strict()).min(1), en: Text })
  .strict();
const Side = z.object({ label: Text, ar: Arabic, en: Text, note: Text }).strict();

export const TilesCard = z
  .object({
    ...base,
    type: z.literal("tiles"),
    prompt: Text,
    tiles: z
      .array(
        z
          .object({ role: Role, name: Text, mean: Text, ar: Arabic, en: Text, note: z.string() })
          .strict(),
      )
      .min(2)
      .max(4),
  })
  .strict();

export const BuildCard = z
  .object({ ...base, type: z.literal("build"), from: Phrase, button: Text, to: Phrase, reveal: Text })
  .strict();

export const TapCard = z
  .object({
    ...base,
    type: z.literal("tap"),
    /** "surah:ayah", must exist in content/ayahs.json */
    ayah: z.string().regex(/^\d+:\d+$/),
    /** Colour for found words. "plain" before the kinds of word are taught (Lesson 1). */
    role: z.union([Role, z.literal("plain")]).optional(),
    prompt: Text,
    /** Word indexes (0-based, in reading order) the learner must find. */
    targets: z.array(z.number().int().min(0)).min(1),
    /** Feedback for a wrong word, keyed by its index. */
    fb: z.record(z.string().regex(/^\d+$/), Text).optional(),
    reveal: Text,
    label: Text,
  })
  .strict();

export const SplitCard = z
  .object({
    ...base,
    type: z.literal("split"),
    whole: Arabic,
    button: Text,
    parts: z.array(z.object({ ar: Arabic, label: Text, role: Role }).strict()).min(2).max(3),
    reveal: Text,
  })
  .strict();

export const QuizCard = z
  .object({ ...base, type: z.literal("quiz"), q: Text, ar: Arabic.optional(), options: z.array(Option).min(2).max(4) })
  .strict();

export const CompareCard = z
  .object({
    ...base,
    type: z.literal("compare"),
    first: Side,
    button: Text,
    second: Side,
    /** Shown once the second side is revealed: why the difference matters. */
    reveal: Text.optional(),
  })
  .strict();

export const SortCard = z
  .object({
    ...base,
    type: z.literal("sort"),
    prompt: Text,
    /**
     * [id, "Name · meaning"]. Defaults to ism and ḥarf. Ids ism / harf / fiil are role-coloured;
     * any other id (e.g. "words", "grammar") is a plain bucket with no colour hint.
     */
    buckets: z.array(z.tuple([z.string().regex(/^[a-z][a-z0-9-]*$/), Text])).min(2).max(3).optional(),
    items: z.array(z.object({ ar: Arabic, gloss: Text, ans: z.string(), fb: Text }).strict()).min(2),
    /** Shown once every item is sorted. */
    reveal: Text.optional(),
  })
  .strict();

export const ChallengeCard = z
  .object({ ...base, type: z.literal("challenge"), qs: z.array(Question).min(1).max(5) })
  .strict();

/** Fill the gap: an Arabic phrase with one blank ("___") and Arabic choices. */
export const FillCard = z
  .object({
    ...base,
    type: z.literal("fill"),
    prompt: Text,
    text: Arabic,
    en: Text,
    options: z.array(Option).min(2).max(4),
  })
  .strict();

/** Match pairs: tap an item on one side, then its partner on the other. */
export const MatchCard = z
  .object({
    ...base,
    type: z.literal("match"),
    prompt: Text,
    pairs: z.array(z.object({ a: Text, b: Text }).strict()).min(3).max(5),
  })
  .strict();

/** Build it: tap words (or parts) in reading order to rebuild a phrase or ayah. */
export const OrderCard = z
  .object({
    ...base,
    type: z.literal("order"),
    prompt: Text,
    /** In reading order. */
    words: z.array(Arabic).min(3).max(7),
    en: Text,
    ayah: z.string().regex(/^\d+:\d+$/).optional(),
  })
  .strict();

/** Sarf pattern: tap the root letters in a word, then see it laid over its pattern (faʿīl, faʿlān…). */
export const PatternCard = z
  .object({
    ...base,
    type: z.literal("pattern"),
    prompt: Text,
    word: Arabic,
    en: Text,
    letters: z.array(z.object({ ar: Arabic, root: z.boolean(), fb: Text.optional() }).strict()).min(3).max(8),
    pattern: z.object({ name: Arabic, letters: z.array(Arabic).min(3).max(8) }).strict(),
    reveal: Text,
  })
  .strict();

/**
 * Tap the missing words: the translation as word chips; the learner finds the English words
 * that have no Arabic word behind them (no "is", no "of"). A chip with `from` names the Arabic it comes from.
 */
export const MissingCard = z
  .object({
    ...base,
    type: z.literal("missing"),
    prompt: Text,
    ayah: z.string().regex(/^\d+:\d+$/),
    tokens: z.array(z.object({ t: Text, from: Arabic.optional() }).strict()).min(3).max(14),
    reveal: Text,
  })
  .strict();

/** Spot the part: tap each word to see the part that matters (an ending, a prefix), with a label. */
export const SpotCard = z
  .object({
    ...base,
    type: z.literal("spot"),
    prompt: Text,
    words: z
      .array(z.object({ ar: Arabic, part: Arabic, label: Text, gloss: Text.optional() }).strict())
      .min(2)
      .max(4),
    reveal: Text,
  })
  .strict();

/**
 * The first card of every course lesson [F, 2026-12-14]: what this lesson is about and why it matters,
 * in the teacher's words (`teach`, shown in both modes and spoken), plus what the learner will do.
 */
export const IntroCard = z
  .object({ ...base, type: z.literal("intro"), teach: Text, points: z.array(Text).min(2).max(4) })
  .strict();

export const DoneCard = z
  .object({ ...base, type: z.literal("done"), body: Text, prayer: Text, next: Text })
  .strict();

export const Card = z.discriminatedUnion("type", [
  IntroCard,
  TilesCard,
  BuildCard,
  TapCard,
  SplitCard,
  QuizCard,
  CompareCard,
  SortCard,
  ChallengeCard,
  FillCard,
  MatchCard,
  OrderCard,
  PatternCard,
  MissingCard,
  SpotCard,
  DoneCard,
]);
export type Card = z.infer<typeof Card>;
export type CardType = Card["type"];

export const LessonKind = z.enum(["learn", "ayah", "practice", "checkpoint"]);

export const Lesson = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    language: z.enum(["en", "bn", "id", "ms", "ur", "fa"]),
    /** Course position, from syllabus.md. `null` for demo lessons outside the course. */
    course: z
      .object({
        stage: z.number().int().min(1).max(6),
        module: z.number().int().min(0),
        lesson: z.number().int().min(1),
        kind: LessonKind,
      })
      .strict()
      .nullable(),
    title: Text,
    hook: Text.optional(),
    goal: Text.optional(),
    minutes: z.number().positive().max(10),
    /** Arabic grammar terms this lesson introduces for the first time. */
    terms: z.array(z.string().min(1)).max(2),
    stages: z.array(Text).min(1).max(3),
    cards: z.array(Card).min(2),
    sources: z.record(z.string(), Text),
    /**
     * How the voice should say words written in Latin letters, e.g. { "rakʿah": "رَكْعَة" }.
     * Applied to the voice script only; the reading text keeps the Latin spelling.
     */
    say: z.record(z.string(), z.string()).optional(),
    /** Folder holding pre-made teacher audio c0.mp3, c1.mp3… (repo-relative). */
    audioDir: z.string().optional(),
    status: z.string().optional(),
    reviewer: z.string().optional(),
    version: z.string().optional(),
  })
  .strict();
export type Lesson = z.infer<typeof Lesson>;

export const Ayah = z
  .object({
    name: Text,
    ar: Arabic,
    /** Full translation (Sahih International via quran.com), shown under Sources. */
    en: Text,
    /** Maani's short meaning under each word, in reading order. */
    wbw: z.array(Text).min(1),
    source: Text,
  })
  .strict();
export type Ayah = z.infer<typeof Ayah>;
export const Ayahs = z.record(z.string().regex(/^\d+:\d+$/), Ayah);
export type Ayahs = z.infer<typeof Ayahs>;

/** Fields removed before a lesson is bundled for the app. */
export const AUTHORING_FIELDS = ["reviewer", "status", "voice", "say"] as const;
