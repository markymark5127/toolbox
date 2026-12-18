export const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : NaN;
};

export const fmt = (n: number, digits = 0): string =>
  Number.isFinite(n)
    ? n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : '—';

export const money = (n: number): string =>
  Number.isFinite(n) ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : '—';

export const pct = (n: number, digits = 1): string => `${fmt(n, digits)}%`;

export const LB_PER_KG = 2.2046226218;
export const CM_PER_IN = 2.54;

/** Reads weight in kg from a values object with a "units" field (imperial|metric). */
export const weightKg = (units: unknown, lb: unknown, kg: unknown): number =>
  units === 'metric' ? num(kg) : num(lb) / LB_PER_KG;

export const heightCm = (units: unknown, ft: unknown, inch: unknown, cm: unknown): number =>
  units === 'metric' ? num(cm) : (num(ft) * 12 + (num(inch) || 0)) * CM_PER_IN;

export const UNIT_INPUTS = {
  units: {
    id: 'units',
    label: 'Units',
    type: 'select' as const,
    default: 'imperial',
    options: [
      { value: 'imperial', label: 'US (lb, ft/in)' },
      { value: 'metric', label: 'Metric (kg, cm)' },
    ],
  },
};
