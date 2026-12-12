const db = new Promise(res => {
  if (!globalThis.indexedDB) return res(null);
  const r = indexedDB.open('free-review', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result);
  r.onerror = () => res(null);
});
const run = async (mode, fn) => {
  const d = await db;
  if (!d) return undefined;
  return new Promise(res => {
    const req = fn(d.transaction('kv', mode).objectStore('kv'));
    req.onsuccess = () => res(req.result);
    req.onerror = () => res(undefined);
  });
};
export const cache = { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)) };
