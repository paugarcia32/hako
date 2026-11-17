export type FetchedPage = {
  // After redirects, so relative links resolve against the page that was actually served.
  url: string;
  html: string;
};
