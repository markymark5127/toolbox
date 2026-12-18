import { describe, expect, it } from 'vitest';
import type { CalcDef, CalcOutput, CalcValues } from '../src/tools/types';

const mods = import.meta.glob<{ default: CalcDef }>('../src/tools/calcs/*.ts', { eager: true });
const calc = (id: string) => mods[`../src/tools/calcs/${id}.ts`].default;
const defaults = (d: CalcDef): CalcValues => Object.fromEntries(d.inputs.map((i) => [i.id, String(i.default ?? '')]));
const run = (id: string, over: CalcValues = {}): CalcOutput => {
  const d = calc(id);
  return d.compute({ ...defaults(d), ...over });
};
const main = (o: CalcOutput) => (o.ok ? o.rows.find((r) => r.main)?.value : o.error);

describe('every calculator', () => {
  for (const [path, mod] of Object.entries(mods)) {
    it(`${path} works with its default inputs`, () => {
      const out = mod.default.compute(defaults(mod.default));
      expect(out.ok).toBe(true);
      if (out.ok) expect(out.rows.filter((r) => r.main).length).toBe(1);
    });
    it(`${path} handles empty inputs without throwing`, () => {
      const empty = Object.fromEntries(mod.default.inputs.map((i) => [i.id, i.type === 'select' ? String(i.default) : '']));
      expect(() => mod.default.compute(empty)).not.toThrow();
    });
  }
});

describe('health', () => {
  it('BMR uses Mifflin-St Jeor', () => {
    // 30yo male, 80kg, 180cm: 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(main(run('bmr', { units: 'metric', kg: 80, cm: 180, age: 30, sex: 'male' }))).toBe('1,780 kcal/day');
    // female: -161 instead of +5 => 1614
    expect(main(run('bmr', { units: 'metric', kg: 80, cm: 180, age: 30, sex: 'female' }))).toBe('1,614 kcal/day');
  });
  it('TDEE multiplies by activity', () => {
    expect(main(run('tdee', { units: 'metric', kg: 80, cm: 180, age: 30, sex: 'male', activity: '1.55' }))).toBe('2,759 kcal/day');
  });
  it('BMI is correct', () => {
    expect(main(run('bmi', { units: 'metric', kg: 70, cm: 175 }))).toBe('22.9');
    expect(main(run('bmi', { units: 'imperial', lb: 180, ft: 5, in: 10 }))).toBe('25.8');
  });
  it('weight loss refuses underweight goals and goals above current weight', () => {
    const under = run('weight-loss-timeline', { units: 'imperial', lb: 150, goallb: 100, ft: 5, in: 10 });
    expect(under.ok).toBe(false);
    const up = run('weight-loss-timeline', { units: 'imperial', lb: 150, goallb: 160 });
    expect(up.ok).toBe(false);
  });
  it('weight loss never goes below the calorie floor', () => {
    const out = run('weight-loss-timeline', { units: 'imperial', sex: 'female', lb: 140, goallb: 130, ft: 5, in: 2, rate: '2', activity: '1.2' });
    expect(out.ok).toBe(true);
    if (out.ok) {
      const start = out.rows.find((r) => r.label.startsWith('Daily calories to start'))!.value;
      expect(parseInt(start.replace(/,/g, ''), 10)).toBeGreaterThanOrEqual(1200);
      expect(out.notes?.join(' ')).toMatch(/1,200/);
    }
  });
  it('weight loss timeline is plausible', () => {
    // 200 -> 180 lb at 1 lb/week should take roughly 20+ weeks
    const out = run('weight-loss-timeline', { units: 'imperial', lb: 200, goallb: 180, rate: '1', activity: '1.55' });
    expect(out.ok).toBe(true);
    const weeks = parseInt(String(main(out)), 10);
    expect(weeks).toBeGreaterThanOrEqual(19);
    expect(weeks).toBeLessThanOrEqual(24);
  });
});

describe('money', () => {
  it('tip splits and rounds', () => {
    expect(main(run('tip', { bill: 100, tip: 20, people: 1 }))).toBe('$120.00');
    expect(main(run('tip', { bill: 100, tip: 20, people: 3 }))).toBe('$40.00');
    expect(main(run('tip', { bill: 100, tip: 18, people: 3, round: 'yes' }))).toBe('$40.00');
  });
  it('sales tax both directions', () => {
    expect(main(run('sales-tax', { mode: 'before', amount: 100, rate: 6 }))).toBe('$106.00');
    expect(main(run('sales-tax', { mode: 'after', amount: 106, rate: 6 }))).toBe('$100.00');
  });
  it('margin vs markup', () => {
    const o = run('profit-margin', { mode: 'margin', cost: 40, price: 60 });
    expect(main(o)).toBe('33.3%');
    if (o.ok) expect(o.rows.find((r) => r.label === 'Markup')?.value).toBe('50.0%');
    expect(main(run('profit-margin', { mode: 'price-margin', cost: 40, margin: 50 }))).toBe('$80.00');
    expect(main(run('profit-margin', { mode: 'price-markup', cost: 40, markup: 50 }))).toBe('$60.00');
  });
  it('freelance rate', () => {
    // (75000/(1-0.25) + 0) / (40*50) = 50
    expect(main(run('freelance-rate', { income: 75000, expenses: 0, tax: 25, hours: 40, weeksOff: 2 }))).toBe('$50.00');
  });
});

describe('home & diy', () => {
  it('concrete slab', () => {
    // 10x10x4in = 33.33 cu ft = 1.23 yd, no waste
    expect(main(run('concrete', { shape: 'slab', length: 10, width: 10, thick: 4, waste: 0, qty: 1 }))).toBe('1.23 cubic yards');
  });
  it('paint', () => {
    // 12x12x8 room: 384 sq ft - 20 - 30 = 334; 2 coats / 350 = 1.91 gal -> 2 gallons
    expect(main(run('paint', { length: 12, width: 12, height: 8, doors: 1, windows: 2, coats: 2, coverage: 350 }))).toBe('2 gallons');
    expect(main(run('paint', { length: 10, width: 10, height: 8, doors: 1, windows: 1, coats: 1, coverage: 400 }))).toBe('1 gallon'); // 0.71 gal: 3 qt rounds up to a gallon
    expect(main(run('paint', { length: 6, width: 6, height: 8, doors: 1, windows: 1, coats: 1, coverage: 400 }))).toBe('2 qt');
  });
});

describe('gaming', () => {
  it('CS2 to Valorant divides by ~3.18', () => {
    expect(main(run('sensitivity-converter', { from: 'cs2', to: 'valorant', sens: 2 }))).toBe('0.6286');
  });
  it('eDPI', () => {
    expect(main(run('edpi', { dpi: 800, sens: 0.4 }))).toBe('320');
  });
});
