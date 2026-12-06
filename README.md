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

## Technical choices and AI assistance

I used Angular 22 and TypeScript, with Angular signals for loading, filtering, and status changes. Angular's `HttpClient` reads the supplied JSON from the local app. The interface uses HTML, CSS, and a native dialog. Vitest and Angular's TestBed exercise the UI.

- `public/anomalies.json` contains the supplied dataset.
- `src/app/anomaly.ts` defines the data model and the available statuses.
- `src/app/anomaly-analysis.ts` contains framework-independent search, filtering, and currency calculations.
- `src/app/app.ts` manages the dashboard state and user interactions. `app.html` and `app.css` define the interface.
- `src/app/app.spec.ts` covers loading and failure states, separate currency totals, search, combined filters, and status confirmation.

The indicators summarize the full dataset while search and filters narrow the table. Pre-tax amounts are summed in cents within each currency and formatted for display. Confirmed statuses are kept in memory and reset when the page reloads.

I used Codex to help write and test the code. I directed the work in small steps, decided what to add and when, and specified how key interactions should behave. For example, the first implementation applied status changes as soon as the dropdown changed. I asked for an explicit **Confirmer** button so a selection could be reviewed or discarded. The updated test checks that closing the dialog discards the selection and that confirming updates the filtered table. I used screenshots to review each stage of the interface, and Codex ran the production build and automated tests.

## Dashboard preview

### 1. Anomaly table

![Table showing all 10 financial anomalies](docs/anomaly-table.png)

The app loads the supplied JSON locally and shows all 10 anomalies with invoice reference, supplier, entity, category, severity, and status.

### 2. Summary indicators

![Summary showing 10 anomalies, 2 critical anomalies, and separate EUR and MAD totals](docs/anomaly-indicators.png)

The dashboard counts 10 anomalies, including 2 critical ones, and shows the affected pre-tax amounts separately: 23,280.00 EUR and 35,700.00 MAD.

### 3. Search by invoice or supplier

![Searching for atlas narrows the table to three matching anomalies](docs/anomaly-search.png)

Search accepts partial invoice references and supplier names, regardless of case or accents. Searching for `atlas` shows three matching rows. The indicators continue to summarize the full dataset.

### 4. Combined filters

![Severity, category, and status filters narrow the anomaly table to one invoice](docs/anomaly-filters.png)

Severity, category, and status filters can be used together and with search. Selecting **Élevée**, **Référentiel**, and **En cours** leaves one matching invoice, `FAC-FR-260042`.

### 5. Anomaly details and status

![Details for invoice INV-MA-260023 with the new status selected and the confirmation button enabled](docs/anomaly-details.png)

Select an invoice reference to see the anomaly description, rule, invoice date, and pre-tax amount. Choose **Ouverte**, **En cours**, or **Résolue**, then select **Confirmer** to apply the change to the table and any active filters. Reloading the page restores the statuses from the supplied dataset.
