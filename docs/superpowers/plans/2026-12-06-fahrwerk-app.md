# Fahrwerk-App – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** Eine offline-fähige Web-App fürs iPhone-Homescreen, die pro Bike Zieldruck und Rebound von Gabel und Dämpfer zeigt und gemessene Drücke mit Verlustrechnung protokolliert.

**Architektur:** Reines HTML/CSS/JavaScript mit ES-Modulen, ohne Framework und ohne Build-Schritt, damit GitHub Pages die Dateien direkt ausliefert. Die Logik liegt in reinen Funktionen (`src/pressure.js`, `src/format.js`, `src/model.js`, `src/storage.js`), die mit Node getestet werden. Die Oberfläche (`src/ui/*`) rendert aus dem Zustand und wird im Browser geprüft. Gespeichert wird als JSON in `localStorage`, ein Service Worker macht die App offline-fähig.

**Technik:** HTML, CSS, JavaScript (ES2022, Module), `node --test` mit `node:assert/strict` für Tests (Node.js LTS), GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-06-fahrwerk-app-design.md`

## Globale Vorgaben

- Druck immer in **psi**, Rebound in **Klicks von geschlossen**; kein bar-Umschalter.
- Pro Bike höchstens eine Gabel (`fork`) und höchstens einen Dämpfer (`shock`).
- Kein Server, kein Konto, keine Netzwerkanfragen außer dem Laden der eigenen App-Dateien.
- Sollwerte (Zieldruck, Rebound) nur über den Bearbeiten-Bildschirm änderbar, nie auf dem Hauptbildschirm.
- Löschen von Messungen nur im Protokoll, mit Rückfrage (`confirm`).
- Häkchen „auf Ziel aufgepumpt“ standardmäßig **nicht** gesetzt.
- Jede Messung speichert den damals gültigen Zieldruck (`targetPsiAtTime`).
- Oberflächentexte auf Deutsch; Minuszeichen in Anzeigen ist `−` (U+2212).
- Keine Abhängigkeiten zur Laufzeit; keine npm-Pakete (auch nicht für Tests).
- Läuft aus dem Repo-Wurzelverzeichnis auf `https://dumbtalien.github.io/fahrwerk-app/` → alle Pfade relativ (`./…`).

## Review Focus

1. **Deutsche Kommazahl** „82,5“ von der iOS-Tastatur → wird als 82.5 gelesen, nicht verworfen oder als 82 abgeschnitten. (Test in Task 2)
2. **Leeres oder ungültiges Feld beim Speichern** („“, „abc“, „0“, „-5“) → für dieses Federelement wird nichts gespeichert, insbesondere kein 0 oder NaN. (Tests in Task 2 und Task 5)
3. **Messung in der Mitte löschen** → der Verlust der folgenden Messung wird gegen die neue Vorgängermessung neu berechnet. (Test in Task 1)
4. **Zuletzt angesehenes Bike gelöscht** → die App öffnet ein anderes Bike oder den Leerzustand statt eines Fehlers. (Test in Task 3)
5. **Gespeicherte Daten unlesbar** (kaputtes JSON) → nichts wird überschrieben, Rohdaten bleiben unter einem Sicherungsschlüssel, die App zeigt einen Hinweis. (Test in Task 4)

---

## Datenformat (gilt für alle Tasks)

```js
// Zustand, wie er in localStorage unter dem Schlüssel "fahrwerk-app/v1" liegt
{
  version: 1,
  lastBikeId: string | null,
  bikes: [{
    id: string,
    name: string,
    elements: [{                     // 0–2 Einträge, höchstens ein 'fork', ein 'shock'
      id: string,
      type: 'fork' | 'shock',
      targetPsi: number,             // > 0
      reboundClicks: number,         // ganze Zahl ≥ 0
      measurements: [{               // aufsteigend nach `at` sortiert
        id: string,
        at: string,                  // ISO-8601
        psi: number,                 // > 0
        pumped: boolean,
        targetPsiAtTime: number
      }]
    }]
  }]
}
```

## Dateien

| Datei | Zuständigkeit |
|---|---|
| `package.json` | `"type": "module"`, Skript `"test": "node --test tests/"` |
| `src/pressure.js` | Verlustrechnung für das Protokoll |
| `src/format.js` | Eingaben lesen (psi, Klicks), Protokoll-Zeilen formulieren |
| `src/model.js` | Zustandsänderungen als reine Funktionen |
| `src/storage.js` | Laden/Speichern in `localStorage`, Fehlerfall, dauerhafter Speicher |
| `src/app.js` | Start, Routing über `location.hash`, Neu-Rendern |
| `src/ui/main-view.js` | Hauptbildschirm |
| `src/ui/log-view.js` | Protokoll eines Federelements |
| `src/ui/edit-view.js` | Bikes und Sollwerte bearbeiten |
| `index.html`, `styles.css` | Gerüst und Gestaltung |
| `manifest.webmanifest`, `sw.js`, `icons/*` | Homescreen und Offline |
| `tests/*.test.js` | Node-Tests der Logik |

---

### Task 1: Projektgerüst und Verlustrechnung

**Files:**
- Create: `package.json`, `.gitignore` (`node_modules/`), `src/pressure.js`
- Test: `tests/pressure.test.js`

**Interfaces:**
- Produces: `computeLog(measurements: Measurement[]): LogEntry[]`
  - Eingabe aufsteigend nach `at` sortiert; Ausgabe **neueste zuerst**.
  - `LogEntry = { id, at, psi, pumped, lossPsi: number | null, days: number | null, deviationPsi: number }`
  - `lossPsi` = `psi − Ausgangswert` (negativ = Verlust); Ausgangswert = `prev.targetPsiAtTime`, wenn `prev.pumped`, sonst `prev.psi`; für die erste Messung `null`.
  - `days` = ganze Kalendertage zwischen `prev.at` und `at` in lokaler Zeit (`null` für die erste Messung).
  - `deviationPsi` = `psi − targetPsiAtTime`.

- [ ] **Step 1: Node.js installieren (falls `node --version` fehlschlägt)**

Run: `winget install --id OpenJS.NodeJS.LTS -e`, danach neues Terminal.
Expected: `node --version` gibt `v22.x` oder neuer aus.

- [ ] **Step 2: Failing Tests schreiben** in `tests/pressure.test.js`

```js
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
```

- [ ] **Step 3: Tests laufen lassen** – Run: `npm test` – Expected: FAIL (Modul `src/pressure.js` fehlt)

- [ ] **Step 4: `computeLog` in `src/pressure.js` implementieren** (Tage über lokale Mitternacht beider Daten, `Math.round` der Differenz in Tagen gegen Sommerzeit-Sprünge)

- [ ] **Step 5: Tests laufen lassen** – Run: `npm test` – Expected: alle PASS

- [ ] **Step 6: Commit** – `git add package.json .gitignore src/pressure.js tests/pressure.test.js; git commit -m "Verlustrechnung für das Druck-Protokoll"`

---

### Task 2: Eingaben lesen und Protokoll-Texte

**Files:**
- Create: `src/format.js`
- Test: `tests/format.test.js`

**Interfaces:**
- Consumes: `LogEntry` aus Task 1
- Produces:
  - `parsePsi(text: string): number | null` – akzeptiert Komma und Punkt, trimmt Leerzeichen; gültig ist `0 < x ≤ 600`, sonst `null`; bis zu einer Nachkommastelle wird übernommen.
  - `parseClicks(text: string): number | null` – ganze Zahl `0…60`, sonst `null`.
  - `formatPsi(n: number): string` – `82` → `"82"`, `82.5` → `"82,5"`.
  - `formatLogEntry(e: LogEntry): { date: string, text: string }` – `date` im Format `"13.12.2026"`; `text` siehe Tests.

- [ ] **Step 1: Failing Tests schreiben** in `tests/format.test.js`

```js
test('parsePsi', () => {
  assert.equal(parsePsi('82'), 82);
  assert.equal(parsePsi(' 82,5 '), 82.5);
  assert.equal(parsePsi('82.5'), 82.5);
  for (const bad of ['', '  ', 'abc', '0', '-5', '601', '8,2,1']) assert.equal(parsePsi(bad), null, bad);
});

test('parseClicks', () => {
  assert.equal(parseClicks('8'), 8);
  assert.equal(parseClicks('0'), 0);
  for (const bad of ['', '-1', '61', '2,5', 'x']) assert.equal(parseClicks(bad), null, bad);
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
```
(Imports wie in Task 1.)

- [ ] **Step 2: Tests laufen lassen** – Expected: FAIL
- [ ] **Step 3: `src/format.js` implementieren**
- [ ] **Step 4: Tests laufen lassen** – Expected: alle PASS
- [ ] **Step 5: Commit** – `git commit -m "Eingaben lesen und Protokoll-Texte"`

---

### Task 3: Zustandsänderungen

**Files:**
- Create: `src/model.js`
- Test: `tests/model.test.js`

**Interfaces:**
- Alle Funktionen sind rein: sie ändern `state` nicht, sondern geben einen neuen Zustand zurück. IDs kommen aus dem optionalen letzten Parameter `newId = () => crypto.randomUUID()`.
- Produces:
  - `emptyState(): State`
  - `addBike(state, name: string, newId?): State` – setzt `lastBikeId` auf das neue Bike.
  - `renameBike(state, bikeId, name): State`
  - `deleteBike(state, bikeId): State` – war es `lastBikeId`, wird das erste verbleibende Bike (oder `null`) gewählt.
  - `selectBike(state, bikeId): State`
  - `currentBike(state): Bike | null` – Bike zu `lastBikeId`, sonst erstes Bike, sonst `null`.
  - `addElement(state, bikeId, type: 'fork'|'shock', targetPsi, reboundClicks, newId?): State` – wirft `Error`, wenn der Typ am Bike schon existiert. Gabel wird immer vor Dämpfer einsortiert.
  - `removeElement(state, bikeId, elementId): State`
  - `setTargets(state, bikeId, elementId, targetPsi, reboundClicks): State`
  - `addMeasurement(state, bikeId, elementId, psi, pumped: boolean, at: string, newId?): State` – speichert `targetPsiAtTime` = aktueller `targetPsi`; hält die Liste nach `at` sortiert.
  - `deleteMeasurement(state, bikeId, elementId, measurementId): State`

- [ ] **Step 1: Failing Tests schreiben** in `tests/model.test.js` – je Funktion ein Test; mindestens:
  - `addBike` zweimal → zwei Bikes, `lastBikeId` = zweites.
  - `deleteBike` des `lastBikeId` bei zwei Bikes → `currentBike` ist das verbliebene; bei einem Bike → `currentBike(state) === null`, `lastBikeId === null`.
  - `addElement` zweimal `'fork'` am selben Bike → `assert.throws`.
  - `addElement('shock')` dann `addElement('fork')` → `elements.map(e => e.type)` ist `['fork','shock']`.
  - `addMeasurement` nach `setTargets(…, 90, 8)` → Messung hat `targetPsiAtTime === 90`; späteres `setTargets(…, 85, 8)` ändert diese Messung nicht.
  - `addMeasurement` mit älterem `at` → landet sortiert vorne.
  - Originalzustand nach jeder Operation unverändert (`assert.deepEqual` gegen `structuredClone` vom Ausgangszustand).

- [ ] **Step 2: Tests laufen lassen** – Expected: FAIL
- [ ] **Step 3: `src/model.js` implementieren**
- [ ] **Step 4: Tests laufen lassen** – Expected: alle PASS
- [ ] **Step 5: Commit** – `git commit -m "Zustandsänderungen für Bikes, Federelemente und Messungen"`

---

### Task 4: Speichern und Laden

**Files:**
- Create: `src/storage.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- Consumes: `emptyState()` aus Task 3
- Produces:
  - `const STORAGE_KEY = 'fahrwerk-app/v1'`
  - `load(store = localStorage): { state: State, error: string | null }`
    - Schlüssel fehlt → `{ state: emptyState(), error: null }`.
    - JSON kaputt oder `version !== 1` → Rohtext unter `'fahrwerk-app/v1/backup-' + Date.now()` sichern, `{ state: emptyState(), error: 'unreadable' }`; der Originalschlüssel wird **nicht** angefasst.
  - `save(state, store = localStorage): void` – `JSON.stringify` unter `STORAGE_KEY`.
  - `requestPersistence(): Promise<boolean>` – ruft `navigator.storage?.persist?.()` auf, gibt `false` zurück, wenn nicht verfügbar.
  - `isStandalone(): boolean` – `matchMedia('(display-mode: standalone)').matches || navigator.standalone === true`.

- [ ] **Step 1: Failing Tests schreiben** – mit einem Fake-Store `{ data: {}, getItem(k){…}, setItem(k,v){…} }`:
  - leerer Store → `error === null`, `state.bikes` leer.
  - `save` dann `load` → gleicher Zustand (`deepEqual`).
  - Store mit `'{kaputt'` → `error === 'unreadable'`, Originalschlüssel noch `'{kaputt'`, genau ein Schlüssel mit Präfix `'fahrwerk-app/v1/backup-'` mit Inhalt `'{kaputt'`.
  - Store mit `{"version":2}` → `error === 'unreadable'`.
- [ ] **Step 2: Tests laufen lassen** – Expected: FAIL
- [ ] **Step 3: `src/storage.js` implementieren** (`requestPersistence` und `isStandalone` ohne Node-Test, sie werden in Task 7 im Browser geprüft)
- [ ] **Step 4: Tests laufen lassen** – Expected: alle PASS
- [ ] **Step 5: Commit** – `git commit -m "Speichern und Laden mit Schutz vor Datenverlust"`

---

### Task 5: Hauptbildschirm

**Files:**
- Create: `index.html`, `styles.css`, `src/app.js`, `src/ui/main-view.js`

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces:
  - `src/app.js` hält `state`, ruft nach jeder Änderung `save(state)` und `render()` auf. Routen über `location.hash`: `''`/`#/` → Hauptbildschirm, `#/log/<bikeId>/<elementId>` → Protokoll (Task 6), `#/edit` → Bearbeiten (Task 6).
  - `renderMain(root: HTMLElement, state, actions)` mit `actions = { selectBike(id), saveMeasurements(entries: {elementId, text, pumped}[]) }`.
- Gestaltung: Handybreite (375 px) zuerst, große Schrift für Zieldruck, Tipp-Ziele ≥ 44 px, `inputmode="decimal"` für Druckfelder, `viewport-fit=cover` und sichere Ränder für die iPhone-Notch. Hell/Dunkel über `prefers-color-scheme`.

- [ ] **Step 1: `index.html` + `styles.css` + `src/app.js` anlegen** – lädt Zustand mit `load()`; bei `error === 'unreadable'` Hinweisbanner „Gespeicherte Daten konnten nicht gelesen werden. Sie wurden gesichert und nicht überschrieben.“
- [ ] **Step 2: `renderMain` implementieren** nach Skizze der Spec: Bike-Wechsel `◀ Name ▶` (blättert zyklisch, ruft `selectBike`), je Federelement Überschrift „GABEL“/„DÄMPFER“, „Ziel 85 psi · RB 8“, Feld „Gemessen“, Häkchen „auf Ziel aufgepumpt“ (nicht gesetzt), Zeile „Letzte Messung“ mit `formatLogEntry` der neuesten Messung oder „Noch keine Messung“; Tipp auf das Federelement öffnet das Protokoll. Ein Knopf „Speichern“ für alle; Knopf „Bearbeiten“ oben rechts. Leerzustand ohne Bikes: Text „Noch kein Bike angelegt“ + Knopf zu `#/edit`.
- [ ] **Step 3: `saveMeasurements` in `app.js`** – nur Einträge mit `parsePsi(text) !== null` werden per `addMeasurement` gespeichert (`at = new Date().toISOString()`); ist ein Feld nicht leer, aber ungültig, wird **nichts** gespeichert und das Feld mit „Bitte Druck zwischen 1 und 600 psi eingeben“ markiert. Danach Felder leeren, kurz „Gespeichert“ anzeigen.
- [ ] **Step 4: Im Browser prüfen** – lokaler Server: `npx --yes http-server -p 8080 -c-1` (nur Entwicklungswerkzeug, nicht im Repo), Browser-Vorschau auf Mobilgröße 375×812. Mit vorbereitetem Testzustand (über Konsole `localStorage.setItem(...)`) prüfen: Bike-Wechsel, Speichern von „82,5“ mit Häkchen, Speichern mit einem leeren und einem gefüllten Feld (nur eines wird gespeichert), Eingabe „abc“ (nichts gespeichert, Hinweis sichtbar), Neuladen behält Daten, kaputtes JSON zeigt Banner.
- [ ] **Step 5: Commit** – `git commit -m "Hauptbildschirm mit Druckeingabe"`

---

### Task 6: Protokoll und Bearbeiten

**Files:**
- Create: `src/ui/log-view.js`, `src/ui/edit-view.js`
- Modify: `src/app.js` (Routen anschließen)

**Interfaces:**
- `renderLog(root, state, bikeId, elementId, actions)` mit `actions = { deleteMeasurement(id) }`
- `renderEdit(root, state, actions)` mit `actions = { addBike(name), renameBike(id, name), deleteBike(id), addElement(bikeId, type, psiText, clicksText), removeElement(bikeId, elementId), setTargets(bikeId, elementId, psiText, clicksText) }`; Texteingaben werden in `app.js` mit `parsePsi`/`parseClicks` geprüft, ungültig → Fehlermeldung, nichts geändert.

- [ ] **Step 1: `renderLog`** – Kopf „Enduro · Gabel“, Ziel und Rebound, Liste aus `computeLog` + `formatLogEntry` (Datum links, Text rechts), je Eintrag Löschen-Knopf mit `confirm('Messung vom 13.12.2026 löschen?')`; Zurück-Knopf zum Hauptbildschirm; Leerzustand „Noch keine Messung“.
- [ ] **Step 2: `renderEdit`** – Liste der Bikes mit Umbenennen und Löschen (`confirm('„Enduro“ mit allen Messungen löschen?')`), Knopf „Bike hinzufügen“; je Bike Gabel/Dämpfer mit Feldern Zieldruck und Rebound und „Übernehmen“; „Gabel hinzufügen“/„Dämpfer hinzufügen“ nur sichtbar, wenn noch nicht vorhanden; Entfernen mit `confirm`. Knopf „Fertig“ zurück zum Hauptbildschirm.
- [ ] **Step 3: Im Browser prüfen** (wie Task 5): von leerem Zustand zwei Bikes anlegen (eines nur mit Gabel), Sollwerte setzen, zwei Messungen speichern (erste mit Häkchen), Protokoll zeigt Verlust ab Zieldruck; mittlere von drei Messungen löschen → Folgeeintrag neu berechnet; Zieldruck ändern → alte Einträge unverändert; zuletzt angesehenes Bike löschen → Hauptbildschirm zeigt das andere; ungültigen Zieldruck „0“ eingeben → Fehlermeldung, Wert unverändert.
- [ ] **Step 4: `npm test`** – Expected: alle PASS
- [ ] **Step 5: Commit** – `git commit -m "Protokoll und Bearbeiten"`

---

### Task 7: Homescreen, Offline und Veröffentlichung

**Files:**
- Create: `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png` (180×180), `README.md` (überschreiben)
- Modify: `index.html` (Manifest, `apple-touch-icon`, `apple-mobile-web-app-capable`, Titel „Fahrwerk“, SW-Registrierung), `src/app.js`

**Interfaces:**
- `sw.js`: Konstante `CACHE = 'fahrwerk-v1'`; beim `install` alle App-Dateien cachen (Liste im Code), beim `activate` alte Caches löschen, `fetch` cache-first mit Netz-Rückfall. Bei jeder Änderung an App-Dateien wird `CACHE` hochgezählt (im README dokumentieren).

- [ ] **Step 1: Manifest** – `name: "Fahrwerk"`, `short_name: "Fahrwerk"`, `start_url: "./"`, `scope: "./"`, `display: "standalone"`, Icons.
- [ ] **Step 2: Icons erzeugen** – schlichtes Symbol (z. B. stilisierte Gabel auf farbigem Grund), per PowerShell/`System.Drawing` als PNG in den drei Größen.
- [ ] **Step 3: `sw.js` + Registrierung** in `app.js`; beim Start `requestPersistence()` aufrufen; wenn `!isStandalone()`, Hinweis „Für sicheres Speichern: Teilen → Zum Home-Bildschirm, und die App dann über das Symbol öffnen.“
- [ ] **Step 4: Im Browser prüfen** – Seite laden, Server stoppen, neu laden → App funktioniert weiter (Offline). Lighthouse/DevTools: Manifest ohne Fehler.
- [ ] **Step 5: README** – kurz: was die App ist, Link zur App, wie man sie aufs iPhone legt, `npm test`, Hinweis zum Hochzählen von `CACHE`.
- [ ] **Step 6: Commit und Push** – `git commit -m "Homescreen, Offline und README"; git push`
- [ ] **Step 7: GitHub Pages einschalten** – `gh api -X POST repos/dumbtalien/fahrwerk-app/pages -f "source[branch]=main" -f "source[path]=/"`; nach 1–2 Minuten `https://dumbtalien.github.io/fahrwerk-app/` laden. Expected: App erscheint.
- [ ] **Step 8: Prüfung auf dem iPhone (durch den Nutzer)** – in Safari öffnen, „Zum Home-Bildschirm“, über das Symbol starten, Bike anlegen, Messung speichern, Flugmodus an, App neu öffnen → Daten und App noch da.
