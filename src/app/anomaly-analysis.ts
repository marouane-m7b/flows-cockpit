import type { Anomaly } from './anomaly';

interface AnomalyFilters {
  query: string;
  severity: string;
  category: string;
  status: string;
}

const amountFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatAmount(amount: number): string {
  return amountFormatter.format(amount);
}

export function filterAnomalies(
  anomalies: readonly Anomaly[],
  { query, severity, category, status }: AnomalyFilters,
): Anomaly[] {
  const search = normalizeSearch(query.trim());

  return anomalies.filter(
    (anomaly) =>
      (!severity || anomaly.severity === severity) &&
      (!category || anomaly.category === category) &&
      (!status || anomaly.status === status) &&
      (normalizeSearch(anomaly.invoice_ref).includes(search) ||
        normalizeSearch(anomaly.supplier).includes(search)),
  );
}

export function summarizeAnomalies(anomalies: readonly Anomaly[]) {
  const amounts = { EUR: 0, MAD: 0 };
  let critical = 0;

  for (const anomaly of anomalies) {
    if (anomaly.severity === 'Critique') critical++;
    amounts[anomaly.currency] += Math.round(anomaly.amount_ht * 100);
  }

  return {
    total: anomalies.length,
    critical,
    eur: formatAmount(amounts.EUR / 100),
    mad: formatAmount(amounts.MAD / 100),
  };
}

function normalizeSearch(text: string): string {
  return text.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '');
}
