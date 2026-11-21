import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { imageSizes } from "@hako/extractors";
import { ValidationError } from "../errors.js";
import type { AssetStore } from "./models/asset-store.js";

// Asset ids are generated UUIDs; anything else (`..`, slashes) never reaches the disk.
const assetIdPattern = /^[A-Za-z0-9-]{1,64}$/;
const folderPattern = /^[A-Za-z0-9-]{1,64}(\.tmp)?$/;

function isMissing(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "ENOENT";
}

export function createAssetStore(dataDir: string): AssetStore {
  const root = join(dataDir, "assets");
  const folderOf = (name: string) => {
    if (!folderPattern.test(name)) {
      throw new ValidationError("invalid_asset_id", "Not an asset id", { name });
    }
    return join(root, name);
  };

  return {
    // Written to `<id>.tmp` and renamed, so a crash never leaves a half-written asset.
    async write(assetId, files) {
      const folder = folderOf(assetId);
      const tmp = `${folder}.tmp`;
      await mkdir(tmp, { recursive: true });
      await Promise.all(
        imageSizes.map((size) => writeFile(join(tmp, `${size}.webp`), files[size])),
      );
      await rename(tmp, folder);
    },

    async read(assetId, size) {
      if (!assetIdPattern.test(assetId)) return undefined;
      try {
        return await readFile(join(folderOf(assetId), `${size}.webp`));
      } catch (err) {
        if (isMissing(err)) return undefined;
        throw err;
      }
    },

    async writeFile(assetId, bytes) {
      const folder = folderOf(assetId);
      const tmp = `${folder}.tmp`;
      await mkdir(tmp, { recursive: true });
      await writeFile(join(tmp, "file"), bytes);
      await rename(tmp, folder);
    },

    async readFile(assetId) {
      if (!assetIdPattern.test(assetId)) return undefined;
      try {
        return new Uint8Array(await readFile(join(folderOf(assetId), "file")));
      } catch (err) {
        if (isMissing(err)) return undefined;
        throw err;
      }
    },

    async remove(assetId) {
      await rm(folderOf(assetId), { recursive: true, force: true });
    },

    async list() {
      let names: string[];
      try {
        names = (await readdir(root, { withFileTypes: true }))
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name);
      } catch (err) {
        if (isMissing(err)) return [];
        throw err;
      }
      return Promise.all(
        names.map(async (name) => ({ name, modifiedAt: (await stat(join(root, name))).mtime })),
      );
    },
  };
}
