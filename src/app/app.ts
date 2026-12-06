import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { STATUS_OPTIONS, type Anomaly, type AnomalyDataset } from './anomaly';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly anomalies = signal<Anomaly[] | null>(null);
  protected readonly loadFailed = signal(false);

  protected readonly query = signal('');
  protected readonly severity = signal('');
  protected readonly category = signal('');
  protected readonly status = signal('');
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly draftStatus = signal('');
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selectedAnomaly = computed(() =>
    this.anomalies()?.find((row) => row.anomaly_id === this.selectedId()),
  );

  protected readonly filterOptions = computed(() => {
    const rows = this.anomalies() ?? [];
    return {
      severity: [...new Set(rows.map((row) => row.severity))],
      category: [...new Set(rows.map((row) => row.category))].sort((a, b) =>
        a.localeCompare(b, 'fr'),
      ),
    };
  });

  protected readonly matchingAnomalies = computed(() => {
    const rows = this.anomalies() ?? [];
    const query = normalizeSearch(this.query().trim());

    const severity = this.severity();
    const category = this.category();
    const status = this.status();

    return rows.filter(
      (row) =>
        (!severity || row.severity === severity) &&
        (!category || row.category === category) &&
        (!status || row.status === status) &&
        (normalizeSearch(row.invoice_ref).includes(query) ||
          normalizeSearch(row.supplier).includes(query)),
    );
  });

  protected readonly summary = computed(() => {
    const rows = this.anomalies() ?? [];
    const amounts = { EUR: 0, MAD: 0 };
    let critical = 0;

    for (const anomaly of rows) {
      if (anomaly.severity === 'Critique') critical++;
      amounts[anomaly.currency] += Math.round(anomaly.amount_ht * 100);
    }

    return {
      total: rows.length,
      critical,
      eur: this.formatAmount(amounts.EUR / 100),
      mad: this.formatAmount(amounts.MAD / 100),
    };
  });

  protected openDetails(dialog: HTMLDialogElement, anomaly: Anomaly): void {
    this.draftStatus.set(anomaly.status);
    this.selectedId.set(anomaly.anomaly_id);
    dialog.showModal();
  }

  protected updateStatus(anomaly: Anomaly, status: string): void {
    const selectedStatus = STATUS_OPTIONS.find((option) => option === status);
    if (!selectedStatus || selectedStatus === anomaly.status) return;

    this.anomalies.update(
      (rows) =>
        rows?.map((row) =>
          row.anomaly_id === anomaly.anomaly_id ? { ...row, status: selectedStatus } : row,
        ) ?? null,
    );
  }

  protected formatAmount(amount: number): string {
    return amountFormatter.format(amount);
  }

  constructor() {
    inject(HttpClient)
      .get<AnomalyDataset>('anomalies.json')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ anomalies }) => this.anomalies.set(anomalies),
        error: () => this.loadFailed.set(true),
      });
  }
}

function normalizeSearch(text: string): string {
  return text.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '');
}

const amountFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
