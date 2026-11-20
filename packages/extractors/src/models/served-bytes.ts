export type ServedBytes =
  | { kind: "not_modified" }
  | {
      kind: "body";
      url: string;
      redirectedPermanently: boolean;
      bytes: Uint8Array;
      contentTypeHeader?: string;
      contentType?: string;
      etag?: string;
      lastModified?: string;
    };
