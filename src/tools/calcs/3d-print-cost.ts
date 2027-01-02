import type { CalcDef } from '../types';
import { fmt, money, num } from '../../lib/format';

const pos = (v: unknown) => Math.max(0, num(v) || 0);
/** Small costs such as an hour of electricity shouldn't show as "$0.00". */
const cents = (n: number) => (n > 0 && n < 0.005 ? 'under $0.01' : money(n));

const def: CalcDef = {
  inputs: [
    {
      id: 'mode',
      label: 'Work out',
      type: 'select',
      default: 'cost',
      options: [
        { value: 'cost', label: 'What a print costs me' },
        { value: 'sell', label: 'A price to sell it for' },
      ],
    },
    { id: 'grams', label: 'Filament used', type: 'number', default: 50, min: 0, step: 'any', unit: 'g', hint: 'Your slicer shows this after slicing. Include supports and any purge waste.' },
    { id: 'hours', label: 'Print time, hours', type: 'number', default: 3, min: 0, step: 'any', unit: 'hr' },
    { id: 'minutes', label: 'Plus minutes', type: 'number', default: 0, min: 0, step: 'any', unit: 'min' },
    { id: 'pieces', label: 'Pieces in the print', type: 'number', default: 1, min: 1, step: 1 },
    { id: 'spool', label: 'Spool price', type: 'number', default: 20, min: 0, step: 'any', unit: '$' },
    { id: 'spoolWeight', label: 'Filament on the spool', type: 'number', default: 1000, min: 0, step: 'any', unit: 'g', hint: 'Most spools hold 1,000 g (1 kg). Don’t count the empty spool.' },
    { id: 'watts', label: 'Printer power', type: 'number', default: 100, min: 0, step: 'any', unit: 'W', hint: 'The average while printing, not the maximum on the power supply. 100 W is a fair guess for PLA.' },
    { id: 'rate', label: 'Electricity price', type: 'number', default: 0.18, min: 0, step: 'any', unit: '$/kWh', hint: 'It’s on your electric bill. 18 cents is 0.18.' },
    { id: 'printer', label: 'Printer price', type: 'number', default: 300, min: 0, step: 'any', unit: '$', hint: 'Use 0 to leave out wear on the printer.' },
    { id: 'life', label: 'Printer life', type: 'number', default: 5000, min: 0, step: 'any', unit: 'hr', hint: 'Printing hours you expect before replacing it. This is a guess, so change it if you like.' },
    { id: 'fail', label: 'Prints that fail', type: 'number', default: 10, min: 0, max: 90, step: 'any', unit: '%', hint: 'Spreads the cost of failed prints over the good ones.' },
    { id: 'labor', label: 'Hands-on time', type: 'number', default: 10, min: 0, step: 'any', unit: 'min', hint: 'For the whole print: setup, removing supports, sanding, packing.', showWhen: { field: 'mode', in: ['sell'] } },
    { id: 'wage', label: 'Your hourly rate', type: 'number', default: 15, min: 0, step: 'any', unit: '$/hr', showWhen: { field: 'mode', in: ['sell'] } },
    { id: 'extras', label: 'Extras per piece', type: 'number', default: 0, min: 0, step: 'any', unit: '$', hint: 'Box, magnets, screws, or postage you pay.', showWhen: { field: 'mode', in: ['sell'] } },
    { id: 'markup', label: 'Markup', type: 'number', default: 50, min: 0, step: 'any', unit: '%', showWhen: { field: 'mode', in: ['sell'] } },
    { id: 'fee', label: 'Selling fees', type: 'number', default: 10, min: 0, max: 90, step: 'any', unit: '%', hint: 'The marketplace’s total cut of the sale, including card fees. Use 0 for cash sales.', showWhen: { field: 'mode', in: ['sell'] } },
  ],
  compute: (v) => {
    const grams = pos(v.grams);
    if (!(grams > 0)) return { ok: false, error: 'Enter how many grams of filament the print uses.' };
    const hours = pos(v.hours) + pos(v.minutes) / 60;
    if (!(hours > 0)) return { ok: false, error: 'Enter the print time.' };
    const spoolWeight = pos(v.spoolWeight);
    if (!(spoolWeight > 0)) return { ok: false, error: 'Enter how many grams of filament the full spool holds.' };
    const pieces = Math.floor(num(v.pieces));
    if (!(pieces >= 1)) return { ok: false, error: 'Enter how many pieces are in the print (1 or more).' };
    const printer = pos(v.printer);
    const life = pos(v.life);
    if (printer > 0 && !(life > 0)) return { ok: false, error: 'Enter the printer’s life in hours, or set its price to 0.' };
    const fail = pos(v.fail);
    if (fail > 90) return { ok: false, error: 'The share of prints that fail can be 90% at most.' };

    const filament = (grams / spoolWeight) * pos(v.spool);
    const kwh = (pos(v.watts) / 1000) * hours;
    const power = kwh * pos(v.rate);
    const wear = printer > 0 ? (printer / life) * hours : 0;
    const base = filament + power + wear;
    // If 1 in 10 prints fails, 9 good ones pay for 10, so divide by 0.9 (not multiply by 1.1).
    const total = base / (1 - fail / 100);
    const each = total / pieces;

    const parts = [
      { label: 'Filament', value: cents(filament) },
      { label: 'Electricity', value: cents(power), note: `${fmt(kwh, 2)} kWh over ${fmt(hours, 1)} hours.` },
      ...(wear > 0 ? [{ label: 'Printer wear', value: cents(wear) }] : []),
      ...(fail > 0 ? [{ label: 'Share of failed prints', value: cents(total - base) }] : []),
    ];
    const whole = pieces > 1 ? [{ label: `Whole print (${fmt(pieces)} pieces)`, value: cents(total) }] : [];

    if (v.mode !== 'sell') {
      return {
        ok: true,
        rows: [{ label: pieces > 1 ? 'Cost per piece' : 'Cost of this print', value: cents(each), main: true }, ...whole, ...parts],
        notes: ['Your own time isn’t included. Switch to “A price to sell it for” to add it.'],
      };
    }

    const fee = pos(v.fee);
    if (fee > 90) return { ok: false, error: 'Selling fees can be 90% at most.' };
    const labor = ((pos(v.labor) / 60) * pos(v.wage)) / pieces;
    const extras = pos(v.extras);
    const full = each + labor + extras;
    const price = (full * (1 + pos(v.markup) / 100)) / (1 - fee / 100);
    const fees = price * (fee / 100);
    return {
      ok: true,
      rows: [
        { label: pieces > 1 ? 'Price to charge per piece' : 'Price to charge', value: money(price), main: true },
        { label: 'Profit per piece', value: money(price - fees - full), note: 'After fees and all the costs below, including pay for your time. Before income tax.' },
        ...(fee > 0 ? [{ label: 'Selling fees per piece', value: cents(fees) }] : []),
        { label: 'Your time per piece', value: cents(labor) },
        ...(extras > 0 ? [{ label: 'Extras per piece', value: cents(extras) }] : []),
        { label: 'Printing cost per piece', value: cents(each) },
        ...whole,
        ...parts,
      ],
      notes: ['This covers your costs; it doesn’t know what buyers will pay. Compare it with similar items, and check that the design’s license lets you sell prints.'],
    };
  },
};
export default def;
