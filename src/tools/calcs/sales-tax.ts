import type { CalcDef } from '../types';
import { money, num } from '../../lib/format';

const def: CalcDef = {
  inputs: [
    {
      id: 'mode',
      label: 'I know the…',
      type: 'select',
      default: 'before',
      options: [
        { value: 'before', label: 'Price before tax' },
        { value: 'after', label: 'Total after tax' },
      ],
    },
    { id: 'amount', label: 'Amount', type: 'number', default: 100, min: 0, step: 'any', unit: '$' },
    {
      id: 'rate',
      label: 'Sales tax rate',
      type: 'number',
      default: 6,
      min: 0,
      max: 30,
      step: 'any',
      unit: '%',
      hint: 'Use your combined state + local rate. Rates change, so check your receipt or state revenue site.',
    },
  ],
  compute: (v) => {
    const amount = num(v.amount);
    const rate = num(v.rate);
    if (!(amount >= 0) || !(rate >= 0)) return { ok: false, error: 'Enter an amount and tax rate.' };
    const r = rate / 100;
    const pre = v.mode === 'after' ? amount / (1 + r) : amount;
    const tax = pre * r;
    const total = pre + tax;
    return {
      ok: true,
      rows: [
        v.mode === 'after'
          ? { label: 'Price before tax', value: money(pre), main: true }
          : { label: 'Total with tax', value: money(total), main: true },
        { label: 'Sales tax', value: money(tax) },
        v.mode === 'after' ? { label: 'Total paid', value: money(total) } : { label: 'Price before tax', value: money(pre) },
      ],
    };
  },
};
export default def;
