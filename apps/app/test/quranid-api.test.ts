import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error plain .mjs server function, no types
import handler, { productionApproved } from "../api/quranid.mjs";

type Res = { code: number; body: any; headers: Record<string, string> };
function call(method: string, body?: unknown): Promise<Res> {
  return new Promise((resolve) => {
    const out: Res = { code: 0, body: null, headers: {} };
    const res = {
      setHeader: (k: string, v: string) => (out.headers[k] = v),
      status(c: number) {
        out.code = c;
        return this;
      },
      json(b: unknown) {
        out.body = b;
        resolve(out);
        return this;
      },
    };
    void handler({ method, body, headers: {} }, res);
  });
}

const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;
const good = { code: "abc123", verifier: "v".repeat(64), redirectUri: "https://maani-arabic.vercel.app/" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("api/quranid", () => {
  it("is off until a client id is set", async () => {
    vi.stubEnv("QURAN_ID_ENV", "production");
    expect((await call("GET")).body).toEqual({ clientId: "", env: "production" });
    expect((await call("POST", good)).code).toBe(503);
  });

  it("uses pre-live until production may request openid, then production by itself", async () => {
    vi.stubEnv("QURAN_ID_CLIENT_ID", "prod-1");
    vi.stubEnv("QURAN_ID_PRELIVE_CLIENT_ID", "pre-1");
    let approved = false;
    vi.stubGlobal("fetch", async (u: string | URL) => {
      const url = new URL(String(u));
      if (url.host === "oauth2.quran.foundation") return new Response(null, { status: 302, headers: { location: `https://oauth2.quran.com${url.pathname}${url.search}` } });
      const state = url.searchParams.get("state");
      const back = approved ? "https://auth.quran.com/login?login_challenge=x" : `https://maani-arabic.vercel.app/?error=invalid_scope&state=${state}`;
      return new Response(null, { status: 302, headers: { location: back } });
    });
    expect(await productionApproved("prod-1", 1e12)).toBe(false);
    approved = true;
    expect(await productionApproved("prod-1", 1e12 + 60_000)).toBe(false); // cached for 10 minutes
    expect(await productionApproved("prod-1", 1e12 + 11 * 60_000)).toBe(true);
    expect((await call("GET")).body).toEqual({ clientId: "prod-1", env: "production" });
  });

  it("swaps the code at Quran Foundation's production token endpoint, with PKCE and no secret", async () => {
    vi.stubEnv("QURAN_ID_CLIENT_ID", "client-1");
    const seen: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      seen.push({ url, init });
      return new Response(JSON.stringify({ id_token: jwt({ sub: "u-1", aud: ["client-1"], first_name: "Amina", nonce: "n1" }), access_token: "at", expires_in: 3600, scope: "openid" }));
    });
    const r = await call("POST", JSON.stringify(good));
    expect(r.code).toBe(200);
    expect(r.body.user).toEqual({ sub: "u-1", firstName: "Amina", lastName: "" });
    expect(r.body.nonce).toBe("n1");
    expect(seen[0]!.url).toBe("https://oauth2.quran.foundation/oauth2/token");
    const form = new URLSearchParams(String(seen[0]!.init.body));
    expect(Object.fromEntries(form)).toEqual({ grant_type: "authorization_code", code: "abc123", redirect_uri: good.redirectUri, code_verifier: good.verifier, client_id: "client-1" });
    expect((seen[0]!.init.headers as Record<string, string>).authorization).toBeUndefined();
  });

  it("uses the secret (server only) for a confidential client, and prelive when asked", async () => {
    vi.stubEnv("QURAN_ID_CLIENT_ID", "client-1");
    vi.stubEnv("QURAN_ID_PRELIVE_CLIENT_ID", "client-1");
    vi.stubEnv("QURAN_ID_PRELIVE_CLIENT_SECRET", "s3cret");
    let auth = "";
    let url = "";
    vi.stubGlobal("fetch", async (u: string, init: RequestInit) => {
      url = u;
      auth = (init.headers as Record<string, string>).authorization ?? "";
      return new Response(JSON.stringify({ id_token: jwt({ sub: "u-2", aud: "client-1" }) }));
    });
    const r = await call("POST", { ...good, env: "prelive" });
    expect(r.code).toBe(200);
    expect(url).toBe("https://prelive-oauth2.quran.foundation/oauth2/token");
    expect(auth).toBe(`Basic ${Buffer.from("client-1:s3cret").toString("base64")}`);
    expect(JSON.stringify(r.body)).not.toContain("s3cret");
  });

  it("refuses unknown redirect URIs, bad verifiers, tokens for another app and Quran ID errors", async () => {
    vi.stubEnv("QURAN_ID_CLIENT_ID", "client-1");
    expect((await call("POST", { ...good, redirectUri: "https://evil.example/" })).code).toBe(400);
    expect((await call("POST", { ...good, verifier: "short" })).code).toBe(400);
    expect((await call("POST", { ...good, env: "staging" })).code).toBe(400);
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ id_token: jwt({ sub: "u", aud: "other" }) })));
    expect((await call("POST", good)).code).toBe(502);
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: "invalid_grant", error_description: "The code has expired." }), { status: 400 }));
    const r = await call("POST", good);
    expect(r.code).toBe(400);
    expect(r.body.error).toBe("The code has expired.");
  });
});
