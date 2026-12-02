import type { SendUpload } from "@hako/sdk";

const nullBodyStatuses = new Set([101, 204, 205, 304]);

export function parseResponseHeaders(raw: string): Headers {
  const headers = new Headers();
  for (const line of raw.trim().split(/[\r\n]+/)) {
    const colon = line.indexOf(":");
    if (colon > 0) headers.append(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
  }
  return headers;
}

export const xhrUpload: SendUpload = (url, init, onProgress) =>
  new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    if (init.signal?.aborted) {
      reject(new DOMException("The upload was cancelled", "AbortError"));
      return;
    }
    request.open(init.method, url);
    for (const [name, value] of Object.entries(init.headers)) request.setRequestHeader(name, value);
    request.upload.onprogress = (event) => onProgress(event.loaded, event.total);
    request.onload = () =>
      resolve(
        new Response(nullBodyStatuses.has(request.status) ? null : request.responseText, {
          status: request.status,
          headers: parseResponseHeaders(request.getAllResponseHeaders()),
        }),
      );
    request.onerror = () => reject(new TypeError("The upload failed"));
    request.onabort = () => reject(new DOMException("The upload was cancelled", "AbortError"));
    init.signal?.addEventListener("abort", () => request.abort());
    request.send(init.form);
  });
