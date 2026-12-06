# FLOWS Cockpit

Angular and TypeScript app for viewing financial anomalies from the supplied JSON dataset.

## Prerequisites

- Node.js 22.22.3+ (22.x), 24.15.0+ (24.x), or 26+
- npm

## Install and run

From the project folder, run:

```bash
npm ci
npm start
```

Open [http://localhost:4200/](http://localhost:4200/). Press `Ctrl+C` in the terminal to stop the server.

## Build and test

```bash
npm run build
npm test -- --watch=false
```

## Anomaly table preview

![Financial anomaly table showing all 10 records and highlighting critical severity](docs/anomaly-table.png)
