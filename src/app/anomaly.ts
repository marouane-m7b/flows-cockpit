export interface Anomaly {
  anomaly_id: string;
  invoice_ref: string;
  invoice_date: string;
  legal_entity: string;
  supplier: string;
  category: string;
  severity: 'Critique' | 'Élevée' | 'Moyenne' | 'Faible';
  status: 'Ouverte' | 'En cours' | 'Résolue';
  amount_ht: number;
  currency: 'EUR' | 'MAD';
  description: string;
  rule_code: string;
}

export interface AnomalyDataset {
  anomalies: Anomaly[];
}
