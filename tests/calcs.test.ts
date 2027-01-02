import { describe, expect, it } from 'vitest';
import { screwsPerSheet } from '../src/tools/calcs/drywall';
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
  describe('drywall', () => {
    const row = (o: CalcOutput, label: string) => (o.ok ? o.rows.find((r) => r.label.startsWith(label)) : undefined);
    const room = { length: 12, width: 12, height: 8, doors: 1, windows: 1, ceiling: 'yes', sheet: '4x8', framing: '16', waste: 10 };

    it('matches the hand-worked 12x12 room', () => {
      // walls 48*8 - 20 - 15 = 349; ceiling 144; total 493; x1.1 = 542.3; /32 = 16.9 -> 17
      const o = run('drywall', room);
      expect(main(o)).toBe('17 sheets');
      expect(row(o, 'Wall area')?.value).toBe('349 sq ft');
      expect(row(o, 'Ceiling area')?.value).toBe('144 sq ft');
      // 493/1000*10 = 4.93 gal -> two 4.5 gal pails; 493/1000*370 = 182.4 -> 183 ft
      expect(row(o, 'Joint compound')).toMatchObject({ value: '4.9 gal', note: expect.stringContaining('2 pails') });
      expect(row(o, 'Joint tape')).toMatchObject({ value: '183 ft', note: expect.stringContaining('1 roll ') });
      // 349*1.1/32*28 + 144*1.1/32*35 = 335.9 + 173.3 = 509.2 -> 510
      expect(row(o, 'Drywall screws')?.value).toBe('about 510');
    });
    it('sheet size and walls-only change the count', () => {
      expect(main(run('drywall', { ...room, sheet: '4x12' }))).toBe('12 sheets'); // 542.3/48 = 11.3
      const wallsOnly = run('drywall', { ...room, ceiling: 'no' });
      expect(main(wallsOnly)).toBe('12 sheets'); // 383.9/32 = 11.997
      expect(row(wallsOnly, 'Ceiling area')).toBeUndefined();
    });
    it('uses measured areas and does not round exact answers up', () => {
      expect(main(run('drywall', { mode: 'area', wallArea: 320, ceilingArea: 0, sheet: '4x8', waste: 0 }))).toBe('10 sheets');
      expect(main(run('drywall', { mode: 'area', wallArea: 320, ceilingArea: 0, sheet: '4x8', waste: 10 }))).toBe('11 sheets'); // 352/32 = 11 exactly
      expect(main(run('drywall', { mode: 'area', wallArea: 32, ceilingArea: 0, sheet: '4x8', waste: 0 }))).toBe('1 sheet');
    });
    it('counts screws per sheet from framing and spacing', () => {
      expect(screwsPerSheet(4, 8, 16, 16)).toBe(28); // 7 studs x 4
      expect(screwsPerSheet(4, 8, 16, 12)).toBe(35); // 7 joists x 5
      expect(screwsPerSheet(4, 8, 24, 12)).toBe(25); // 5 x 5
      expect(screwsPerSheet(4.5, 12, 16, 16)).toBe(50); // 10 x 5
      // Walls on 24 in framing drop to 12 in screw spacing: 320/32 * 25 = 250
      expect(row(run('drywall', { mode: 'area', wallArea: 320, ceilingArea: 0, sheet: '4x8', framing: '24', waste: 0 }), 'Drywall screws')?.value).toBe('about 250');
    });
    it('rejects impossible rooms', () => {
      expect(run('drywall', { ...room, length: '' }).ok).toBe(false);
      expect(run('drywall', { ...room, doors: 30 }).ok).toBe(false);
      expect(run('drywall', { mode: 'area', wallArea: 0, ceilingArea: 0 }).ok).toBe(false);
    });
  });
  describe('3d print cost', () => {
    const row = (o: CalcOutput, label: string) => (o.ok ? o.rows.find((r) => r.label.startsWith(label))?.value : undefined);
    const print = { mode: 'cost', grams: 50, hours: 3, minutes: 0, pieces: 1, spool: 20, spoolWeight: 1000, watts: 100, rate: 0.18, printer: 300, life: 5000, fail: 10 };

    it('matches the hand-worked 50 g, 3-hour print', () => {
      // 50/1000*20 = 1.00; 0.1 kW*3 h*0.18 = 0.054; 300/5000*3 = 0.18; sum 1.234; /0.9 = 1.3711
      const o = run('3d-print-cost', print);
      expect(main(o)).toBe('$1.37');
      expect(row(o, 'Filament')).toBe('$1.00');
      expect(row(o, 'Electricity')).toBe('$0.05');
      expect(row(o, 'Printer wear')).toBe('$0.18');
      expect(row(o, 'Share of failed prints')).toBe('$0.14');
      expect(main(run('3d-print-cost', { ...print, fail: 0 }))).toBe('$1.23');
    });
    it('half of prints failing doubles the cost', () => {
      // 1.234 / 0.5 = 2.468, where adding 50% would wrongly give 1.851
      expect(main(run('3d-print-cost', { ...print, fail: 50 }))).toBe('$2.47');
    });
    it('splits a full plate and adds minutes', () => {
      // 200/750*30 = 8; 0.12*10.5*0.2 = 0.252; no wear, no failures; 8.252/4 = 2.063
      const o = run('3d-print-cost', { ...print, grams: 200, spool: 30, spoolWeight: 750, hours: 10, minutes: 30, watts: 120, rate: 0.2, printer: 0, life: '', fail: 0, pieces: 4 });
      expect(main(o)).toBe('$2.06');
      expect(row(o, 'Whole print (4 pieces)')).toBe('$8.25');
      expect(row(o, 'Printer wear')).toBeUndefined();
    });
    it('sets a price that still leaves the markup after fees', () => {
      const sell = { ...print, mode: 'sell', labor: 10, wage: 15, extras: 0, markup: 50, fee: 10 };
      // 1.3711 + 2.50 = 3.8711; x1.5 = 5.8067; /0.9 = 6.4519; fee 0.6452; profit 3.8711*0.5 = 1.9356
      const o = run('3d-print-cost', sell);
      expect(main(o)).toBe('$6.45');
      expect(row(o, 'Selling fees')).toBe('$0.65');
      expect(row(o, 'Profit')).toBe('$1.94');
      // Two pieces: (1.3711 + 2.50)/2 + 1 = 2.9356; x1.5 /0.9 = 4.8926
      expect(main(run('3d-print-cost', { ...sell, pieces: 2, extras: 1 }))).toBe('$4.89');
    });
    it('rejects missing or impossible numbers', () => {
      const cases: CalcValues[] = [{ grams: '' }, { hours: 0 }, { spoolWeight: 0 }, { pieces: 0 }, { life: 0 }, { fail: 100 }, { mode: 'sell', fee: 100 }];
      for (const bad of cases)
        expect(run('3d-print-cost', { ...print, ...bad }).ok, JSON.stringify(bad)).toBe(false);
    });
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
