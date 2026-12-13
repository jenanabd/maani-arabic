/**
 * npm run content:quran
 *
 * Proves every piece of Quranic text in the app comes from Quran Foundation: fetches each ayah from the
 * Quran Foundation MCP server (mcp.quran.ai, github.com/quran/quran-mcp; data from quran.com) and checks,
 * letter for letter:
 *  - content/ayahs.json (the ayahs lessons show, and their Sahih International translation);
 *  - every "build the ayah" card (its words, joined, must be the ayah);
 *  - the salah meter's 29 words (apps/app/src/lib/fatiha.ts).
 * Text is compared after Unicode NFC normalisation: some of our copies store a vowel mark before the shadda
 * (fatha + shadda) where the server stores shadda + fatha. Unicode defines these as the same text (canonically
 * equivalent), and the record counts exact and normalised matches separately.
 * Writes content/quran-check.json as a dated record. Exits 1 on any difference.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FATIHA } from "../../../apps/app/src/lib/fatiha.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const URL = "https://mcp.quran.ai";
let session = "";
let id = 0;

async function rpc(method: string, params?: unknown): Promise<any> {
  const r = await fetch(URL, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(session ? { "mcp-session-id": session } : {}) },
    body: JSON.stringify(params === undefined && method.startsWith("notifications/") ? { jsonrpc: "2.0", method } : { jsonrpc: "2.0", id: ++id, method, params }),
  });
  session = r.headers.get("mcp-session-id") ?? session;
  const body = await r.text();
  if (method.startsWith("notifications/")) return null;
  const data = body
    .split("\n")
    .filter((l) => l.startsWith("data:"))
    .map((l) => JSON.parse(l.slice(5)))
    .find((m) => m.id === id) ?? JSON.parse(body);
  if (data.error) throw new Error(`${method}: ${JSON.stringify(data.error)}`);
  return data.result;
}

async function toolText(name: string, args: Record<string, unknown>): Promise<string> {
  const res = await rpc("tools/call", { name, arguments: args });
  return (res.content ?? []).map((c: { text?: string }) => c.text ?? "").join("") + (res.structuredContent ? JSON.stringify(res.structuredContent) : "");
}

async function tool(name: string, args: Record<string, unknown>) {
  const res = await rpc("tools/call", { name, arguments: args });
  if (res.structuredContent) return res.structuredContent;
  const text = (res.content ?? []).map((c: { text?: string }) => c.text ?? "").join("");
  return JSON.parse(text.slice(text.indexOf("{")));
}

const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "maani-arabic-content-check", version: "1.0" } });
await rpc("notifications/initialized");
const server = `${init.serverInfo?.name} ${init.serverInfo?.version}`;
const nonce = (await toolText("fetch_grounding_rules", {})).match(/gnd-[0-9a-f]+/)?.[0] ?? null;

const ayahsFile = join(ROOT, "content", "ayahs.json");
const ayahs = JSON.parse(readFileSync(ayahsFile, "utf8")) as Record<string, { ar: string; en: string }>;
const keys = [...new Set([...Object.keys(ayahs), ...FATIHA.map((a) => a.ayah)])].sort((a, b) => Number(a.split(":")[1]) - Number(b.split(":")[1]));

const ar = await tool("fetch_quran", { ayahs: keys.join(", "), editions: "ar-uthmani-hafs", grounding_nonce: nonce });
const en = await tool("fetch_translation", { ayahs: keys.join(", "), editions: "en-sahih-international", grounding_nonce: nonce });
const qf = (r: any, ed: string) => Object.fromEntries((r.results?.[ed] ?? []).map((x: { ayah: string; text: string }) => [x.ayah, x.text])) as Record<string, string>;
const AR = qf(ar, "ar-uthmani-hafs");
const EN = qf(en, "en-sahih-international");

const problems: string[] = [];
const ok: string[] = [];
let exact = 0;
const same = (what: string, ours: string, theirs: string | undefined) => {
  if (theirs === undefined) problems.push(`${what}: not returned by the server`);
  else if (ours.normalize("NFC") !== theirs.normalize("NFC")) problems.push(`${what}: ours "${ours}" ≠ Quran Foundation "${theirs}"`);
  else {
    ok.push(what);
    if (ours === theirs) exact++;
  }
};
// Translations: we leave off a closing dash where the sentence runs into the next ayah (noted in the lesson sources).
const trimDash = (s: string | undefined) => s?.replace(/\s*[-–—]\s*$/, "");

for (const [k, a] of Object.entries(ayahs)) {
  same(`ayahs.json ${k} Arabic`, a.ar, AR[k]);
  same(`ayahs.json ${k} translation`, trimDash(a.en)!, trimDash(EN[k]));
}
for (const a of FATIHA) same(`salah meter ${a.ayah}`, a.words.join(" "), AR[a.ayah]);

for (const f of readdirSync(join(ROOT, "content", "en")).filter((x) => x.endsWith(".json"))) {
  const L = JSON.parse(readFileSync(join(ROOT, "content", "en", f), "utf8"));
  L.cards.forEach((c: { type: string; ayah?: string; words?: string[] }, i: number) => {
    if (c.type === "order" && c.ayah) same(`${f} card ${i + 1} (build the ayah ${c.ayah})`, c.words!.join(" "), AR[c.ayah]);
  });
}

writeFileSync(
  join(ROOT, "content", "quran-check.json"),
  JSON.stringify({ checked: new Date().toISOString(), server: `${server} (${URL})`, editions: ["ar-uthmani-hafs", "en-sahih-international"], groundingNonce: Boolean(nonce), comparison: "Unicode NFC (canonical equivalence)", ayahs: keys, matched: ok.length, exactBytes: exact, problems, checks: ok }, null, 2) + "\n",
);
for (const p of problems) console.log(`✗ ${p}`);
console.log(`${ok.length} checks match Quran Foundation's MCP server (${server}): ${exact} byte for byte, ${ok.length - exact} differing only in the order of stacked marks. ${problems.length} problem(s). Ayahs: ${keys.join(", ")}`);
process.exit(problems.length ? 1 : 0);
