import type { Ulid } from "@risewise/core";
import { type RecordOf, type RecordType, TarkaRecord } from "../records.js";
import type { TarkaStore } from "../store.js";

/**
 * In-memory, append-only store. Records are validated on append, stored as
 * private copies and returned as copies, so callers cannot alter history.
 */
export function memoryTarkaStore(): TarkaStore & { readonly size: number } {
  const byId = new Map<string, TarkaRecord>();
  const order: TarkaRecord[] = [];

  function appendAll(inputs: readonly TarkaRecord[]): void {
    // Validate and check every record before writing any of them.
    const records = inputs.map((r) => TarkaRecord.parse(structuredClone(r)));
    const seen = new Set<string>();
    for (const record of records) {
      if (byId.has(record.id) || seen.has(record.id))
        throw new Error(`record ${record.id} already exists; records are append-only`);
      seen.add(record.id);
    }
    for (const record of records) {
      byId.set(record.id, record);
      order.push(record);
    }
  }

  return {
    get size() {
      return order.length;
    },
    append(input) {
      appendAll([input]);
    },
    appendAll,
    get<T extends RecordType>(type: T, id: Ulid): RecordOf<T> | undefined {
      const record = byId.get(id);
      return record?.type === type ? (structuredClone(record) as RecordOf<T>) : undefined;
    },
    list<T extends RecordType>(type: T): readonly RecordOf<T>[] {
      return order.filter((r) => r.type === type).map((r) => structuredClone(r) as RecordOf<T>);
    },
  };
}
