import Dexie, { liveQuery, type Table } from "dexie";
import { emptyProgress, mergeProgress, progressSchema, readLegacyProgress, type Progress } from "./data";

const legacyKey = "sadsol.ml.progress.v1";
const fallbackKey = "sadsol.ml.progress.v2";
type Record = { key: "guest"; progress: Progress };
type Update = (previous: Progress) => Progress;
export type ProgressStorage = {
  mode: "indexeddb" | "localstorage" | "memory";
  read: () => Promise<Progress>;
  update: (apply: Update) => Promise<Progress>;
  subscribe: (listener: (value: Progress) => void) => () => void;
};

class LearningDatabase extends Dexie {
  records!: Table<Record, Record["key"]>;

  constructor() {
    super("sadsol-ml");
    this.version(1).stores({ records: "key" });
  }
}

let storage: Promise<ProgressStorage> | undefined;

function readLocal(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function discardLocal(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function fallbackProgress(): Progress | undefined {
  try {
    const result = progressSchema.safeParse(JSON.parse(readLocal(fallbackKey) ?? "null"));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}

async function openIndexedDB(): Promise<ProgressStorage> {
  const database = new LearningDatabase();
  const legacy = readLocal(legacyKey);
  const fallback = fallbackProgress();
  const read = async () => (await database.records.get("guest"))?.progress ?? emptyProgress;

  const update: ProgressStorage["update"] = (apply) => database.transaction("rw", database.records, async () => {
    const previous = await read();
    const next = apply(previous);
    if (next !== previous) {
      const progress = progressSchema.parse(next);
      await database.records.put({ key: "guest", progress });
      return progress;
    }
    return previous;
  });

  try {
    await database.open();
    if (fallback || legacy !== null) {
      await update((current) => mergeProgress(current, fallback ?? readLegacyProgress(legacy)));
      discardLocal(fallbackKey);
      discardLocal(legacyKey);
    }
  } catch (error) {
    database.close();
    throw error;
  }

  return {
    mode: "indexeddb",
    read,
    update,
    subscribe(listener) {
      const subscription = liveQuery(read).subscribe({ next: listener, error: () => {} });
      return () => subscription.unsubscribe();
    },
  };
}

function openFallback(): ProgressStorage {
  let mode: ProgressStorage["mode"] = "localstorage";
  let progress = fallbackProgress() ?? readLegacyProgress(readLocal(legacyKey));
  try {
    localStorage.setItem(fallbackKey, JSON.stringify(progress));
    discardLocal(legacyKey);
  } catch {
    mode = "memory";
  }

  const listeners = new Set<(value: Progress) => void>();
  const read = () => mode === "localstorage" ? fallbackProgress() ?? progress : progress;
  return {
    mode,
    async read() { return read(); },
    async update(apply) {
      const next = progressSchema.parse(apply(read()));
      if (mode === "localstorage") localStorage.setItem(fallbackKey, JSON.stringify(next));
      progress = next;
      listeners.forEach((listener) => listener(next));
      return next;
    },
    subscribe(listener) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === fallbackKey) listener(read());
      };
      listeners.add(listener);
      if (mode === "localstorage") window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
  };
}

export function openProgressStorage() {
  storage ??= openIndexedDB().catch(openFallback);
  return storage;
}
