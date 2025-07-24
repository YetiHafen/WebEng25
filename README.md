# Reisegruppe Spezi

## Entwickler

- @florianfezer
- @hannes.wahl

## Webserver

### Installation

Die Parameter aus der .env.example müssen entsprechend gesetzt und in eine neue .env Datei im Backend-Ordner eingefügt werden.

```
cd backend
npm install
npm run dev
```

### Nutzung

Um auf die Webseite zu gelangen muss im Browser auf `http://localhost:3000/` navigiert werden. Falls man noch nicht angemeldet ist wird man zu Keycloak weitergeleitet

Die Zeiten der Timer kann auf der Webseite im Einstellungsmenü festgelegt werden. Alternativ kann auch in der Datei server.ts in Zeile 236 und 240 die jeweiligen Zeiten überschrieben werden.

### Anmerkung

Die Uhrzeiten auf der Webseite sind um 2 Stunden nach hinten verschoben, da die Zeit in UTC gerechnet wird. Eigentlich war das rendering der Uhrzeit erst auf den Client verlagert, was aufgrund der Anforderungen allerdings wieder rückgängig gemacht werden musste.

## Chrome-Extension

### Installation

Schritte um die Chrome-Extension zu bauen

```
cd chrome-extension
npm install
npm run build
```

### Nutzung

Sofern man sich auf der Webseite angemeldet hat kann man auch auf die Chrome-Extension zugreifen. Falls man sich nicht angemeldet hat öffnet sich ein neuer Tab im Browser in dem man sich anmelden muss.

### Nutzung verschiedener Backends

Um verschiedene Backends mit der Chrome-Extension nutzen zu können muss in der /src/popup/index.ts Datei in Zeile 4 die serverUrl auskommentiert werden.
