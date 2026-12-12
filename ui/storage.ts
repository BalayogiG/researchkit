import * as db from "idb-keyval";
let store: ReturnType<typeof db.createStore> | undefined;
const current = () =>
  process.env.NEXT_PUBLIC_BASE_PATH
    ? (store ??= db.createStore("researchkit", "drafts"))
    : undefined;
export const get = <T = any>(key: string) => db.get<T>(key, current());
export const set = (key: string, value: unknown) =>
  db.set(key, value, current());
export const clear = () => db.clear(current());
