// Laden und Speichern des Zustands im Browser-Speicher des Geräts.

import { emptyState } from './model.js';

export const STORAGE_KEY = 'fahrwerk-app/v1';
const BACKUP_PREFIX = `${STORAGE_KEY}/backup-`;

/**
 * Lädt den Zustand. Unlesbare Daten werden nie überschrieben, sondern
 * zusätzlich unter einem Sicherungsschlüssel abgelegt. Gelingt diese
 * Sicherung nicht, ist Speichern gesperrt (`canSave: false`), damit der
 * Originalschlüssel erhalten bleibt.
 * @returns {{state: object, error: null|'unreadable'|'unavailable', canSave: boolean}}
 */
export function load(store = globalThis.localStorage) {
  let raw;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch {
    return { state: emptyState(), error: 'unavailable', canSave: false };
  }
  if (raw === null) return { state: emptyState(), error: null, canSave: true };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.version === 1 && Array.isArray(parsed.bikes)) {
      return { state: parsed, error: null, canSave: true };
    }
  } catch {
    // fällt unten in den Fehlerfall
  }
  return { state: emptyState(), error: 'unreadable', canSave: backup(store, raw) };
}

/** Legt eine Sicherung an, falls es noch keine mit genau diesem Inhalt gibt. */
function backup(store, raw) {
  try {
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key?.startsWith(BACKUP_PREFIX) && store.getItem(key) === raw) return true;
    }
    store.setItem(BACKUP_PREFIX + Date.now(), raw);
    return true;
  } catch {
    return false;
  }
}

/** Speichert den Zustand. Wirft, wenn der Speicher voll oder gesperrt ist. */
export function save(state, store = globalThis.localStorage) {
  store.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export async function requestPersistence() {
  try {
    return (await navigator.storage?.persist?.()) === true;
  } catch {
    return false;
  }
}

/** true, wenn die App über das Homescreen-Symbol gestartet wurde. */
export function isStandalone() {
  return globalThis.matchMedia?.('(display-mode: standalone)').matches === true
    || globalThis.navigator?.standalone === true;
}
