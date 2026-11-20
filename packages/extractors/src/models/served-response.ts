export type ServedResponse =
  | { kind: "not_modified" }
  | {
      kind: "body";
      url: string;
      redirectedPermanently: boolean;
      text: string;
      contentType?: string;
      etag?: string;
      lastModified?: string;
    };
