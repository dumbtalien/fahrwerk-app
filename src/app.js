// Start der App: Zustand halten, speichern, Bildschirme anzeigen.

import { load, save } from './storage.js';
import * as model from './model.js';
import { parsePsi } from './format.js';
import { el } from './ui/dom.js';
import { renderMain } from './ui/main-view.js';

const root = document.getElementById('app');
const loaded = load();
let state = loaded.state;
let loadError = loaded.error;
let saveError = false;
let flash = '';

/** Übernimmt einen neuen Zustand, speichert ihn und zeichnet neu. */
function commit(next, message = '') {
  state = next;
  try {
    save(state);
    saveError = false;
  } catch {
    saveError = true;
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

function banners() {
  const list = [];
  if (loadError === 'unreadable') {
    list.push(el('div', { class: 'banner warn', role: 'alert' },
      'Gespeicherte Daten konnten nicht gelesen werden. Sie wurden gesichert und nicht überschrieben.',
      el('button', { type: 'button', class: 'icon', 'aria-label': 'Hinweis schließen', onClick: () => { loadError = null; render(); } }, '×'),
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

  renderMain(view, state, mainActions);

  if (flash) {
    view.append(el('p', { class: 'toast', role: 'status' }, flash));
    flash = '';
  }
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
render();
