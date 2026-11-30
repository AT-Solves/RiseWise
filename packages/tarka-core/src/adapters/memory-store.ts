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
  return {
    get size() {
      return order.length;
    },
    append(input) {
      const record = TarkaRecord.parse(structuredClone(input));
      if (byId.has(record.id))
        throw new Error(`record ${record.id} already exists; records are append-only`);
      byId.set(record.id, record);
      order.push(record);
    },
    get<T extends RecordType>(type: T, id: Ulid): RecordOf<T> | undefined {
      const record = byId.get(id);
      return record?.type === type ? (structuredClone(record) as RecordOf<T>) : undefined;
    },
    list<T extends RecordType>(type: T): readonly RecordOf<T>[] {
      return order.filter((r) => r.type === type).map((r) => structuredClone(r) as RecordOf<T>);
    },
  };
}
