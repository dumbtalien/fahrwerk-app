// Hauptbildschirm: Sollwerte ablesen und gemessenen Druck eintragen.

import { el, TYPE_LABEL } from './dom.js';
import { currentBike } from '../model.js';
import { computeLog } from '../pressure.js';
import { formatPsi, formatLogEntry } from '../format.js';

/**
 * @param {HTMLElement} root
 * @param {object} state
 * @param {{selectBike(id:string):void,
 *          saveMeasurements(entries:{elementId:string,text:string,pumped:boolean}[]):{ok:boolean, invalid:string[], empty:boolean}}} actions
 */
export function renderMain(root, state, actions) {
  const bike = currentBike(state);
  const editButton = el('a', { class: 'button secondary', href: '#/edit' }, 'Bearbeiten');

  if (!bike) {
    root.append(
      el('header', { class: 'topbar' }, el('h1', {}, 'Fahrwerk'), editButton),
      el('section', { class: 'empty' },
        el('p', {}, 'Noch kein Bike angelegt.'),
        el('a', { class: 'button primary', href: '#/edit' }, 'Bike anlegen'),
      ),
    );
    return;
  }

  root.append(el('header', { class: 'topbar' }, bikeSwitcher(state, bike, actions), editButton));

  if (bike.elements.length === 0) {
    root.append(el('section', { class: 'empty' },
      el('p', {}, 'Für dieses Bike ist noch keine Gabel und kein Dämpfer angelegt.'),
      el('a', { class: 'button primary', href: '#/edit' }, 'Jetzt anlegen'),
    ));
    return;
  }

  const rows = bike.elements.map(element => elementCard(bike, element));
  const status = el('p', { class: 'status', role: 'status' });
  const form = el('form', { class: 'measure-form', novalidate: '' },
    rows.map(r => r.card),
    el('button', { class: 'button primary wide', type: 'submit' }, 'Speichern'),
    status,
  );

  form.addEventListener('submit', event => {
    event.preventDefault();
    const entries = rows.map(r => ({ elementId: r.elementId, text: r.input.value, pumped: r.checkbox.checked }));
    const result = actions.saveMeasurements(entries);
    for (const r of rows) {
      const bad = result.invalid.includes(r.elementId);
      r.input.classList.toggle('invalid', bad);
      r.error.textContent = bad ? 'Bitte Druck zwischen 1 und 600 psi eingeben' : '';
    }
    if (result.empty) status.textContent = 'Bitte mindestens einen gemessenen Druck eintragen.';
    else if (!result.ok) status.textContent = '';
  });

  root.append(form);
}

function bikeSwitcher(state, bike, actions) {
  const index = state.bikes.findIndex(b => b.id === bike.id);
  const count = state.bikes.length;
  const go = step => () => actions.selectBike(state.bikes[(index + step + count) % count].id);
  return el('div', { class: 'switcher' },
    count > 1 ? el('button', { class: 'icon', type: 'button', 'aria-label': 'Vorheriges Bike', onClick: go(-1) }, '◀') : null,
    el('h1', {}, bike.name),
    count > 1 ? el('button', { class: 'icon', type: 'button', 'aria-label': 'Nächstes Bike', onClick: go(1) }, '▶') : null,
  );
}

function elementCard(bike, element) {
  const inputId = `psi-${element.id}`;
  const input = el('input', {
    id: inputId, type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', placeholder: '–',
  });
  const checkbox = el('input', { type: 'checkbox' });
  const error = el('p', { class: 'field-error', 'aria-live': 'polite' });

  const log = computeLog(element.measurements);
  const last = log[0]
    ? (() => { const f = formatLogEntry(log[0]); return `Letzte Messung ${f.date}: ${f.text}`; })()
    : 'Noch keine Messung';

  const card = el('section', { class: 'card' },
    el('a', { class: 'card-head', href: `#/log/${bike.id}/${element.id}` },
      el('h2', {}, TYPE_LABEL[element.type]),
      el('span', { class: 'more' }, 'Protokoll ›'),
    ),
    el('div', { class: 'targets' },
      el('div', { class: 'target' }, el('span', { class: 'label' }, 'Ziel'), el('span', { class: 'big' }, `${formatPsi(element.targetPsi)} psi`)),
      el('div', { class: 'target' }, el('span', { class: 'label' }, 'Rebound'), el('span', { class: 'big' }, `${element.reboundClicks}`), el('span', { class: 'unit' }, 'Klicks von zu')),
    ),
    el('div', { class: 'measure' },
      el('label', { for: inputId }, 'Gemessen'),
      el('div', { class: 'with-unit' }, input, el('span', {}, 'psi')),
    ),
    error,
    el('label', { class: 'check' }, checkbox, ' auf Ziel aufgepumpt'),
    el('p', { class: 'last' }, last),
  );
  return { card, input, checkbox, error, elementId: element.id };
}
