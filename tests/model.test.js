import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyState, addBike, renameBike, deleteBike, selectBike, currentBike,
  addElement, removeElement, setTargets, addMeasurement, deleteMeasurement,
} from '../src/model.js';

function ids() {
  let n = 0;
  return () => `id${++n}`;
}

/** Führt op aus und prüft, dass der Ausgangszustand unverändert bleibt. */
function pure(state, op) {
  const before = structuredClone(state);
  const next = op(state);
  assert.deepEqual(state, before, 'Ausgangszustand wurde verändert');
  return next;
}

function bikeWithFork() {
  const id = ids();
  let s = addBike(emptyState(), 'Enduro', id);
  s = addElement(s, 'id1', 'fork', 85, 8, id);
  return { s, id, bikeId: 'id1', forkId: 'id2' };
}

test('emptyState', () => {
  assert.deepEqual(emptyState(), { version: 1, lastBikeId: null, bikes: [] });
  assert.equal(currentBike(emptyState()), null);
});

test('addBike zweimal: zwei Bikes, lastBikeId ist das zweite', () => {
  const id = ids();
  let s = pure(emptyState(), st => addBike(st, 'Enduro', id));
  s = pure(s, st => addBike(st, 'Hardtail', id));
  assert.deepEqual(s.bikes.map(b => b.name), ['Enduro', 'Hardtail']);
  assert.equal(s.lastBikeId, 'id2');
  assert.equal(currentBike(s).name, 'Hardtail');
});

test('renameBike und selectBike', () => {
  const id = ids();
  let s = addBike(addBike(emptyState(), 'A', id), 'B', id);
  s = pure(s, st => renameBike(st, 'id1', 'Enduro'));
  assert.equal(s.bikes[0].name, 'Enduro');
  s = pure(s, st => selectBike(st, 'id1'));
  assert.equal(currentBike(s).name, 'Enduro');
});

test('currentBike fällt auf erstes Bike zurück, wenn lastBikeId unbekannt', () => {
  const id = ids();
  const s = { ...addBike(emptyState(), 'A', id), lastBikeId: 'weg' };
  assert.equal(currentBike(s).name, 'A');
});

test('deleteBike des zuletzt angesehenen Bikes', () => {
  const id = ids();
  let s = addBike(addBike(emptyState(), 'A', id), 'B', id);
  s = pure(s, st => deleteBike(st, 'id2'));
  assert.equal(currentBike(s).name, 'A');
  assert.equal(s.lastBikeId, 'id1');
  s = deleteBike(s, 'id1');
  assert.equal(currentBike(s), null);
  assert.equal(s.lastBikeId, null);
});

test('addElement: gleicher Typ zweimal wirft', () => {
  const { s } = bikeWithFork();
  assert.throws(() => addElement(s, 'id1', 'fork', 80, 5));
});

test('addElement: Gabel steht vor Dämpfer', () => {
  const id = ids();
  let s = addBike(emptyState(), 'Enduro', id);
  s = pure(s, st => addElement(st, 'id1', 'shock', 180, 10, id));
  s = pure(s, st => addElement(st, 'id1', 'fork', 85, 8, id));
  assert.deepEqual(s.bikes[0].elements.map(e => e.type), ['fork', 'shock']);
  assert.deepEqual(s.bikes[0].elements[0], { id: 'id3', type: 'fork', targetPsi: 85, reboundClicks: 8, measurements: [] });
});

test('removeElement', () => {
  const { s } = bikeWithFork();
  const next = pure(s, st => removeElement(st, 'id1', 'id2'));
  assert.equal(next.bikes[0].elements.length, 0);
});

test('Messung speichert damals gültigen Zieldruck', () => {
  const { s: s0, id } = bikeWithFork();
  let s = pure(s0, st => setTargets(st, 'id1', 'id2', 90, 8));
  s = pure(s, st => addMeasurement(st, 'id1', 'id2', 82, true, '2026-12-01T10:00:00.000Z', id));
  s = setTargets(s, 'id1', 'id2', 85, 9);
  const fork = s.bikes[0].elements[0];
  assert.equal(fork.targetPsi, 85);
  assert.equal(fork.reboundClicks, 9);
  assert.deepEqual(fork.measurements[0], { id: 'id3', at: '2026-12-01T10:00:00.000Z', psi: 82, pumped: true, targetPsiAtTime: 90 });
});

test('Messungen bleiben nach Zeit sortiert', () => {
  const { s: s0, id } = bikeWithFork();
  let s = addMeasurement(s0, 'id1', 'id2', 80, false, '2026-12-10T10:00:00.000Z', id);
  s = addMeasurement(s, 'id1', 'id2', 84, false, '2026-12-01T10:00:00.000Z', id);
  assert.deepEqual(s.bikes[0].elements[0].measurements.map(m => m.psi), [84, 80]);
});

test('deleteMeasurement', () => {
  const { s: s0, id } = bikeWithFork();
  let s = addMeasurement(s0, 'id1', 'id2', 80, false, '2026-12-10T10:00:00.000Z', id);
  s = addMeasurement(s, 'id1', 'id2', 84, false, '2026-12-11T10:00:00.000Z', id);
  s = pure(s, st => deleteMeasurement(st, 'id1', 'id2', 'id3'));
  assert.deepEqual(s.bikes[0].elements[0].measurements.map(m => m.id), ['id4']);
});
