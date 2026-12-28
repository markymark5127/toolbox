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

describe('epoxy resin', () => {
  const row = (o: CalcOutput, label: string) => (o.ok ? o.rows.find((r) => r.label.startsWith(label)) : undefined);
  const mold = { shape: 'rect', length: 48, width: 24, depth: 0.125, count: 1, seal: 'no', maxPour: 0.25, ratio: '1', waste: 0 };

  it('matches the hand-worked 48x24 table top', () => {
    // 48*24*0.125 = 144 in3 / 231 = 0.6234 gal; seal 8 sq ft / 24 = 0.3333 gal; (0.9567)*1.1 = 1.0524 gal
    const o = run('epoxy-resin', { ...mold, seal: 'yes', waste: 10 });
    expect(main(o)).toBe('1.05 gal');
    expect(row(o, 'Mixed epoxy')?.note).toContain('135 fl oz, or 3.98 liters'); // 134.7 oz
    expect(row(o, 'Resin')?.value).toBe('67.4 fl oz');
    expect(row(o, 'Hardener')?.value).toBe('67.4 fl oz');
    expect(row(o, 'Seal coat')?.value).toBe('46.9 fl oz'); // 0.36667 * 128
    expect(row(o, 'Main pour')?.value).toBe('87.8 fl oz'); // 0.68571 * 128
    expect(row(o, 'Surface area')?.value).toBe('8.0 sq ft');
  });
  it('one gallon covers 12.8 sq ft at 1/8 in and 6.4 at 1/4 in', () => {
    // The 1/4 in figure is also the one printed on TotalBoat's instruction sheet.
    const area = (sqft: number, depth: number) => main(run('epoxy-resin', { ...mold, shape: 'area', area: sqft, depth }));
    expect(area(12.834, 0.125)).toBe('1.00 gal');
    expect(area(6.417, 0.25)).toBe('1.00 gal');
  });
  it('splits a river table into pours and a 2:1 mix', () => {
    // 60*8*1.5 = 720 in3 / 231 = 3.1169 gal; hardener is a third; 1.5 in at 1 in per pour = 2 pours
    const o = run('epoxy-resin', { ...mold, length: 60, width: 8, depth: 1.5, maxPour: 1, ratio: '2' });
    expect(main(o)).toBe('3.12 gal');
    expect(row(o, 'Resin')?.value).toBe('2.08 gal');
    expect(row(o, 'Hardener')?.value).toBe('1.04 gal');
    expect(row(o, 'Number of pours')).toMatchObject({ value: '2', note: expect.stringContaining('0.75 in deep and 1.56 gal each') });
    expect(row(o, 'Seal coat')).toBeUndefined();
  });
  it('does not add a pour for exact multiples, and skips the row with no limit', () => {
    expect(row(run('epoxy-resin', { ...mold, depth: 0.3, maxPour: 0.1 }), 'Number of pours')?.value).toBe('3');
    // 1/4 in under a 1/8 in limit: the depth must not round up past the limit
    expect(row(run('epoxy-resin', { ...mold, depth: 0.25, maxPour: 0.125 }), 'Number of pours')).toMatchObject({ value: '2', note: expect.stringContaining('About 0.125 in deep') });
    expect(row(run('epoxy-resin', { ...mold, maxPour: '' }), 'Number of pours')).toBeUndefined();
  });
  it('handles round pieces and several at once', () => {
    // 4 coasters: pi*2^2*0.25*4 = 12.566 in3 / 231 * 128 = 6.96 fl oz
    expect(main(run('epoxy-resin', { ...mold, shape: 'round', diameter: 4, depth: 0.25, count: 4 }))).toBe('7.0 fl oz');
  });
  it('rejects missing sizes', () => {
    expect(run('epoxy-resin', { ...mold, width: '' }).ok).toBe(false);
    expect(run('epoxy-resin', { ...mold, depth: 0 }).ok).toBe(false);
    expect(run('epoxy-resin', { ...mold, count: 0 }).ok).toBe(false);
  });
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
});

describe('gaming', () => {
  it('CS2 to Valorant divides by ~3.18', () => {
    expect(main(run('sensitivity-converter', { from: 'cs2', to: 'valorant', sens: 2 }))).toBe('0.6286');
  });
  it('eDPI', () => {
    expect(main(run('edpi', { dpi: 800, sens: 0.4 }))).toBe('320');
  });
});
