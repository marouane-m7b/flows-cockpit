import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Anomaly, AnomalyDataset } from './anomaly';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly anomalies = signal<Anomaly[] | null>(null);
  protected readonly loadFailed = signal(false);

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
