/**
 * Sign in with Quran ID (Quran Foundation's free account): the code-for-token step of OAuth2 Authorization Code + PKCE.
 * GET  /api/quranid → { clientId, env } (the app shows "Sign in with Quran ID" only when clientId is set)
 * POST /api/quranid { code, verifier, redirectUri } → { user: { sub, firstName, lastName }, nonce, scope, accessToken, expiresIn }
 *
 * Why a server step at all: it works whether the Quran Foundation app is a public client (PKCE only) or a confidential
 * one (QURAN_ID_CLIENT_SECRET set here, never sent to the browser), and it avoids depending on CORS at the token endpoint.
 * Env: QURAN_ID_CLIENT_ID, optional QURAN_ID_CLIENT_SECRET, optional QURAN_ID_ENV = production (default) | prelive.
 * Docs: https://api-docs.quran.foundation/docs/tutorials/oidc/getting-started-with-oauth2/
 */
const AUTH = { production: "https://oauth2.quran.foundation", prelive: "https://prelive-oauth2.quran.foundation" };
const REDIRECTS = ["https://maani-arabic.vercel.app/", "http://localhost:5173/", "http://localhost:5181/"];

function config() {
  const env = process.env.QURAN_ID_ENV === "prelive" ? "prelive" : "production";
  return { env, base: AUTH[env], clientId: process.env.QURAN_ID_CLIENT_ID || "", secret: process.env.QURAN_ID_CLIENT_SECRET || "" };
}

function valid(body) {
  if (!body || typeof body !== "object") return null;
  const { code, verifier, redirectUri } = body;
  if (typeof code !== "string" || code.length < 4 || code.length > 2048) return null;
  if (typeof verifier !== "string" || !/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return null;
  if (!REDIRECTS.includes(redirectUri)) return null;
  return { code, verifier, redirectUri };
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
  const cfg = config();
  if (req.method === "GET") return res.status(200).json({ clientId: cfg.clientId, env: cfg.env });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!cfg.clientId) return res.status(503).json({ error: "Quran ID isn't set up yet." });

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
    accessToken: t.access_token || null,
    expiresIn: Number(t.expires_in) || 3600,
  });
}
