import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the local dataset and renders the six columns for every anomaly', () => {
    const fixture = TestBed.createComponent(App);
    const page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();

    expect(page.querySelector('[role="status"]')?.textContent).toContain('Chargement');
    const anomalies = Array.from({ length: 10 }, (_, index) => ({
      anomaly_id: `AN-${index}`,
      invoice_ref: `FAC-${index}`,
      supplier: 'Atlas Fournitures',
      legal_entity: 'FLOWS France SAS',
      category: 'TVA',
      severity: 'Critique',
      status: 'Ouverte',
    }));
    http.expectOne({ method: 'GET', url: 'anomalies.json' }).flush({ anomalies });
    fixture.detectChanges();

    const rows = page.querySelectorAll<HTMLTableRowElement>('tbody tr');
    expect(rows).toHaveLength(10);
    expect(Array.from(rows[0].cells, (cell) => cell.textContent?.trim())).toEqual([
      'FAC-0',
      'Atlas Fournitures',
      'FLOWS France SAS',
      'TVA',
      'Critique',
      'Ouverte',
    ]);
    expect(rows[9].textContent).toContain('FAC-9');
  });

  it('shows an error when the dataset cannot be loaded', () => {
    const fixture = TestBed.createComponent(App);
    http.expectOne('anomalies.json').flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Impossible de charger');
  });
});
