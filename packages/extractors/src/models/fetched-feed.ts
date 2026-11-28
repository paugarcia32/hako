export type FetchedFeed =
  | { kind: "not_modified" }
  | {
      kind: "fetched";
      url: string;
      redirectedPermanently: boolean;
      body: string;
      contentType?: string;
      etag?: string;
      lastModified?: string;
    };
