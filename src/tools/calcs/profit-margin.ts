import type { CalcDef } from '../types';
import { money, num, pct } from '../../lib/format';

const def: CalcDef = {
  inputs: [
    {
      id: 'mode',
      label: 'Calculate',
      type: 'select',
      default: 'margin',
      options: [
        { value: 'margin', label: 'Margin from cost and price' },
        { value: 'price-margin', label: 'Price for a target margin' },
        { value: 'price-markup', label: 'Price for a target markup' },
      ],
    },
    { id: 'cost', label: 'Cost', type: 'number', default: 40, min: 0, step: 'any', unit: '$' },
    { id: 'price', label: 'Selling price', type: 'number', default: 60, min: 0, step: 'any', unit: '$', showWhen: { field: 'mode', in: ['margin'] } },
    { id: 'margin', label: 'Target margin', type: 'number', default: 35, min: 0, max: 99.9, step: 'any', unit: '%', showWhen: { field: 'mode', in: ['price-margin'] } },
    { id: 'markup', label: 'Target markup', type: 'number', default: 50, min: 0, step: 'any', unit: '%', showWhen: { field: 'mode', in: ['price-markup'] } },
  ],
  compute: (v) => {
    const cost = num(v.cost);
    if (!(cost >= 0)) return { ok: false, error: 'Enter the cost.' };
    let price: number;
    if (v.mode === 'price-margin') {
      const m = num(v.margin);
      if (!(m >= 0 && m < 100)) return { ok: false, error: 'Margin must be between 0 and 99.9%.' };
      price = cost / (1 - m / 100);
    } else if (v.mode === 'price-markup') {
      const mk = num(v.markup);
      if (!(mk >= 0)) return { ok: false, error: 'Enter a markup percentage.' };
      price = cost * (1 + mk / 100);
    } else {
      price = num(v.price);
      if (!(price > 0)) return { ok: false, error: 'Enter a selling price above $0.' };
    }
    const profit = price - cost;
    const margin = price > 0 ? (profit / price) * 100 : 0;
    const markup = cost > 0 ? (profit / cost) * 100 : NaN;
    return {
      ok: true,
      rows: [
        v.mode === 'margin'
          ? { label: 'Profit margin', value: pct(margin), main: true }
          : { label: 'Selling price', value: money(price), main: true },
        { label: 'Profit per sale', value: money(profit) },
        { label: 'Margin', value: pct(margin) },
        { label: 'Markup', value: Number.isFinite(markup) ? pct(markup) : '—' },
        ...(v.mode !== 'margin' ? [] : [{ label: 'Selling price', value: money(price) }]),
      ],
      notes: profit < 0 ? ['You are selling below cost.'] : undefined,
    };
  },
};
export default def;
