// Bearbeiten: Bikes, Gabel/Dämpfer und Sollwerte.
// Aktionen geben eine Fehlermeldung (string) zurück oder null bei Erfolg.

import { el, TYPE_LABEL } from './dom.js';
import { formatPsi } from '../format.js';

/**
 * @param {HTMLElement} root
 * @param {object} state
 * @param {{addBike(name:string):string|null, renameBike(id:string,name:string):string|null, deleteBike(id:string):void,
 *          addElement(bikeId:string,type:'fork'|'shock',psiText:string,clicksText:string):string|null,
 *          removeElement(bikeId:string,elementId:string):void,
 *          setTargets(bikeId:string,elementId:string,psiText:string,clicksText:string):string|null}} actions
 */
export function renderEdit(root, state, actions) {
  root.append(el('header', { class: 'topbar' },
    el('h1', {}, 'Bearbeiten'),
    el('a', { class: 'button primary', href: '#/' }, 'Fertig'),
  ));

  for (const bike of state.bikes) root.append(bikeSection(bike, actions));

  const nameInput = el('input', { type: 'text', class: 'wide-input', placeholder: 'Name, z. B. Enduro', 'aria-label': 'Name des neuen Bikes' });
  const error = el('p', { class: 'form-error', role: 'alert' });
  root.append(el('form', { class: 'edit-bike', onSubmit: event => {
    event.preventDefault();
    error.textContent = actions.addBike(nameInput.value) ?? '';
  } },
    el('h2', {}, 'Neues Bike'),
    el('div', { class: 'row' }, nameInput),
    error,
    el('button', { class: 'button secondary', type: 'submit' }, 'Bike hinzufügen'),
  ));
}

function bikeSection(bike, actions) {
  const nameInput = el('input', { type: 'text', class: 'wide-input', value: bike.name, 'aria-label': 'Name des Bikes' });
  const nameError = el('p', { class: 'form-error', role: 'alert' });
  // Umbenennen nur per Knopf/Enter: Ein automatisches Speichern beim Verlassen
  // des Feldes würde den Bildschirm neu aufbauen und Eingaben in anderen
  // Feldern samt dem nächsten Tipp verwerfen.
  const renameForm = el('form', { class: 'row', onSubmit: event => {
    event.preventDefault();
    nameError.textContent = actions.renameBike(bike.id, nameInput.value) ?? '';
  } },
    nameInput,
    el('button', { class: 'button secondary small', type: 'submit' }, 'Umbenennen'),
  );

  const section = el('section', { class: 'edit-bike' },
    renameForm,
    nameError,
    bike.elements.map(element => elementForm(bike, element, actions)),
  );

  for (const type of ['fork', 'shock']) {
    if (!bike.elements.some(e => e.type === type)) section.append(newElementForm(bike, type, actions));
  }

  section.append(el('div', { class: 'row' },
    el('button', { class: 'button danger', type: 'button', onClick: () => {
      if (confirm(`„${bike.name}“ mit allen Messungen löschen?`)) actions.deleteBike(bike.id);
    } }, 'Bike löschen'),
  ));
  return section;
}

function targetFields(prefix, psiValue = '', clicksValue = '') {
  const psi = el('input', { type: 'text', inputmode: 'decimal', id: `${prefix}-psi`, value: psiValue, autocomplete: 'off' });
  const clicks = el('input', { type: 'text', inputmode: 'numeric', id: `${prefix}-clicks`, value: clicksValue, autocomplete: 'off' });
  const rows = [
    el('div', { class: 'row' }, el('label', { for: `${prefix}-psi` }, 'Zieldruck'), psi, el('span', {}, 'psi')),
    el('div', { class: 'row' }, el('label', { for: `${prefix}-clicks` }, 'Rebound'), clicks, el('span', {}, 'Klicks von zu')),
  ];
  return { psi, clicks, rows };
}

function elementForm(bike, element, actions) {
  const fields = targetFields(`edit-${element.id}`, formatPsi(element.targetPsi), String(element.reboundClicks));
  const error = el('p', { class: 'form-error', role: 'alert' });
  return el('form', { class: 'edit-element', onSubmit: event => {
    event.preventDefault();
    error.textContent = actions.setTargets(bike.id, element.id, fields.psi.value, fields.clicks.value) ?? '';
  } },
    el('h2', {}, TYPE_LABEL[element.type]),
    fields.rows,
    error,
    el('div', { class: 'row' },
      el('button', { class: 'button secondary small', type: 'submit' }, 'Übernehmen'),
      el('button', { class: 'button danger small', type: 'button', onClick: () => {
        if (confirm(`${TYPE_LABEL[element.type]} von „${bike.name}“ mit allen Messungen entfernen?`)) {
          actions.removeElement(bike.id, element.id);
        }
      } }, 'Entfernen'),
    ),
  );
}

function newElementForm(bike, type, actions) {
  const fields = targetFields(`new-${bike.id}-${type}`);
  const error = el('p', { class: 'form-error', role: 'alert' });
  const form = el('form', { class: 'edit-element', hidden: true, onSubmit: event => {
    event.preventDefault();
    error.textContent = actions.addElement(bike.id, type, fields.psi.value, fields.clicks.value) ?? '';
  } },
    el('h2', {}, `${TYPE_LABEL[type]} hinzufügen`),
    fields.rows,
    error,
    el('button', { class: 'button secondary small', type: 'submit' }, 'Hinzufügen'),
  );
  const open = el('button', { class: 'button secondary small', type: 'button', onClick: () => {
    form.hidden = false;
    open.hidden = true;
    fields.psi.focus();
  } }, `${TYPE_LABEL[type]} hinzufügen`);
  return el('div', { class: 'new-element' }, open, form);
}
