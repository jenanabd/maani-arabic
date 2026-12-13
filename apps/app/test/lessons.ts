/** Load the real content/ lessons, bundled exactly as the app receives them. */
import type { BundledLesson } from "@maani-arabic/content";
import { bundle, loadAll } from "@maani-arabic/content/node";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function bundledLessons(): BundledLesson[] {
  const out = mkdtempSync(join(tmpdir(), "maani-app-"));
  bundle(loadAll(), out);
  const dir = join(out, "en", "lessons");
  return readdirSync(dir).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as BundledLesson);
}
