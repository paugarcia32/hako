import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { onTestFinished } from "vitest";
import type { FakeOidcPerson, FakeOidcProvider } from "../models/fake-oidc-provider.js";
import type { OidcConfig } from "../models/oidc-config.js";

export const testOidcClient = {
  clientId: "hako-test",
  clientSecret: "test-client-secret",
  name: "Pocket ID",
} satisfies Partial<OidcConfig>;

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

// An OpenID Connect provider on the loopback interface, with signed tokens and PKCE.
export async function startFakeOidcProvider(): Promise<FakeOidcProvider> {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const codes = new Map<string, { person: FakeOidcPerson; request: URLSearchParams }>();
  let nonceSuffix = "";
  let available = true;
  let issuer = "";

  const app = new Hono()
    .use(async (c, next) => {
      if (!available) return c.text("down", 503);
      await next();
    })
    .get("/.well-known/openid-configuration", (c) =>
      c.json({
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        userinfo_endpoint: `${issuer}/userinfo`,
        end_session_endpoint: `${issuer}/end-session`,
        jwks_uri: `${issuer}/jwks`,
        id_token_signing_alg_values_supported: ["RS256"],
      }),
    )
    .get("/jwks", (c) =>
      c.json({
        keys: [{ ...publicKey.export({ format: "jwk" }), kid: "test", alg: "RS256", use: "sig" }],
      }),
    )
    .post("/token", async (c) => {
      const form = new URLSearchParams(await c.req.text());
      const grant = codes.get(form.get("code") ?? "");
      codes.delete(form.get("code") ?? "");
      const challenge = createHash("sha256")
        .update(form.get("code_verifier") ?? "")
        .digest("base64url");
      if (
        !grant ||
        form.get("client_secret") !== testOidcClient.clientSecret ||
        form.get("redirect_uri") !== grant.request.get("redirect_uri") ||
        challenge !== grant.request.get("code_challenge")
      ) {
        return c.json({ error: "invalid_grant" }, 400);
      }
      const now = Math.floor(Date.now() / 1000);
      const claims = {
        ...grant.person,
        email_verified: true,
        iss: issuer,
        aud: testOidcClient.clientId,
        nonce: `${grant.request.get("nonce")}${nonceSuffix}`,
        iat: now,
        exp: now + 3600,
      };
      const unsigned = `${encode({ alg: "RS256", kid: "test" })}.${encode(claims)}`;
      const signature = sign("RSA-SHA256", Buffer.from(unsigned), privateKey);
      return c.json({
        access_token: randomUUID(),
        token_type: "Bearer",
        expires_in: 3600,
        id_token: `${unsigned}.${signature.toString("base64url")}`,
      });
    });

  await new Promise<void>((resolve) => {
    const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 }, ({ port }) => {
      issuer = `http://127.0.0.1:${port}`;
      resolve();
    });
    onTestFinished(() => void server.close());
  });

  return {
    issuer,
    approve(authorizationUrl, person) {
      const request = new URL(authorizationUrl).searchParams;
      const code = randomUUID();
      codes.set(code, { person, request });
      return new URLSearchParams({ code, state: request.get("state") ?? "" });
    },
    breakNonce() {
      nonceSuffix = "-replayed";
    },
    setAvailable(next) {
      available = next;
    },
  };
}
