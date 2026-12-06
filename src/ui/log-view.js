// Druck-Protokoll eines Federelements.

import { el, TYPE_LABEL } from './dom.js';
import { computeLog } from '../pressure.js';
import { formatPsi, formatLogEntry } from '../format.js';

/**
 * @param {HTMLElement} root
 * @param {object} state
 * @param {string} bikeId
 * @param {string} elementId
 * @param {{deleteMeasurement(id:string):void}} actions
 * @returns {boolean} false, wenn Bike oder Federelement nicht existieren
 */
export function renderLog(root, state, bikeId, elementId, actions) {
  const bike = state.bikes.find(b => b.id === bikeId);
  const element = bike?.elements.find(e => e.id === elementId);
  if (!element) return false;

  root.append(
    el('header', { class: 'topbar' },
      el('a', { class: 'button secondary', href: '#/' }, '‹ Zurück'),
    ),
    el('h1', {}, `${bike.name} · ${TYPE_LABEL[element.type]}`),
    el('p', { class: 'subtitle' }, `Ziel ${formatPsi(element.targetPsi)} psi · Rebound ${element.reboundClicks} Klicks von zu`),
  );

  const entries = computeLog(element.measurements);
  if (entries.length === 0) {
    root.append(el('section', { class: 'empty' }, el('p', {}, 'Noch keine Messung')));
    return true;
  }

  root.append(el('ul', { class: 'log' }, entries.map(entry => {
    const { date, text } = formatLogEntry(entry);
    return el('li', {},
      el('span', { class: 'date' }, date),
      el('span', { class: 'text' }, text),
      el('button', {
        class: 'button danger small',
        type: 'button',
        'aria-label': `Messung vom ${date} löschen`,
        onClick: () => {
          if (confirm(`Messung vom ${date} löschen?`)) actions.deleteMeasurement(entry.id);
        },
      }, 'Löschen'),
    );
  })));
  return true;
}
