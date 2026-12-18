import type { CalcDef } from '../types';
import { money, num } from '../../lib/format';

const def: CalcDef = {
  inputs: [
    { id: 'bill', label: 'Bill amount', type: 'number', default: 60, min: 0, step: 'any', unit: '$' },
    { id: 'tip', label: 'Tip', type: 'number', default: 20, min: 0, max: 100, step: 'any', unit: '%' },
    { id: 'people', label: 'Split between', type: 'number', default: 1, min: 1, max: 100, step: 1, unit: 'people' },
    {
      id: 'round',
      label: 'Round up total per person',
      type: 'select',
      default: 'no',
      options: [
        { value: 'no', label: 'No' },
        { value: 'yes', label: 'Yes, to the next dollar' },
      ],
    },
  ],
  compute: (v) => {
    const bill = num(v.bill);
    const tipPct = num(v.tip);
    const people = Math.max(1, Math.floor(num(v.people) || 1));
    if (!(bill >= 0) || !(tipPct >= 0)) return { ok: false, error: 'Enter the bill and tip percentage.' };
    let tip = (bill * tipPct) / 100;
    let total = bill + tip;
    let per = total / people;
    if (v.round === 'yes') {
      per = Math.ceil(per - 1e-9);
      total = per * people;
      tip = total - bill;
    }
    return {
      ok: true,
      rows: [
        { label: people > 1 ? 'Each person pays' : 'Total', value: money(people > 1 ? per : total), main: true },
        { label: 'Tip', value: money(tip) },
        { label: 'Total with tip', value: money(total) },
        ...(people > 1 ? [{ label: 'Tip per person', value: money(tip / people) }] : []),
      ],
    };
  },
};
export default def;
