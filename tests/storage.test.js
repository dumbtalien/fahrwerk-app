import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, load, save } from '../src/storage.js';
import { emptyState, addBike, addElement } from '../src/model.js';

function fakeStore(initial = {}) {
  return {
    data: { ...initial },
    getItem(k) { return Object.hasOwn(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    get length() { return Object.keys(this.data).length; },
    key(i) { return Object.keys(this.data)[i] ?? null; },
  };
}

const backupKeys = store => Object.keys(store.data).filter(k => k.startsWith('fahrwerk-app/v1/backup-'));

test('leerer Speicher ergibt leeren Zustand ohne Fehler', () => {
  const { state, error } = load(fakeStore());
  assert.equal(error, null);
  assert.deepEqual(state, emptyState());
});

test('save und load ergeben denselben Zustand', () => {
  const store = fakeStore();
  let s = addBike(emptyState(), 'Enduro', () => 'b1');
  s = addElement(s, 'b1', 'fork', 85, 8, () => 'f1');
  save(s, store);
  assert.ok(store.data[STORAGE_KEY]);
  assert.deepEqual(load(store), { state: s, error: null, canSave: true });
});

test('kaputtes JSON: nichts überschreiben, Rohdaten sichern', () => {
  const store = fakeStore({ [STORAGE_KEY]: '{kaputt' });
  const { state, error } = load(store);
  assert.equal(error, 'unreadable');
  assert.deepEqual(state, emptyState());
  assert.equal(store.data[STORAGE_KEY], '{kaputt');
  const keys = backupKeys(store);
  assert.equal(keys.length, 1);
  assert.equal(store.data[keys[0]], '{kaputt');
});

test('unbekannte Version gilt als unlesbar', () => {
  const store = fakeStore({ [STORAGE_KEY]: '{"version":2}' });
  assert.equal(load(store).error, 'unreadable');
  assert.equal(backupKeys(store).length, 1);
});

test('kein Objekt (z. B. "null") gilt als unlesbar', () => {
  assert.equal(load(fakeStore({ [STORAGE_KEY]: 'null' })).error, 'unreadable');
});

test('normaler Start: Speichern erlaubt', () => {
  assert.equal(load(fakeStore()).canSave, true);
});

test('Sicherung schlägt fehl (Speicher voll): kein Absturz, Speichern gesperrt', () => {
  const store = fakeStore({ [STORAGE_KEY]: '{kaputt' });
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  const result = load(store);
  assert.equal(result.error, 'unreadable');
  assert.equal(result.canSave, false);
  assert.equal(store.data[STORAGE_KEY], '{kaputt');
});

test('mit Sicherung darf wieder gespeichert werden', () => {
  assert.equal(load(fakeStore({ [STORAGE_KEY]: '{kaputt' })).canSave, true);
});

test('Speicher gesperrt (getItem wirft): kein Absturz', () => {
  const store = fakeStore();
  store.getItem = () => { throw new Error('SecurityError'); };
  const result = load(store);
  assert.equal(result.error, 'unavailable');
  assert.equal(result.canSave, false);
  assert.deepEqual(result.state, emptyState());
});

test('gleiche kaputte Daten werden nur einmal gesichert', () => {
  const store = fakeStore({ [STORAGE_KEY]: '{kaputt' });
  const realNow = Date.now;
  let t = 1000;
  Date.now = () => t++;
  try {
    load(store);
    load(store);
    load(store);
  } finally {
    Date.now = realNow;
  }
  assert.equal(backupKeys(store).length, 1);
});
