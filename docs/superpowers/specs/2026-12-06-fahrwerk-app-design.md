# Fahrwerk-App – Design

Stand: 2026-12-06

## Wozu die App da ist

Der Nutzer fährt Mountainbike und vergisst immer wieder die Soll-Einstellungen seines Fahrwerks. Zwei typische Momente:

1. **Nach dem Service:** Gabel oder Dämpfer kommen vom Service zurück und sollen wieder genau so eingestellt werden wie vorher.
2. **Vor der Fahrt an der Garage:** Er will schnell nachsehen, welcher Druck richtig ist, misst nach und trägt den gemessenen Wert ein. Über die gespeicherten Messungen sieht er mit der Zeit, wie viel Druck ein Federelement verliert.

Die App läuft auf seinem iPhone und wird nur von ihm selbst genutzt.

## Ziele

- Zieldruck und Rebound jedes Federelements sind nach dem Öffnen der App sofort sichtbar.
- Gemessenen Druck eintragen geht mit wenigen Tipps: ablesen, eintippen, speichern.
- Ein Protokoll pro Federelement zeigt die Messungen mit Datum und die Druckveränderung.
- Mehrere Bikes, jedes mit Gabel und/oder Dämpfer.

## Nicht-Ziele (erste Version)

- Keine früheren Sollwerte: Ändert man einen Sollwert, wird der alte überschrieben.
- Keine Erinnerungen, Service-Intervalle, Fotos oder Notizen.
- Kein Konto, keine Cloud, kein Teilen, keine Synchronisierung zwischen Geräten.
- Kein Diagramm, nur eine Liste.
- Kein Umschalter psi/bar.

## Anti-Ziele

- An der Garage darf nichts umständlich sein. Muss man erst suchen oder durch Menüs tippen, hat die App ihren Zweck verfehlt.
- Ein Sollwert darf nicht versehentlich verstellt werden können, wenn man eigentlich nur eine Messung eintragen will.
- Daten dürfen nicht unbemerkt verloren gehen (z. B. durch fehlerhaftes Speichern).

## Rahmenbedingungen

- Entwicklung auf Windows; kein Mac, kein Apple-Entwicklerkonto.
- Code liegt im GitHub-Repository des Nutzers, Auslieferung über GitHub Pages (Repository muss dafür bei einem kostenlosen Konto öffentlich sein; nur der Code ist öffentlich, Messwerte bleiben auf dem Handy).
- Nutzung als Web-App über „Zum Home-Bildschirm“ in Safari auf iOS.
- Muss ohne Internetverbindung funktionieren (Garage).

## Lösungswege (betrachtet)

| Weg | Vorteile | Nachteile |
|---|---|---|
| **A) Web-App für den Homescreen (PWA)** – gewählt | Komplett unter Windows machbar, kostenlos, Änderungen sofort auf dem Handy, offline-fähig | Nicht ganz App-Store-Gefühl; Daten weg, wenn die Web-App vom Homescreen gelöscht wird |
| B) Expo / React Native | Echte native App | Dauerhafte Installation braucht Apple-Entwicklerkonto (99 $/Jahr) und Cloud-Build |
| C) Swift / Xcode | Apple-Standard | Braucht einen Mac – fällt weg |

**Gewählt: A**, weil sie kostenlos und von Windows aus machbar ist und für eine App, die Werte anzeigt und speichert, keine Nachteile hat, die zählen.

## Was die App kann

### Datenmodell

- **Bike:** Name (z. B. „Enduro“).
- **Federelement:** gehört zu einem Bike; Art (Gabel oder Dämpfer); Zieldruck in psi; Rebound in Klicks, gezählt ab ganz geschlossen.
  Ein Bike hat höchstens eine Gabel und höchstens einen Dämpfer (Hardtail: nur Gabel).
- **Messung:** gehört zu einem Federelement; Datum und Uhrzeit; gemessener Druck in psi; Häkchen „auf Ziel aufgepumpt“ (ja/nein); der zum Zeitpunkt der Messung gültige Zieldruck.

### Hauptbildschirm

Öffnet mit dem zuletzt angesehenen Bike. Oben Bike-Wechsel mit einem Tipp. Darunter je Federelement: Zieldruck, Rebound, Eingabefeld für gemessenen Druck, letzte Messung.

```
┌─────────────────────────┐
│  ◀  Enduro  ▶           │
│                         │
│  GABEL                  │
│  Ziel 85 psi · RB 8     │
│  Gemessen: [ ___ ] psi  │
│  [ ] auf Ziel aufgepumpt│
│                         │
│  DÄMPFER                │
│  Ziel 180 psi · RB 10   │
│  Gemessen: [ ___ ] psi  │
│  [ ] auf Ziel aufgepumpt│
│                         │
│        [ Speichern ]    │
└─────────────────────────┘
```

Es werden nur die Felder gespeichert, in die etwas eingetragen wurde. Das Häkchen „auf Ziel aufgepumpt“ ist anfangs nicht gesetzt *(Entscheidung von Claude: Wer nicht aufpumpt, muss so nichts tun, und ein vergessenes Häkchen fällt im Protokoll eher auf als ein fälschlich gesetztes)*.

### Druck-Protokoll

Pro Federelement eine Liste der Messungen, neueste oben. Je Eintrag: Datum, Druck, Druckverlust seit der vorherigen Messung samt Zeitabstand, Abweichung vom Zieldruck. Beispiel: „80 psi · −5 seit 12 Tagen · 5 unter Ziel“. Wurde nach einer Messung aufgepumpt, steht beim Eintrag „→ aufgepumpt“.

**Wie der Druckverlust berechnet wird:** Ausgangswert ist der Druck, den das Federelement nach der vorherigen Messung hatte:
- Häkchen bei der vorherigen Messung gesetzt → Ausgangswert ist der Zieldruck, der bei dieser vorherigen Messung galt (wird mit der Messung gespeichert, damit ein später geänderter Zieldruck die Rechnung nicht verfälscht). *(Entscheidung von Claude.)*
- Häkchen nicht gesetzt → Ausgangswert ist der gemessene Druck der vorherigen Messung.
- Erste Messung → kein Verlust anzeigen, nur die Abweichung vom Ziel.

Beispiel: Messung 1: 82 psi, aufgepumpt auf 85. Messung 2: 80 psi → Verlust −5 (nicht −2).

Einzelne Messungen lassen sich im Protokoll löschen, etwa nach einem Tippfehler, mit einer Rückfrage vorher. *(Entscheidung von Claude: Ohne Löschen würde ein Tippfehler wie 850 statt 85 das Protokoll dauerhaft verfälschen. Das Löschen findet nur im Protokoll statt, nicht auf dem Hauptbildschirm.)*

### Bearbeiten

Über einen eigenen Bearbeiten-Knopf (nicht auf dem Hauptbildschirm direkt): Bikes anlegen, umbenennen, löschen; Federelemente hinzufügen/entfernen; Zieldruck und Rebound ändern.

Je Federelement gibt es genau diese Sollwerte: Zieldruck und Rebound. Weitere Einstellungen wie Druckstufe, Tokens oder Sag hat der Nutzer ausdrücklich nicht genannt.

### Speicherung

Alles lokal auf dem Gerät, ohne Server. *(Entscheidungen von Claude:)* Die App bittet den Browser um dauerhaften Speicher (`navigator.storage.persist()`). Wird sie in einem normalen Safari-Tab statt über das Homescreen-Symbol geöffnet, zeigt sie einen Hinweis, dass die Daten dort getrennt gespeichert werden. Das verbleibende Risiko nimmt der Nutzer für die erste Version bewusst in Kauf: Wird die Web-App vom Homescreen gelöscht, sind die Daten weg. Export/Import ist als nächste Erweiterung vorgemerkt.

## Spätere Erweiterungen (nicht jetzt)

Export/Import (als Erstes) der Daten als Sicherung, Diagramm, bar-Umschalter, Notizen, Service-Erinnerungen.

## Dem Entwickler überlassen

- Konkrete Technik innerhalb der Web-App (Framework oder reines HTML/JS, Speichertechnik), solange die App offline funktioniert und auf GitHub Pages läuft.
- Gestaltung im Detail, solange der Garage-Fall schnell bleibt.
