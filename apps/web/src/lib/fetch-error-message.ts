const messages: Record<string, string> = {
  fetch_timeout: "The site took too long to answer.",
  fetch_network: "The site could not be reached.",
  fetch_http_5xx: "The site had an error.",
  fetch_rate_limited: "The site is limiting requests. Try again later.",
  fetch_http_4xx: "The site refused the page (it may be gone or need a login).",
  fetch_blocked: "This address is private, so Hako won't fetch it.",
  fetch_too_large: "The page is too large to save.",
  fetch_too_many_redirects: "The page redirects too many times.",
  fetch_unsupported_type: "Hako can't read this kind of file yet.",
  extract_empty: "Nothing readable was found on the page.",
};

export function fetchErrorMessage(code: string | undefined): string {
  return (code && messages[code]) ?? "The page could not be fetched.";
}
