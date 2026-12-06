// Eingaben lesen und Protokoll-Texte formulieren.

const NUMBER_PATTERN = /^\d+(?:[.,]\d+)?$/;
const MINUS = '−';

/**
 * Liest einen Druck in psi. Komma oder Punkt als Dezimaltrenner.
 * @returns {number|null} auf eine Nachkommastelle gerundet, oder null wenn ungültig
 */
export function parsePsi(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!NUMBER_PATTERN.test(trimmed)) return null;
  const value = Math.round(Number(trimmed.replace(',', '.')) * 10) / 10;
  return value > 0 && value <= 600 ? value : null;
}

/**
 * Liest Rebound-Klicks (ganze Zahl 0–60).
 * @returns {number|null}
 */
export function parseClicks(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value <= 60 ? value : null;
}

/** 82 → "82", 82.5 → "82,5" */
export function formatPsi(n) {
  return String(Math.round(n * 10) / 10).replace('.', ',');
}

/** 13.12.2026 in lokaler Zeit */
export function formatDate(iso) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

function formatChange(lossPsi) {
  if (lossPsi < 0) return MINUS + formatPsi(-lossPsi);
  if (lossPsi > 0) return '+' + formatPsi(lossPsi);
  return '±0';
}

function formatDays(days) {
  if (days === 0) return 'heute';
  if (days === 1) return '1 Tag';
  return `${days} Tagen`;
}

function formatDeviation(deviationPsi) {
  if (deviationPsi < 0) return `${formatPsi(-deviationPsi)} unter Ziel`;
  if (deviationPsi > 0) return `${formatPsi(deviationPsi)} über Ziel`;
  return 'auf Ziel';
}

/**
 * Formuliert eine Protokoll-Zeile.
 * @param {{at:string, psi:number, pumped:boolean, lossPsi:number|null, days:number|null, deviationPsi:number}} e
 * @returns {{date:string, text:string}}
 */
export function formatLogEntry(e) {
  const parts = [`${formatPsi(e.psi)} psi`];
  if (e.lossPsi !== null) parts.push(`${formatChange(e.lossPsi)} seit ${formatDays(e.days)}`);
  parts.push(formatDeviation(e.deviationPsi));
  let text = parts.join(' · ');
  if (e.pumped) text += ' → aufgepumpt';
  return { date: formatDate(e.at), text };
}
