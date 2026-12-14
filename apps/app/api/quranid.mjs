/**
 * Sign in with Quran ID (Quran Foundation's free account): the code-for-token step of OAuth2 Authorization Code + PKCE.
 * GET  /api/quranid → { clientId, env } (the app shows "Sign in with Quran ID" only when clientId is set)
 * POST /api/quranid { code, verifier, redirectUri, env } → { user: { sub, firstName, lastName }, nonce, scope, expiresIn }
 *
 * The client secret stays here (Vercel env, never sent to the browser). Doing the exchange on the server also avoids
 * depending on CORS at the token endpoint.
 *
 * Environments: Quran Foundation reviews production permissions before a new app may request `openid`. Until then
 * (QURAN_ID_ENV=auto, the default) the app uses pre-live, and it moves to production by itself once Quran Foundation
 * approves: GET asks production's authorize endpoint whether `openid` is allowed (cached for 10 minutes).
 * Env: QURAN_ID_CLIENT_ID / QURAN_ID_CLIENT_SECRET (production), QURAN_ID_PRELIVE_CLIENT_ID / QURAN_ID_PRELIVE_CLIENT_SECRET,
 * QURAN_ID_ENV = auto | production | prelive.
 * Docs: https://api-docs.quran.foundation/docs/tutorials/oidc/getting-started-with-oauth2/
 */
import { randomBytes } from "node:crypto";

const AUTH = { production: "https://oauth2.quran.foundation", prelive: "https://prelive-oauth2.quran.foundation" };
const REDIRECTS = ["https://maani-arabic.vercel.app/", "http://localhost:5173/", "http://localhost:5181/"];
const SCOPE = "openid";

function creds(env) {
  const p = env === "prelive" ? "QURAN_ID_PRELIVE_" : "QURAN_ID_";
  return { env, base: AUTH[env], clientId: process.env[`${p}CLIENT_ID`] || "", secret: process.env[`${p}CLIENT_SECRET`] || "" };
}

let probe = { at: 0, ok: false };
/** Is this production client allowed to request `openid` yet? Follows the authorize redirects until Quran ID either
 * shows its login page (yes) or sends an error back to our redirect URI (no). */
export async function productionApproved(clientId, now = Date.now()) {
  if (now - probe.at < 10 * 60_000) return probe.ok;
  let ok = false;
  try {
    let url = new URL(`${AUTH.production}/oauth2/auth`);
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: REDIRECTS[0],
      scope: SCOPE,
      state: randomBytes(12).toString("base64url"),
      code_challenge: randomBytes(32).toString("base64url"),
      code_challenge_method: "S256",
    }).toString();
    for (let hop = 0; hop < 5; hop++) {
      const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      const loc = r.headers.get("location");
      if (!loc) break;
      const next = new URL(loc, url);
      if (next.href.startsWith(REDIRECTS[0])) break; // came back to us: an error such as invalid_scope
      if (/\/login\b/.test(next.pathname)) {
        ok = true;
        break;
      }
      url = next;
    }
  } catch {
    /* unreachable: try again on the next probe */
  }
  probe = { at: now, ok };
  return ok;
}

async function active() {
  const mode = process.env.QURAN_ID_ENV || "auto";
  const prod = creds("production");
  const pre = creds("prelive");
  if (mode === "production") return prod;
  if (mode === "prelive") return pre;
  if (prod.clientId && (await productionApproved(prod.clientId))) return prod;
  // Not approved yet: pre-live if it's set up, otherwise no button at all (better than a sign-in that can only fail).
  return pre.clientId ? pre : { ...prod, clientId: "" };
}

function valid(body) {
  if (!body || typeof body !== "object") return null;
  const { code, verifier, redirectUri, env = "production" } = body;
  if (typeof code !== "string" || code.length < 4 || code.length > 2048) return null;
  if (typeof verifier !== "string" || !/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return null;
  if (!REDIRECTS.includes(redirectUri)) return null;
  if (env !== "production" && env !== "prelive") return null;
  return { code, verifier, redirectUri, env };
}

/** The ID token's claims. It comes straight from the token endpoint over TLS, which OIDC Core §3.1.3.7 accepts in place of a signature check. */
function claims(idToken) {
  try {
    const part = String(idToken).split(".")[1];
    return JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    const c = await active();
    return res.status(200).json({ clientId: c.clientId, env: c.env });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "method" });

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  const input = valid(body);
  if (!input) return res.status(400).json({ error: "bad_request" });
  const cfg = creds(input.env);
  if (!cfg.clientId) return res.status(503).json({ error: "Quran ID isn't set up yet." });

  const form = new URLSearchParams({
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: input.redirectUri,
    code_verifier: input.verifier,
    client_id: cfg.clientId,
  });
  const headers = { "content-type": "application/x-www-form-urlencoded", accept: "application/json" };
  if (cfg.secret) headers.authorization = `Basic ${Buffer.from(`${cfg.clientId}:${cfg.secret}`).toString("base64")}`;

  let r;
  try {
    r = await fetch(`${cfg.base}/oauth2/token`, { method: "POST", headers, body: form, signal: AbortSignal.timeout(15000) });
  } catch {
    return res.status(502).json({ error: "Couldn't reach Quran ID. Please try again." });
  }
  const t = await r.json().catch(() => ({}));
  if (!r.ok) return res.status(400).json({ error: t.error_description || t.error || "Quran ID sign-in failed." });
  const c = claims(t.id_token);
  if (!c || !c.sub) return res.status(502).json({ error: "Quran ID didn't return an account." });
  if (c.aud && ![].concat(c.aud).includes(cfg.clientId)) return res.status(502).json({ error: "Quran ID returned a token for another app." });

  return res.status(200).json({
    user: { sub: c.sub, firstName: c.first_name || c.given_name || "", lastName: c.last_name || c.family_name || "" },
    nonce: c.nonce || null,
    scope: t.scope || "",
    expiresIn: Number(t.expires_in) || 3600,
  });
}
