export type FetchedFeed =
  | { kind: "not_modified" }
  | {
      kind: "fetched";
      // After redirects; `redirectedPermanently` is true when every redirect was a 301 or 308.
      url: string;
      redirectedPermanently: boolean;
      body: string;
      contentType?: string;
      etag?: string;
      lastModified?: string;
    };
