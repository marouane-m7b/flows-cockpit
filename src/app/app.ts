import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { STATUS_OPTIONS, type Anomaly, type AnomalyDataset } from './anomaly';
import { filterAnomalies, formatAmount, summarizeAnomalies } from './anomaly-analysis';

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

  protected readonly matchingAnomalies = computed(() =>
    filterAnomalies(this.anomalies() ?? [], {
      query: this.query(),
      severity: this.severity(),
      category: this.category(),
      status: this.status(),
    }),
  );
  protected readonly summary = computed(() => summarizeAnomalies(this.anomalies() ?? []));
  protected readonly formatAmount = formatAmount;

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
