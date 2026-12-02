export type UploadInit = {
  method: string;
  headers: Record<string, string>;
  form: FormData;
  signal?: AbortSignal;
};

// Sends a multipart request and reports bytes sent; browsers pass one built on XMLHttpRequest,
// since fetch can't report upload progress.
export type SendUpload = (
  url: string,
  init: UploadInit,
  onProgress: (loaded: number, total: number) => void,
) => Promise<Response>;
