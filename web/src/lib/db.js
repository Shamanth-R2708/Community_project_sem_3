import { openDB } from 'idb';
import { DB_NAME, SIM } from './env.js';

// Everything a device needs with no network lives here.
//   meta       the catalogue, and which "epoch" of the school this belongs to
//   items      lessons, quizzes and films in full; `kept` marks the chosen ones
//   blobs      PDFs, pictures, videos
//   profiles   people who have signed in on this device
//   outbox     quiz answers and reading progress not yet filed with the server
const STORES = ['meta', 'items', 'blobs', 'profiles', 'outbox'];
// Leave nothing behind from earlier simulations.
if (SIM) indexedDB.databases?.().then((all) => all.forEach((d) => { if (d.name.startsWith('pustaka-sim-') && !d.name.includes(SIM.id)) indexedDB.deleteDatabase(d.name); }));
export const idb = openDB(DB_NAME, 1, {
  upgrade(db) {
    db.createObjectStore('meta');
    db.createObjectStore('items', { keyPath: 'id' });
    db.createObjectStore('blobs');
    db.createObjectStore('profiles', { keyPath: 'id' });
    db.createObjectStore('outbox', { keyPath: 'id' }).createIndex('user', 'userId');
  },
});
export const getMeta = async (k) => (await idb).get('meta', k);
export const setMeta = async (k, v) => (await idb).put('meta', v, k);

/**
 * A full reset gives the school a new epoch. A device that belongs to an older
 * one empties itself, whether it hears at once or a week later. True if this
 * window belonged to the older school. Windows of one browser share the store,
 * and only the first of them finds it full, so each also remembers for itself.
 */
let mine = null;
export async function belongTo(epoch) {
  const tx = (await idb).transaction(STORES, 'readwrite');
  const old = await tx.objectStore('meta').get('epoch');
  const moved = mine ? mine !== epoch : !!old && old !== epoch;
  mine = epoch;
  if (old === epoch) { await tx.done; return moved; }
  if (old) await Promise.all(STORES.map((s) => tx.objectStore(s).clear()));
  await tx.objectStore('meta').put(epoch, 'epoch');
  await tx.done;
  return moved;
}
