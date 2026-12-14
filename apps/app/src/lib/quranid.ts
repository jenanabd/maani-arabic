/**
 * Sign in with Quran ID [Quran track: strongly encouraged]. Optional: every lesson works without it.
 * OAuth2 Authorization Code + PKCE. The browser makes the verifier and goes to Quran ID; on the way back,
 * api/quranid swaps the code for the account (see that file for why it's a server step).
 * Branding: the button says "Sign in with Quran ID" (api-docs.quran.foundation/docs/quran-id/).
 */
import { useEffect, useState } from "react";

const AUTH = { production: "https://oauth2.quran.foundation", prelive: "https://prelive-oauth2.quran.foundation" } as const;
const KEY = "maani-ar:quranid";
const PKCE = "maani-ar:quranid-pkce";
const API = `${import.meta.env.BASE_URL}api/quranid`;
export const SCOPE = "openid";

export type Account = { sub: string; firstName: string; lastName: string; env: string; signedInAt: string };
type Config = { clientId: string; env: keyof typeof AUTH };

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = (n: number) => b64url(crypto.getRandomValues(new Uint8Array(n)));
/** The exact redirect URI registered in the Quran Foundation console: this page's folder, e.g. https://maani-arabic.vercel.app/ */
export const redirectUri = () => `${location.origin}${location.pathname.replace(/[^/]*$/, "")}`;

export function account(): Account | null {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? "null") as Account | null;
    return a && typeof a.sub === "string" ? a : null;
  } catch {
    return null;
  }
}

export function signOut() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("maani-ar:account"));
}

let cfg: Promise<Config | null> | null = null;
export function config(): Promise<Config | null> {
  cfg ??= fetch(API, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Config>) : null))
    .then((c) => (c?.clientId && c.env in AUTH ? c : null))
    .catch(() => null);
  return cfg;
}

export async function signIn() {
  const c = await config();
  if (!c) return;
  const verifier = random(48);
  const state = random(16);
  const nonce = random(16);
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  sessionStorage.setItem(PKCE, JSON.stringify({ verifier, state, nonce, env: c.env }));
  const u = new URL(`${AUTH[c.env]}/oauth2/auth`);
  u.search = new URLSearchParams({
    response_type: "code",
    client_id: c.clientId,
    redirect_uri: redirectUri(),
    scope: SCOPE,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  location.assign(u.toString());
}

/** On the way back from Quran ID (?code=…&state=…): finish signing in. Returns null when the page wasn't a sign-in return. */
export async function finishSignIn(): Promise<{ ok: true; account: Account } | { ok: false; error: string } | null> {
  const q = new URLSearchParams(location.search);
  if (!q.has("state") || !(q.has("code") || q.has("error"))) return null;
  history.replaceState(null, "", location.pathname + location.hash);
  const saved = JSON.parse(sessionStorage.getItem(PKCE) ?? "null") as { verifier: string; state: string; nonce: string; env: string } | null;
  sessionStorage.removeItem(PKCE);
  if (q.get("error")) return { ok: false, error: q.get("error") === "access_denied" ? "Sign-in was cancelled." : (q.get("error_description") ?? "Quran ID sign-in failed.") };
  if (!saved || saved.state !== q.get("state")) return { ok: false, error: "That sign-in link has expired. Please try again." };
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: q.get("code"), verifier: saved.verifier, redirectUri: redirectUri(), env: saved.env }),
    });
    const j = (await r.json()) as { error?: string; user?: { sub: string; firstName: string; lastName: string }; nonce?: string | null };
    if (!r.ok || !j.user) return { ok: false, error: j.error ?? "Quran ID sign-in failed." };
    if (j.nonce && j.nonce !== saved.nonce) return { ok: false, error: "Quran ID sign-in failed (nonce). Please try again." };
    const a: Account = { ...j.user, env: saved.env, signedInAt: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(a));
    window.dispatchEvent(new Event("maani-ar:account"));
    return { ok: true, account: a };
  } catch {
    return { ok: false, error: "Couldn't reach Quran ID. Please try again." };
  }
}

/** The signed-in account, whether sign-in is available, and any message from the last sign-in. */
export function useQuranId() {
  const [acc, setAcc] = useState<Account | null>(account);
  const [available, setAvailable] = useState(false);
  const [env, setEnv] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void config().then((c) => {
      if (!live) return;
      setAvailable(!!c);
      setEnv(c?.env ?? null);
    });
    void finishSignIn().then((r) => {
      if (!live || !r) return;
      setNote(r.ok ? null : r.error);
    });
    const on = () => setAcc(account());
    window.addEventListener("maani-ar:account", on);
    return () => {
      live = false;
      window.removeEventListener("maani-ar:account", on);
    };
  }, []);
  return { account: acc, available, env, note, dismiss: () => setNote(null) };
}
