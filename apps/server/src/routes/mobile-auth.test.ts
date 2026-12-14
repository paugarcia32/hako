import {
  AuthorizationUrlResponse,
  mobileAppOrigin,
  oidcProviderId,
  SessionResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import type { FakeOidcPerson } from "../models/fake-oidc-provider.js";
import {
  createTestContainer,
  ownerCredentials,
  signUpOwner,
  startFakeOidcProvider,
  testBaseUrl,
  testOidcClient,
} from "../testing/index.js";

const ana: FakeOidcPerson = { sub: "ana-1", email: "ana@example.com", name: "Ana" };
const appCallback = `${mobileAppOrigin}auth/callback`;

// The app's requests carry no Origin; it names itself in `expo-origin` instead. Better Auth skips its
// origin checks under test, so only production enforces them.
function appRequest(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${testBaseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "expo-origin": mobileAppOrigin, ...headers },
    body: JSON.stringify(body),
  });
}

function cookiesOf(setCookie: string | null | undefined): string {
  return (setCookie ?? "")
    .split(/,(?=\s*[^;,=\s]+=)/)
    .map((c) => c.split(";")[0]?.trim() ?? "")
    .filter(Boolean)
    .join("; ");
}

async function setUp() {
  const provider = await startFakeOidcProvider();
  const test = createTestContainer({
    oidc: { ...testOidcClient, issuer: provider.issuer, signups: "open" },
  });
  await signUpOwner(test.app);

  async function signInThroughBrowser(person: FakeOidcPerson) {
    const start = await test.app.request(
      appRequest("/api/auth/sign-in/social", {
        provider: oidcProviderId,
        callbackURL: appCallback,
        errorCallbackURL: appCallback,
        disableRedirect: true,
      }),
    );
    expect(start.status).toBe(200);
    const { url } = AuthorizationUrlResponse.parse(await start.json());
    const query = provider.approve(url, person);
    const res = await test.app.request(
      `${testBaseUrl}/api/auth/callback/${oidcProviderId}?${query}`,
      { headers: { Cookie: cookiesOf(start.headers.get("set-cookie")) } },
    );
    return new URL(res.headers.get("Location") ?? "", testBaseUrl);
  }

  return { ...test, signInThroughBrowser };
}

describe("mobile app sign-in", () => {
  it("signs in with a password and keeps the session with its own cookie header", async () => {
    const { app } = await setUp();
    const signIn = await app.request(appRequest("/api/auth/sign-in/email", ownerCredentials));
    expect(signIn.status).toBe(200);
    const cookie = cookiesOf(signIn.headers.get("set-cookie"));

    const session = await app.request(`${testBaseUrl}/api/auth/get-session`, {
      headers: { Cookie: cookie },
    });
    expect(SessionResponse.parse(await session.json())?.user.email).toBe(ownerCredentials.email);

    const signOut = await app.request(appRequest("/api/auth/sign-out", {}, { Cookie: cookie }));
    expect(signOut.status).toBe(200);
  });

  it("hands the session to the app's callback after single sign-on", async () => {
    const { app, signInThroughBrowser } = await setUp();
    const location = await signInThroughBrowser(ana);

    expect(location.protocol).toBe("hako:");
    const handedOver = cookiesOf(location.searchParams.get("cookie"));
    expect(handedOver).toContain("session_token=");

    const session = await app.request(`${testBaseUrl}/api/auth/get-session`, {
      headers: { Cookie: handedOver },
    });
    expect(SessionResponse.parse(await session.json())?.user.email).toBe(ana.email);
  });

  it("only proxies the browser to the provider's own sign-in page", async () => {
    const { app } = await setUp();
    const target = encodeURIComponent("https://evil.example/authorize?state=abc");
    const res = await app.request(
      `${testBaseUrl}/api/auth/expo-authorization-proxy?authorizationURL=${target}`,
    );
    expect(res.status).toBe(400);
  });
});
