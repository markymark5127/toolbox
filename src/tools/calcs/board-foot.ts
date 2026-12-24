import type { CalcDef, CalcInput, CalcResultRow } from '../types';
import { fmt, money, num } from '../../lib/format';

/** Billed thickness in inches. Dealers price rough "quarter" sizes; 2× framing lumber uses its nominal 2 in. */
const THICKNESSES = [
  { value: '1', label: '4/4 or 1× (1 in)', short: '4/4' },
  { value: '1.25', label: '5/4 (1¼ in)', short: '5/4' },
  { value: '1.5', label: '6/4 (1½ in)', short: '6/4' },
  { value: '2', label: '8/4 or 2× (2 in)', short: '8/4' },
  { value: '2.5', label: '10/4 (2½ in)', short: '10/4' },
  { value: '3', label: '12/4 (3 in)', short: '12/4' },
  { value: '4', label: '16/4 or 4× (4 in)', short: '16/4' },
  { value: '0.75', label: '¾ in actual', short: '¾ in' },
  { value: '0.5', label: '½ in actual', short: '½ in' },
];
const COUNTS = ['1', '2', '3', '4'];

/** One board foot is 144 cubic inches: 1 in × 12 in × 12 in. */
export const boardFeet = (thickIn: number, widthIn: number, lengthFt: number): number => (thickIn * widthIn * lengthFt) / 12;

const sizeInputs = (n: number): CalcInput[] => {
  const label = (s: string) => (n === 1 ? s : `Size ${n} ${s.toLowerCase()}`);
  const boards = { field: 'mode', in: COUNTS.slice(n - 1) };
  const always = n === 1 ? undefined : boards;
  return [
    {
      id: `t${n}`,
      label: label('Thickness'),
      type: 'select',
      default: '1',
      options: THICKNESSES.map(({ value, label }) => ({ value, label })),
      hint: n === 1 ? 'Use the rough size the yard bills, not the planed size. A planed ¾ in board is usually sold as 4/4.' : undefined,
      showWhen: always,
    },
    { id: `w${n}`, label: label('Width'), type: 'number', default: 6, min: 0, step: 'any', unit: 'in', showWhen: always },
    { id: `l${n}`, label: label('Length'), type: 'number', default: 8, min: 0, step: 'any', showWhen: boards },
    { id: `q${n}`, label: n === 1 ? 'How many' : `Size ${n} quantity`, type: 'number', default: 1, min: 1, step: 1, showWhen: boards },
  ];
};

const def: CalcDef = {
  inputs: [
    {
      id: 'mode',
      label: 'What are you working out?',
      type: 'select',
      default: '1',
      options: [
        { value: '1', label: 'Board feet: one board size' },
        { value: '2', label: 'Board feet: 2 different sizes' },
        { value: '3', label: 'Board feet: 3 different sizes' },
        { value: '4', label: 'Board feet: 4 different sizes' },
        { value: 'linear', label: 'Turn board feet into linear feet' },
      ],
    },
    { id: 'bf', label: 'Board feet', type: 'number', default: 20, min: 0, step: 'any', unit: 'bd ft', showWhen: { field: 'mode', in: ['linear'] } },
    {
      id: 'unit',
      label: 'Board lengths are in',
      type: 'select',
      default: 'ft',
      options: [
        { value: 'ft', label: 'Feet' },
        { value: 'in', label: 'Inches' },
      ],
      showWhen: { field: 'mode', in: COUNTS },
    },
    ...[1, 2, 3, 4].flatMap(sizeInputs),
    { id: 'price', label: 'Price per board foot', type: 'number', min: 0, step: 'any', unit: '$', hint: 'Optional.', showWhen: { field: 'mode', in: COUNTS } },
    {
      id: 'waste',
      label: 'Extra for waste',
      type: 'number',
      default: 0,
      min: 0,
      max: 100,
      step: 'any',
      unit: '%',
      hint: 'Leave at 0 for boards you have already picked out. For a project cut list, 15–20% is a common start.',
      showWhen: { field: 'mode', in: COUNTS },
    },
  ],
  compute: (v) => {
    const thick = (n: number) => THICKNESSES.find((t) => t.value === String(v[`t${n}`])) ?? THICKNESSES[0];

    if (v.mode === 'linear') {
      const bf = num(v.bf);
      const w = num(v.w1);
      if (!(bf > 0 && w > 0)) return { ok: false, error: 'Enter the board feet and the board width.' };
      const perFoot = boardFeet(num(thick(1).value), w, 1);
      return {
        ok: true,
        rows: [
          { label: 'Linear feet', value: `${fmt(bf / perFoot, 1)} ft`, main: true },
          { label: 'Board feet in each linear foot', value: fmt(perFoot, 3) },
        ],
        notes: ['Assumes every board is the width you entered. Hardwood usually comes in random widths, so use the average.'],
      };
    }

    const count = COUNTS.includes(String(v.mode)) ? num(v.mode) : 1;
    const inches = v.unit === 'in';
    const sizes: CalcResultRow[] = [];
    let total = 0;
    let linear = 0;
    for (let n = 1; n <= count; n++) {
      const t = thick(n);
      const w = num(v[`w${n}`]);
      const l = num(v[`l${n}`]);
      const q = Math.floor(num(v[`q${n}`]));
      if (!(w > 0 && l > 0 && q > 0)) {
        return { ok: false, error: `Enter the width, length and number of boards${count > 1 ? ` for size ${n}` : ''}.` };
      }
      const lengthFt = inches ? l / 12 : l;
      const bf = boardFeet(num(t.value), w, lengthFt) * q;
      total += bf;
      linear += lengthFt * q;
      sizes.push({ label: `${fmt(q)} × ${t.short}, ${+w.toFixed(3)} in × ${+l.toFixed(3)} ${inches ? 'in' : 'ft'}`, value: `${fmt(bf, 2)} bd ft` });
    }

    const waste = Math.min(100, Math.max(0, num(v.waste) || 0));
    const buy = total * (1 + waste / 100);
    const price = num(v.price);
    const rows: CalcResultRow[] = [
      { label: 'Board feet', value: `${fmt(total, 2)} bd ft`, main: true },
      ...(count > 1 ? sizes : []),
      ...(waste > 0 ? [{ label: `To buy, with ${+waste.toFixed(2)}% extra`, value: `${fmt(buy, 2)} bd ft` }] : []),
      ...(price > 0
        ? [
            { label: waste > 0 ? 'Cost with the extra' : 'Cost', value: money(buy * price) },
            { label: count > 1 ? 'Average price per linear foot' : 'Price per linear foot', value: money((total * price) / linear) },
          ]
        : []),
      { label: 'Linear feet', value: `${fmt(linear, 1)} ft` },
    ];
    return {
      ok: true,
      rows,
      notes: ['Yards measure and round in their own way, so the total on your ticket can be a little different. Cost is before tax.'],
    };
  },
};
export default def;
