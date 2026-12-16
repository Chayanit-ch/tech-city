/**
 * In-memory Firestore stand-in shared by the api/*.test.ts integration
 * tests — just enough surface (collection/doc/get/set/update/batch/
 * transaction) for api/progress.ts, api/submit.ts and api/admin.ts to run
 * against unmodified. Lives under api/_lib (not api/*.test.ts) so it's
 * shared test infrastructure, not a test file or a route itself.
 */
import { FieldValue } from "firebase-admin/firestore";

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !(v instanceof FieldValue) && !Array.isArray(v);
}

/**
 * Mirrors real Firestore's write semantics closely enough for tests:
 * FieldValue.increment() resolves against the previous value with no read
 * required (its internal `operand` is a stable, enumerable property across
 * SDK versions), and nested plain objects merge recursively — exactly how
 * `set(data, { merge: true })` treats a nested map like `optionCounts`.
 */
function resolveFieldValues(prev: unknown, incoming: unknown): unknown {
  if (incoming instanceof FieldValue) {
    const operand = (incoming as unknown as { operand: number }).operand;
    return (typeof prev === "number" ? prev : 0) + operand;
  }
  if (isPlainObject(incoming)) {
    const prevObj = isPlainObject(prev) ? prev : {};
    const result: Record<string, unknown> = { ...prevObj };
    for (const [k, v] of Object.entries(incoming)) {
      result[k] = resolveFieldValues(prevObj[k], v);
    }
    return result;
  }
  return incoming;
}

function mergeData(prev: Record<string, unknown>, incoming: Record<string, unknown>): Record<string, unknown> {
  const result = { ...prev };
  for (const [k, v] of Object.entries(incoming)) {
    result[k] = resolveFieldValues(prev[k], v);
  }
  return result;
}

export class FakeDoc {
  store: Map<string, Record<string, unknown>>;
  path: string;
  constructor(store: Map<string, Record<string, unknown>>, path: string) {
    this.store = store;
    this.path = path;
  }
  get id() {
    return this.path.split("/").pop()!;
  }
  async get() {
    const data = this.store.get(this.path);
    return { exists: data !== undefined, data: () => data, id: this.id };
  }
  async set(data: Record<string, unknown>, opts?: { merge?: boolean }) {
    const prev = this.store.get(this.path) ?? {};
    this.store.set(this.path, mergeData(opts?.merge ? prev : {}, data));
  }
  async update(data: Record<string, unknown>) {
    const prev = this.store.get(this.path) ?? {};
    this.store.set(this.path, mergeData(prev, data));
  }
  async delete() {
    this.store.delete(this.path);
  }
  collection(name: string) {
    return new FakeCollection(this.store, `${this.path}/${name}`);
  }
}

export class FakeCollection {
  store: Map<string, Record<string, unknown>>;
  path: string;
  constructor(store: Map<string, Record<string, unknown>>, path: string) {
    this.store = store;
    this.path = path;
  }
  doc(id?: string) {
    return new FakeDoc(this.store, `${this.path}/${id ?? Math.random().toString(36).slice(2, 8)}`);
  }
  async get() {
    const prefix = this.path + "/";
    const docs = [...this.store.entries()]
      .filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes("/"))
      .map(([p, data]) => ({ id: p.slice(prefix.length), data: () => data, exists: true, ref: new FakeDoc(this.store, p) }));
    return { docs, size: docs.length };
  }
}

interface FakeTx {
  get: (ref: FakeDoc) => ReturnType<FakeDoc["get"]>;
  update: (ref: FakeDoc, data: Record<string, unknown>) => void;
  set: (ref: FakeDoc, data: Record<string, unknown>, opts?: { merge?: boolean }) => void;
}

class FakeBatch {
  ops: (() => void)[] = [];
  update(ref: FakeDoc, data: Record<string, unknown>) {
    this.ops.push(() => void ref.update(data));
  }
  set(ref: FakeDoc, data: Record<string, unknown>, opts?: { merge?: boolean }) {
    this.ops.push(() => void ref.set(data, opts));
  }
  delete(ref: FakeDoc) {
    this.ops.push(() => void ref.delete());
  }
  async commit() {
    this.ops.forEach((op) => op());
  }
}

export class FakeDb {
  store = new Map<string, Record<string, unknown>>();
  collection(name: string) {
    return new FakeCollection(this.store, name);
  }
  batch() {
    return new FakeBatch();
  }
  async runTransaction<T>(fn: (tx: FakeTx) => Promise<T>): Promise<T> {
    // Real Firestore transactions require every read to happen before any
    // write in the same transaction — enforce that here too, so a handler
    // that violates it (reading after writing) fails locally under vitest
    // instead of only ever surfacing against real Firestore in production.
    let wrote = false;
    return fn({
      get: (ref: FakeDoc) => {
        if (wrote) throw new Error("FakeDb: transaction read attempted after a write — Firestore requires reads before writes.");
        return ref.get();
      },
      update: (ref: FakeDoc, data: Record<string, unknown>) => {
        wrote = true;
        void ref.update(data);
      },
      set: (ref: FakeDoc, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        wrote = true;
        void ref.set(data, opts);
      },
    });
  }
}
