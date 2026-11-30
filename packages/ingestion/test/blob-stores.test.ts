import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { fileSystemBlobStore, memoryBlobStore } from "../src/adapters/blob-stores.js";
import { hashBytes } from "../src/bytes.js";
import type { BlobStore } from "../src/ports.js";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })));
});

async function tempStore(): Promise<{ store: BlobStore; dir: string }> {
  const dir = await mkdtemp(join(tmpdir(), "risewise-blobs-"));
  dirs.push(dir);
  return { store: fileSystemBlobStore(dir), dir };
}

const stores: [string, () => Promise<BlobStore>][] = [
  ["memory", async () => memoryBlobStore()],
  ["file system", async () => (await tempStore()).store],
];

describe.each(stores)("%s blob store", (_name, make) => {
  const bytes = new TextEncoder().encode("%PDF-1.7 original bytes");
  const sha = hashBytes(bytes);

  it("stores and returns the exact bytes", async () => {
    const store = await make();
    expect(await store.put(sha, bytes)).toBe("CREATED");
    expect(await store.get(sha)).toEqual(bytes);
  });

  it("recognises identical bytes without rewriting them", async () => {
    const store = await make();
    await store.put(sha, bytes);
    expect(await store.put(sha, bytes.slice())).toBe("ALREADY_PRESENT");
    expect(await store.get(sha)).toEqual(bytes);
  });

  it("refuses bytes that do not match the declared hash", async () => {
    const store = await make();
    await expect(store.put(sha, new TextEncoder().encode("other"))).rejects.toThrow(/do not match/);
    expect(await store.get(sha)).toBeUndefined();
  });

  it("returns a copy, so callers cannot alter stored bytes", async () => {
    const store = await make();
    await store.put(sha, bytes);
    const copy = await store.get(sha);
    if (copy === undefined) throw new Error("missing");
    copy[0] = 0;
    expect(await store.get(sha)).toEqual(bytes);
  });
});

describe("file-system blob store", () => {
  it("writes files read-only, named by their SHA-256", async () => {
    const { store, dir } = await tempStore();
    const bytes = new TextEncoder().encode("%PDF-1.7 read only");
    const sha = hashBytes(bytes);
    await store.put(sha, bytes);
    const info = await stat(join(dir, sha));
    expect(info.mode & 0o222).toBe(0);
  });
});
