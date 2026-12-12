export type LoginPageProps = {
  // Anyone may create an account (HAKO_SIGNUPS=open).
  signupOpen: boolean;
  // The single sign-on provider, when the server has one.
  oidcName?: string | undefined;
  onDone(): void;
};
