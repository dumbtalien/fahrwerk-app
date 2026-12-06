// Start der App: Zustand halten, speichern, Bildschirme anzeigen.

import { load, save, requestPersistence, isStandalone } from './storage.js';
import * as model from './model.js';
import { parsePsi, parseClicks } from './format.js';
import { el } from './ui/dom.js';
import { renderMain } from './ui/main-view.js';
import { renderLog } from './ui/log-view.js';
import { renderEdit } from './ui/edit-view.js';

const root = document.getElementById('app');
const loaded = load();
let state = loaded.state;
let loadError = loaded.error;
// false, wenn gespeicherte Daten weder gelesen noch gesichert werden konnten:
// dann wird nichts gespeichert, damit das Original erhalten bleibt.
const canSave = loaded.canSave;
let saveError = false;
let flash = '';
let showInstallHint = !isStandalone();

/** Übernimmt einen neuen Zustand, speichert ihn und zeichnet neu. */
function commit(next, message = '') {
  state = next;
  if (canSave) {
    try {
      save(state);
      saveError = false;
    } catch {
      saveError = true;
    }
  }
  flash = message;
  render();
}

const mainActions = {
  selectBike(id) {
    commit(model.selectBike(state, id));
  },
  saveMeasurements(entries) {
    const filled = entries.filter(e => e.text.trim() !== '');
    if (filled.length === 0) return { ok: false, invalid: [], empty: true };
    const invalid = filled.filter(e => parsePsi(e.text) === null).map(e => e.elementId);
    if (invalid.length > 0) return { ok: false, invalid, empty: false };

    const bike = model.currentBike(state);
    const at = new Date().toISOString();
    let next = state;
    for (const e of filled) {
      next = model.addMeasurement(next, bike.id, e.elementId, parsePsi(e.text), e.pumped, at);
    }
    commit(next, 'Gespeichert ✓');
    return { ok: true, invalid: [], empty: false };
  },
};

const PSI_ERROR = 'Zieldruck: bitte einen Wert von 1 bis 600 psi eingeben.';
const CLICKS_ERROR = 'Rebound: bitte eine ganze Zahl von 0 bis 60 eingeben.';

/** Prüft Sollwert-Eingaben; gibt {psi, clicks} oder {error} zurück. */
function parseTargets(psiText, clicksText) {
  const psi = parsePsi(psiText);
  if (psi === null) return { error: PSI_ERROR };
  const clicks = parseClicks(clicksText);
  if (clicks === null) return { error: CLICKS_ERROR };
  return { psi, clicks };
}

const editActions = {
  addBike(name) {
    const trimmed = name.trim();
    if (!trimmed) return 'Bitte einen Namen eingeben.';
    commit(model.addBike(state, trimmed), `„${trimmed}“ angelegt ✓`);
    return null;
  },
  renameBike(id, name) {
    const trimmed = name.trim();
    if (!trimmed) return 'Der Name darf nicht leer sein.';
    commit(model.renameBike(state, id, trimmed), 'Umbenannt ✓');
    return null;
  },
  deleteBike(id) {
    commit(model.deleteBike(state, id), 'Bike gelöscht');
  },
  addElement(bikeId, type, psiText, clicksText) {
    const t = parseTargets(psiText, clicksText);
    if (t.error) return t.error;
    commit(model.addElement(state, bikeId, type, t.psi, t.clicks), 'Hinzugefügt ✓');
    return null;
  },
  removeElement(bikeId, elementId) {
    commit(model.removeElement(state, bikeId, elementId), 'Entfernt');
  },
  setTargets(bikeId, elementId, psiText, clicksText) {
    const t = parseTargets(psiText, clicksText);
    if (t.error) return t.error;
    commit(model.setTargets(state, bikeId, elementId, t.psi, t.clicks), 'Übernommen ✓');
    return null;
  },
};

function banners() {
  const list = [];
  if (!canSave) {
    list.push(el('div', { class: 'banner warn', role: 'alert' },
      loadError === 'unavailable'
        ? 'Der Speicher des Browsers ist nicht verfügbar. Änderungen werden nicht gespeichert.'
        : 'Gespeicherte Daten konnten nicht gelesen und nicht gesichert werden. Damit sie erhalten bleiben, wird nichts gespeichert. Ist der Speicher des iPhones voll?',
    ));
  } else if (loadError === 'unreadable') {
    list.push(el('div', { class: 'banner warn', role: 'alert' },
      'Gespeicherte Daten konnten nicht gelesen werden. Sie wurden gesichert und nicht überschrieben.',
      el('button', { type: 'button', class: 'icon', 'aria-label': 'Hinweis schließen', onClick: () => { loadError = null; render(); } }, '×'),
    ));
  }
  if (showInstallHint) {
    list.push(el('div', { class: 'banner info', role: 'note' },
      'Für sicheres Speichern: Teilen → Zum Home-Bildschirm, und die App dann über das Symbol öffnen.',
      el('button', { type: 'button', class: 'icon', 'aria-label': 'Hinweis schließen', onClick: () => { showInstallHint = false; render(); } }, '×'),
    ));
  }
  if (saveError) {
    list.push(el('div', { class: 'banner warn', role: 'alert' }, 'Speichern fehlgeschlagen. Ist der Speicher des iPhones voll?'));
  }
  return list;
}

export function render() {
  root.replaceChildren(...banners());
  const view = el('main', { class: 'view' });
  root.append(view);

  const [, route, bikeId, elementId] = location.hash.split('/');
  if (route === 'edit') {
    renderEdit(view, state, editActions);
  } else if (route === 'log') {
    const found = renderLog(view, state, bikeId, elementId, {
      deleteMeasurement: id => commit(model.deleteMeasurement(state, bikeId, elementId, id), 'Messung gelöscht'),
    });
    if (!found) {
      location.hash = '#/';
      return;
    }
  } else {
    renderMain(view, state, mainActions);
  }

  if (flash) {
    view.prepend(el('p', { class: 'toast', role: 'status' }, flash));
    flash = '';
  }
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
render();

requestPersistence();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // Ohne Service Worker läuft die App trotzdem, nur nicht offline.
  });
}
