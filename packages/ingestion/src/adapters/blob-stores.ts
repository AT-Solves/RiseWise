import { constants } from "node:fs";
import { mkdir, open, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Sha256Hex } from "@risewise/core";
import { hashBytes } from "../bytes.js";
import type { StoreResult } from "../model.js";
import type { BlobStore } from "../ports.js";

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function checkHash(sha256: Sha256Hex, bytes: Uint8Array): void {
  if (hashBytes(bytes) !== sha256) throw new Error("bytes do not match the declared SHA-256");
}

/** In-memory, write-once store (tests and single-process use). Holds its own copies. */
export function memoryBlobStore(): BlobStore & { readonly size: number } {
  const blobs = new Map<string, Uint8Array>();
  return {
    get size() {
      return blobs.size;
    },
    async put(sha256, bytes): Promise<StoreResult> {
      checkHash(sha256, bytes);
      const existing = blobs.get(sha256);
      if (existing !== undefined) {
        if (!equalBytes(existing, bytes))
          throw new Error("stored bytes differ from new bytes with the same hash");
        return "ALREADY_PRESENT";
      }
      blobs.set(sha256, bytes.slice());
      return "CREATED";
    },
    async get(sha256) {
      return blobs.get(sha256)?.slice();
    },
  };
}

/**
 * Local file-system, content-addressed, write-once store: one file per SHA-256.
 * Files are created exclusively and never overwritten.
 */
export function fileSystemBlobStore(directory: string): BlobStore {
  const pathOf = (sha256: Sha256Hex) => join(directory, sha256);
  return {
    async put(sha256, bytes): Promise<StoreResult> {
      checkHash(sha256, bytes);
      await mkdir(directory, { recursive: true });
      try {
        const handle = await open(
          pathOf(sha256),
          constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL,
          0o444,
        );
        try {
          await handle.writeFile(bytes);
        } finally {
          await handle.close();
        }
        return "CREATED";
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        const existing = new Uint8Array(await readFile(pathOf(sha256)));
        if (!equalBytes(existing, bytes))
          throw new Error("stored bytes differ from new bytes with the same hash");
        return "ALREADY_PRESENT";
      }
    },
    async get(sha256) {
      try {
        return new Uint8Array(await readFile(pathOf(sha256)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
    },
  };
}
