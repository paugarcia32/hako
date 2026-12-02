import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import type { Upload } from "../../models/upload.js";
import type { UploadTarget } from "../../models/upload-target.js";
import type { UploadsApi } from "../../models/uploads-api.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type UploadInput = { upload: Upload; onProgress(loaded: number, total: number): void };

export function useUploadQueue() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const save = useLibraryMutation(({ upload, onProgress }: UploadInput, mutation) =>
    hako.files.upload(
      upload.file,
      {
        name: upload.file.name,
        ...(upload.target.projectId && { projectId: upload.target.projectId }),
        ...(upload.target.tags && { tags: upload.target.tags }),
      },
      { ...mutation, onProgress },
    ),
  );

  const patch = (id: string, change: Partial<Upload>) =>
    setUploads((list) =>
      list.map((upload) => (upload.id === id ? { ...upload, ...change } : upload)),
    );

  const drop = (ids: Set<string>) =>
    setUploads((list) => {
      for (const upload of list) {
        if (ids.has(upload.id) && upload.previewUrl) URL.revokeObjectURL(upload.previewUrl);
      }
      return list.filter((upload) => !ids.has(upload.id));
    });

  function run(upload: Upload) {
    save
      .mutateAsync({ upload, onProgress: (loaded, total) => patch(upload.id, { loaded, total }) })
      .then((item) => patch(upload.id, { itemId: item.id, loaded: upload.file.size }))
      .catch((err: unknown) => patch(upload.id, { error: errorMessage(err) }));
  }

  function start(files: File[], target: UploadTarget, path: string) {
    const added = files.map(
      (file): Upload => ({
        id: crypto.randomUUID(),
        file,
        path,
        target,
        loaded: 0,
        total: file.size,
        ...(file.type.startsWith("image/") && { previewUrl: URL.createObjectURL(file) }),
      }),
    );
    setUploads((list) => [...added, ...list]);
    for (const upload of added) run(upload);
  }

  const api: UploadsApi = {
    uploads,
    retry(id) {
      const upload = uploads.find((u) => u.id === id);
      if (!upload) return;
      const { error: _error, ...again } = upload;
      setUploads((list) => list.map((u) => (u.id === id ? { ...again, loaded: 0 } : u)));
      run({ ...again, loaded: 0 });
    },
    dismiss: (id) => drop(new Set([id])),
    settle(itemIds) {
      const done = new Set(itemIds);
      drop(new Set(uploads.filter((u) => u.itemId && done.has(u.itemId)).map((u) => u.id)));
    },
  };

  return { api, start };
}
