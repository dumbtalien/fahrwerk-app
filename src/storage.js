// Laden und Speichern des Zustands im Browser-Speicher des Geräts.

import { emptyState } from './model.js';

export const STORAGE_KEY = 'fahrwerk-app/v1';
const BACKUP_PREFIX = `${STORAGE_KEY}/backup-`;

/**
 * Lädt den Zustand. Unlesbare Daten werden nie überschrieben, sondern
 * zusätzlich unter einem Sicherungsschlüssel abgelegt.
 * @returns {{state: object, error: null|'unreadable'}}
 */
export function load(store = globalThis.localStorage) {
  const raw = store.getItem(STORAGE_KEY);
  if (raw === null) return { state: emptyState(), error: null };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.version === 1 && Array.isArray(parsed.bikes)) {
      return { state: parsed, error: null };
    }
  } catch {
    // fällt unten in den Fehlerfall
  }
  store.setItem(BACKUP_PREFIX + Date.now(), raw);
  return { state: emptyState(), error: 'unreadable' };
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
