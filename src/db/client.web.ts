/**
 * Web no-op implementation of `src/db/client.ts`.
 * Keeps `expo-sqlite` (and its `wa-sqlite.wasm` web worker) out of the web bundle.
 * Offline SQLite caching is native-only; on web, reads return empty/null so screens
 * seamlessly fetch live data from the API.
 */
interface RunResult {
  changes: number;
  lastInsertRowId: number;
}

interface PreparedStatementStub {
  executeAsync(...params: unknown[]): Promise<RunResult>;
  finalizeAsync(): Promise<void>;
}

interface WebDbStub {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: unknown[]): Promise<RunResult>;
  getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: unknown[]): Promise<T[]>;
  prepareAsync(source: string): Promise<PreparedStatementStub>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  withExclusiveTransactionAsync(task: (txn: WebDbStub) => Promise<void>): Promise<void>;
}

const emptyRunResult: RunResult = { changes: 0, lastInsertRowId: 0 };

const preparedStub: PreparedStatementStub = {
  async executeAsync() {
    return emptyRunResult;
  },
  async finalizeAsync() {},
};

export const db: WebDbStub = {
  async execAsync() {},
  async runAsync() {
    return emptyRunResult;
  },
  async getFirstAsync<T>() {
    return null as T | null;
  },
  async getAllAsync<T>() {
    return [] as T[];
  },
  async prepareAsync() {
    return preparedStub;
  },
  async withTransactionAsync(task) {
    await task();
  },
  async withExclusiveTransactionAsync(task) {
    await task(db);
  },
};

let queue: Promise<unknown> = Promise.resolve();

export function serialWrite<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
}
