/** Record the founder's approval of a lesson's current content: npm run approve -- en/lesson-01 */
import { loadAll, textVersion } from "./node.js";
import { writeApproval } from "./voice.js";

const key = process.argv[2];
const loaded = loadAll();
const hit = loaded.lessons.find(({ lesson: L }) => `${L.language}/${L.id}` === key);
if (!key || !hit) {
  console.error(`Usage: npm run approve -- <lang>/<lesson-id>   e.g. en/lesson-01`);
  process.exit(1);
}
const errs = loaded.issues.filter((i) => i.level === "error" && i.file === hit.file);
if (errs.length) {
  console.error(`${key} has errors; fix them before approving (npm run content:check).`);
  process.exit(1);
}
const v = textVersion(hit.lesson, loaded.ayahs);
// The founder's local date (toISOString would give the UTC date, a day behind in the evening west / morning east).
const now = new Date();
const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
writeApproval(loaded.contentDir, key, v, date);
console.log(`Approved ${key} (content version ${v}, ${date}). Next: npm run voice:sheet -- ${key}`);
