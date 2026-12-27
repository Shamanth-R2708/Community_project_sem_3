import { openDB } from 'idb';

// Everything a device needs with no network lives here.
//   meta       small settings and the catalogue (one per viewer scope)
//   items      books, notes and quizzes in full
//   blobs      PDFs, videos, audio
//   profiles   children who have signed in on this device
//   outbox     quiz answers and reading progress not yet filed with the server
export const idb = openDB('pustaka', 1, {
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
