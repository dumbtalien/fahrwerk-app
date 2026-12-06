// Zustandsänderungen als reine Funktionen: Sie verändern den übergebenen
// Zustand nie, sondern geben einen neuen zurück.

const defaultId = () => crypto.randomUUID();
const TYPE_ORDER = { fork: 0, shock: 1 };

export function emptyState() {
  return { version: 1, lastBikeId: null, bikes: [] };
}

export function currentBike(state) {
  return state.bikes.find(b => b.id === state.lastBikeId) ?? state.bikes[0] ?? null;
}

export function addBike(state, name, newId = defaultId) {
  const bike = { id: newId(), name, elements: [] };
  return { ...state, bikes: [...state.bikes, bike], lastBikeId: bike.id };
}

export function renameBike(state, bikeId, name) {
  return mapBike(state, bikeId, bike => ({ ...bike, name }));
}

export function deleteBike(state, bikeId) {
  const bikes = state.bikes.filter(b => b.id !== bikeId);
  const lastBikeId = state.lastBikeId === bikeId ? (bikes[0]?.id ?? null) : state.lastBikeId;
  return { ...state, bikes, lastBikeId };
}

export function selectBike(state, bikeId) {
  return { ...state, lastBikeId: bikeId };
}

export function addElement(state, bikeId, type, targetPsi, reboundClicks, newId = defaultId) {
  return mapBike(state, bikeId, bike => {
    if (bike.elements.some(e => e.type === type)) {
      throw new Error(`Bike hat bereits ein Federelement vom Typ ${type}`);
    }
    const element = { id: newId(), type, targetPsi, reboundClicks, measurements: [] };
    const elements = [...bike.elements, element].sort((a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type]);
    return { ...bike, elements };
  });
}

export function removeElement(state, bikeId, elementId) {
  return mapBike(state, bikeId, bike => ({
    ...bike,
    elements: bike.elements.filter(e => e.id !== elementId),
  }));
}

export function setTargets(state, bikeId, elementId, targetPsi, reboundClicks) {
  return mapElement(state, bikeId, elementId, el => ({ ...el, targetPsi, reboundClicks }));
}

export function addMeasurement(state, bikeId, elementId, psi, pumped, at, newId = defaultId) {
  return mapElement(state, bikeId, elementId, el => {
    const measurement = { id: newId(), at, psi, pumped, targetPsiAtTime: el.targetPsi };
    const measurements = [...el.measurements, measurement].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    return { ...el, measurements };
  });
}

export function deleteMeasurement(state, bikeId, elementId, measurementId) {
  return mapElement(state, bikeId, elementId, el => ({
    ...el,
    measurements: el.measurements.filter(m => m.id !== measurementId),
  }));
}

function mapBike(state, bikeId, fn) {
  return { ...state, bikes: state.bikes.map(b => (b.id === bikeId ? fn(b) : b)) };
}

function mapElement(state, bikeId, elementId, fn) {
  return mapBike(state, bikeId, bike => ({
    ...bike,
    elements: bike.elements.map(e => (e.id === elementId ? fn(e) : e)),
  }));
}
