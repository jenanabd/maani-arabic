import { loadAll, report } from "./node.js";

const loaded = loadAll();
const r = report(loaded.issues);
if (r.text) console.log(r.text);
console.log(`\n${loaded.lessons.length} lessons checked: ${r.errors} errors, ${r.warnings} warnings.`);
process.exit(r.errors ? 1 : 0);
