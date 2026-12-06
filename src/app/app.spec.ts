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
      severity: index < 2 ? 'Critique' : 'Moyenne',
      amount_ht: index < 4 ? 5.25 : 12.5,
      currency: index < 4 ? 'EUR' : 'MAD',
      status: 'Ouverte',
    }));
    http.expectOne({ method: 'GET', url: 'anomalies.json' }).flush({ anomalies });
    fixture.detectChanges();

    const metrics = Array.from(
      page.querySelectorAll('.summary dd:not(.amounts), .summary .amounts span'),
      (value) => value.textContent.replace(/\s+/g, ' ').trim(),
    );
    expect(metrics).toEqual(['10', '2', '21,00 EUR', '75,00 MAD']);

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

  it('searches by invoice or supplier and restores all rows when cleared', () => {
    const fixture = TestBed.createComponent(App);
    http.expectOne('anomalies.json').flush({
      anomalies: [
        { anomaly_id: '1', invoice_ref: 'FAC-01', supplier: 'Bâtiment Al Amal' },
        { anomaly_id: '2', invoice_ref: 'FAC-02', supplier: 'Atlas Fournitures' },
      ],
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const input = page.querySelector<HTMLInputElement>('#anomaly-search')!;
    const search = (query: string) => {
      input.value = query;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };

    search(' BATIMENT ');
    expect(page.querySelector('tbody')?.textContent).toContain('FAC-01');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);

    search('fac-02');
    expect(page.querySelector('tbody')?.textContent).toContain('Atlas Fournitures');

    search('slum');
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Aucun résultat');

    search('');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('applies severity, category, status, and search together', () => {
    const fixture = TestBed.createComponent(App);
    const base = {
      supplier: 'Atlas',
      severity: 'Critique',
      category: 'TVA',
      status: 'Ouverte',
      amount_ht: 100,
      currency: 'EUR',
    };
    const variants = [
      {},
      { severity: 'Faible' },
      { category: 'Doublon' },
      { status: 'Résolue' },
      { supplier: 'Autre' },
    ];
    http.expectOne('anomalies.json').flush({
      anomalies: variants.map((variant, index) => ({
        ...base,
        ...variant,
        anomaly_id: String(index),
        invoice_ref: `FAC-${index}`,
      })),
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const setControl = (id: string, value: string, event: string) => {
      const control = page.querySelector<HTMLInputElement | HTMLSelectElement>(`#anomaly-${id}`)!;
      control.value = value;
      control.dispatchEvent(new Event(event));
      fixture.detectChanges();
    };

    setControl('severity', 'Critique', 'change');
    setControl('category', 'TVA', 'change');
    setControl('status', 'Ouverte', 'change');
    setControl('search', 'atlas', 'input');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(page.querySelector('tbody th')?.textContent).toContain('FAC-0');
    expect(page.querySelector('.summary dd')?.textContent).toBe('5');

    setControl('status', '', 'change');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('applies a status change only after confirmation under an active filter', () => {
    const fixture = TestBed.createComponent(App);
    http.expectOne('anomalies.json').flush({
      anomalies: [
        {
          anomaly_id: 'AN-001',
          invoice_ref: 'FAC-01',
          invoice_date: '2026-11-03',
          supplier: 'Atlas',
          legal_entity: 'FLOWS France SAS',
          category: 'TVA',
          severity: 'Critique',
          status: 'Ouverte',
          amount_ht: 12500,
          currency: 'EUR',
          description: 'Taux de TVA incohérent.',
          rule_code: 'VAT_RATE_MISMATCH',
        },
      ],
    });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const filter = page.querySelector<HTMLSelectElement>('#anomaly-status')!;
    filter.value = 'Ouverte';
    filter.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    // jsdom exposes the dialog element but does not implement its modal methods.
    dialog.showModal = () => {
      dialog.open = true;
    };
    page.querySelector<HTMLButtonElement>('tbody button')!.click();
    fixture.detectChanges();

    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Taux de TVA incohérent.');
    expect(dialog.textContent).toContain('VAT_RATE_MISMATCH');

    const selectResolved = () => {
      const status = dialog.querySelector<HTMLSelectElement>('#detail-status')!;
      const confirm = dialog.querySelector<HTMLButtonElement>('button[type="button"]')!;
      expect(status.value).toBe('Ouverte');
      expect(confirm.disabled).toBe(true);
      status.value = 'Résolue';
      status.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(confirm.disabled).toBe(false);
      expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
      return confirm;
    };
    selectResolved();
    dialog.open = false;
    dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();

    page.querySelector<HTMLButtonElement>('tbody button')!.click();
    fixture.detectChanges();
    const confirm = selectResolved();
    confirm.click();
    fixture.detectChanges();

    expect(confirm.disabled).toBe(true);
    expect(page.querySelectorAll('tbody tr')).toHaveLength(0);
    dialog.open = false;
    dialog.dispatchEvent(new Event('close'));
    filter.value = 'Résolue';
    filter.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(page.querySelector('tbody tr')?.textContent).toContain('Résolue');
  });

  it('shows an error when the dataset cannot be loaded', () => {
    const fixture = TestBed.createComponent(App);
    http.expectOne('anomalies.json').flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Impossible de charger');
  });
});
