import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeLog } from '../src/pressure.js';

const m = (id, at, psi, pumped = false, targetPsiAtTime = 85) => ({ id, at, psi, pumped, targetPsiAtTime });

test('erste Messung hat keinen Verlust', () => {
  const [e] = computeLog([m('a', '2026-12-01T10:00:00', 82)]);
  assert.equal(e.lossPsi, null);
  assert.equal(e.days, null);
  assert.equal(e.deviationPsi, -3);
});

test('nach Aufpumpen wird ab Zieldruck gerechnet (Beispiel aus der Spec)', () => {
  const log = computeLog([m('a', '2026-12-01T10:00:00', 82, true), m('b', '2026-12-13T10:00:00', 80)]);
  assert.equal(log[0].id, 'b');
  assert.equal(log[0].lossPsi, -5);
  assert.equal(log[0].days, 12);
});

test('ohne Aufpumpen wird ab letzter Messung gerechnet', () => {
  const log = computeLog([m('a', '2026-12-01T10:00:00', 82, false), m('b', '2026-12-13T10:00:00', 80)]);
  assert.equal(log[0].lossPsi, -2);
});

test('damals gültiger Zieldruck zählt, nicht der heutige', () => {
  const log = computeLog([m('a', '2026-12-01T10:00:00', 82, true, 90), m('b', '2026-12-02T10:00:00', 88, false, 85)]);
  assert.equal(log[0].lossPsi, -2);
  assert.equal(log[0].deviationPsi, 3);
});

test('Löschen in der Mitte: Folgemessung rechnet gegen neuen Vorgänger', () => {
  const all = [m('a', '2026-12-01T10:00:00', 85), m('b', '2026-12-05T10:00:00', 70), m('c', '2026-12-09T10:00:00', 80)];
  const log = computeLog(all.filter(x => x.id !== 'b'));
  assert.equal(log[0].lossPsi, -5);
  assert.equal(log[0].days, 8);
});

test('gleicher Tag ergibt 0 Tage', () => {
  const log = computeLog([m('a', '2026-12-01T08:00:00', 85), m('b', '2026-12-01T20:00:00', 84)]);
  assert.equal(log[0].days, 0);
});

test('Ausgabe ist neueste zuerst', () => {
  const log = computeLog([m('a', '2026-12-01T10:00:00', 85), m('b', '2026-12-02T10:00:00', 84), m('c', '2026-12-03T10:00:00', 83)]);
  assert.deepEqual(log.map(e => e.id), ['c', 'b', 'a']);
});
