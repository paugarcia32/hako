import { Redirect } from "expo-router";

// Single sign-on comes back to hako://auth/callback. The browser session hands the URL to the
// sign-in screen; this route only catches the deep link the router sees too.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
