import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePsi, parseClicks, formatPsi, formatLogEntry } from '../src/format.js';

test('parsePsi', () => {
  assert.equal(parsePsi('82'), 82);
  assert.equal(parsePsi(' 82,5 '), 82.5);
  assert.equal(parsePsi('82.5'), 82.5);
  assert.equal(parsePsi('600'), 600);
  assert.equal(parsePsi('82,56'), 82.6);
  for (const bad of ['', '  ', 'abc', '0', '-5', '601', '8,2,1', '82psi', null, undefined]) {
    assert.equal(parsePsi(bad), null, String(bad));
  }
});

test('parseClicks', () => {
  assert.equal(parseClicks('8'), 8);
  assert.equal(parseClicks(' 0 '), 0);
  assert.equal(parseClicks('60'), 60);
  for (const bad of ['', '-1', '61', '2,5', 'x']) assert.equal(parseClicks(bad), null, bad);
});

test('formatPsi', () => {
  assert.equal(formatPsi(82), '82');
  assert.equal(formatPsi(82.5), '82,5');
});

test('formatLogEntry mit Verlust', () => {
  const e = { at: '2026-12-13T10:00:00', psi: 80, pumped: false, lossPsi: -5, days: 12, deviationPsi: -5 };
  assert.equal(formatLogEntry(e).text, '80 psi · −5 seit 12 Tagen · 5 unter Ziel');
  assert.equal(formatLogEntry(e).date, '13.12.2026');
});

test('formatLogEntry Varianten', () => {
  const base = { at: '2026-12-13T10:00:00', psi: 85, pumped: false };
  assert.equal(formatLogEntry({ ...base, lossPsi: null, days: null, deviationPsi: 0 }).text, '85 psi · auf Ziel');
  assert.equal(formatLogEntry({ ...base, lossPsi: 2, days: 1, deviationPsi: 3 }).text, '85 psi · +2 seit 1 Tag · 3 über Ziel');
  assert.equal(formatLogEntry({ ...base, lossPsi: 0, days: 0, deviationPsi: 0 }).text, '85 psi · ±0 seit heute · auf Ziel');
  assert.equal(formatLogEntry({ ...base, pumped: true, lossPsi: -1, days: 3, deviationPsi: -1 }).text, '85 psi · −1 seit 3 Tagen · 1 unter Ziel → aufgepumpt');
  assert.equal(formatLogEntry({ ...base, psi: 82.5, lossPsi: -2.5, days: 3, deviationPsi: -2.5 }).text, '82,5 psi · −2,5 seit 3 Tagen · 2,5 unter Ziel');
});
