# Reisegruppe Spezi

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

## Chrome-Extension

### Installation

Schritte um die Chrome-Extension zu bauen

```
cd chrome-extension
npm install
npx webpack
```

### Nutzung

Sofern man sich auf der Webseite angemeldet hat kann man auch auf die Chrome-Extension zugreifen. Falls man sich nicht angemeldet hat öffnet sich ein neuer Tab im Browser in dem man sich anmelden kann.

### Nutzung verschiedener Backends

Um verschiedene Backends mit der Chrome-Extension nutzen zu können muss in der /src/popup/index.ts Datei in Zeile 4 der basePath geändert werden. Fürs lokale testen kann hier `http://localhost:3000/api` genutzt werden. Um das Backend auf dem Server zu nutzen wird `https://reisegruppe-spezi.cloudnb.de/api` eingesetzt.
