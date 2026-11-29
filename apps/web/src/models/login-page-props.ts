export type LoginPageProps = {
  // Anyone may create an account (HAKO_SIGNUPS=open).
  signupOpen: boolean;
  onDone(): void;
};
