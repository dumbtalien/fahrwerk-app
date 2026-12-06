# Fahrwerk

Eine kleine Web-App fürs iPhone, die die Einstellungen von Gabel und Dämpfer am Mountainbike speichert:

- **Zieldruck und Rebound** pro Bike, Gabel und Dämpfer, auf einen Blick
- **Gemessenen Druck eintragen**, mit Häkchen „auf Ziel aufgepumpt“
- **Druck-Protokoll**, das zeigt, wie viel Druck seit der letzten Messung verloren ging

Alle Daten bleiben auf dem Handy. Die App braucht kein Konto und funktioniert auch ohne Internet.

**App öffnen:** https://dumbtalien.github.io/fahrwerk-app/

## Aufs iPhone holen

1. Den Link oben in **Safari** öffnen.
2. Auf **Teilen** tippen und **Zum Home-Bildschirm** wählen.
3. Die App ab jetzt immer über das neue Symbol öffnen. Ein normaler Safari-Tab hat einen eigenen, getrennten Speicher.

⚠️ Wird die App vom Home-Bildschirm gelöscht, sind auch die gespeicherten Werte weg.

## Entwicklung

Reines HTML, CSS und JavaScript, ohne Framework und ohne Build-Schritt.

```
src/pressure.js   Verlustrechnung fürs Protokoll
src/format.js     Eingaben lesen, Texte formulieren
src/model.js      Zustandsänderungen (Bikes, Federelemente, Messungen)
src/storage.js    Speichern im Browser (localStorage)
src/app.js        Start und Navigation
src/ui/           Bildschirme
sw.js             Offline-Betrieb (Service Worker)
```

Tests (braucht [Node.js](https://nodejs.org/)):

```
npm test
```

Zum lokalen Ausprobieren das Verzeichnis mit einem beliebigen statischen Webserver ausliefern. Ein direktes Öffnen von `index.html` funktioniert nicht, weil ES-Module einen Server brauchen.

**Wichtig bei Änderungen:** In `sw.js` die Konstante `CACHE` hochzählen (z. B. `fahrwerk-v2`). Sonst lädt eine bereits installierte App weiter die alte Version. Neue Dateien müssen außerdem in die Liste `FILES` in `sw.js`.

## Dokumentation

- [Design](docs/superpowers/specs/2026-12-06-fahrwerk-app-design.md)
- [Bauplan](docs/superpowers/plans/2026-12-06-fahrwerk-app.md)
