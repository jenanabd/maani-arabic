import { join } from "node:path";
import { bundle, loadAll, report, REPO } from "./node.js";

const loaded = loadAll();
const r = report(loaded.issues.filter((i) => i.level === "error"));
if (r.errors) {
  console.error(r.text + "\n\nNot bundled: fix the errors above (npm run content:check).");
  process.exit(1);
}
const out = join(REPO, "apps/app/public/content");
for (const m of bundle(loaded, out)) console.log(`${m.language}: ${m.lessons.length} lessons → apps/app/public/content/${m.language}/`);
