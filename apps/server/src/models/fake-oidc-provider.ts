export type FakeOidcPerson = { sub: string; email: string; name?: string };

export type FakeOidcProvider = {
  issuer: string;
  // Signs the person in and returns the `code` and `state` the browser carries back to Hako.
  approve(authorizationUrl: string, person: FakeOidcPerson): URLSearchParams;
  // Changes the nonce of the next ID tokens, as a replayed token would have.
  breakNonce(): void;
  setAvailable(available: boolean): void;
};
