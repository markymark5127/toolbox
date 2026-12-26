import type { CalcDef } from '../types';
import { num } from '../../lib/format';

/** Up to 4 decimals, or 4 significant digits below 1, with no trailing zeros ("11.52", "0.004"). */
export const tidy = (n: number): string => {
  if (!Number.isFinite(n)) return '—';
  const clean = Math.abs(n) < 1e-12 ? 0 : n;
  return clean.toLocaleString('en-US', Math.abs(clean) < 1 ? { maximumSignificantDigits: 4 } : { maximumFractionDigits: 4 });
};

/** Wraps negative numbers so the working reads "50 − (−20)". */
const term = (n: number) => (n < 0 ? `(${tidy(n)})` : tidy(n));

const def: CalcDef = {
  inputs: [
    {
      id: 'mode',
      label: 'What do you want to find?',
      type: 'select',
      default: 'of',
      options: [
        { value: 'of', label: 'A percent of a number' },
        { value: 'what', label: 'What percent is A of B?' },
        { value: 'change', label: 'Percent increase or decrease' },
        { value: 'adjust', label: 'Add or take off a percent' },
        { value: 'reverse', label: 'Undo a percent change' },
      ],
    },
    { id: 'pct', label: 'Percent', type: 'number', default: 18, step: 'any', unit: '%', showWhen: { field: 'mode', in: ['of'] } },
    { id: 'base', label: 'Of this number', type: 'number', default: 64, step: 'any', showWhen: { field: 'mode', in: ['of'] } },

    { id: 'part', label: 'A (the part)', type: 'number', default: 42, step: 'any', showWhen: { field: 'mode', in: ['what'] } },
    { id: 'whole', label: 'B (the whole)', type: 'number', default: 56, step: 'any', showWhen: { field: 'mode', in: ['what'] } },

    { id: 'from', label: 'Old number', type: 'number', default: 80, step: 'any', showWhen: { field: 'mode', in: ['change'] } },
    { id: 'to', label: 'New number', type: 'number', default: 100, step: 'any', showWhen: { field: 'mode', in: ['change'] } },

    {
      id: 'dir',
      label: 'Change',
      type: 'select',
      default: 'off',
      options: [
        { value: 'off', label: 'Taken off (discount, decrease)' },
        { value: 'add', label: 'Added on (tax, raise, increase)' },
      ],
      showWhen: { field: 'mode', in: ['adjust', 'reverse'] },
    },
    { id: 'rate', label: 'Percent', type: 'number', default: 25, min: 0, step: 'any', unit: '%', showWhen: { field: 'mode', in: ['adjust', 'reverse'] } },
    { id: 'start', label: 'Starting number', type: 'number', default: 80, step: 'any', showWhen: { field: 'mode', in: ['adjust'] } },
    { id: 'final', label: 'Final number', type: 'number', default: 60, step: 'any', showWhen: { field: 'mode', in: ['reverse'] } },
  ],
  compute: (v) => {
    if (v.mode === 'what') {
      const part = num(v.part);
      const whole = num(v.whole);
      if (Number.isNaN(part) || Number.isNaN(whole)) return { ok: false, error: 'Enter both numbers.' };
      if (whole === 0) return { ok: false, error: 'The whole (B) can’t be 0, because nothing can be a percent of zero.' };
      const p = (part / whole) * 100;
      return {
        ok: true,
        rows: [
          { label: `${tidy(part)} out of ${tidy(whole)}`, value: `${tidy(p)}%`, main: true, note: `${term(part)} ÷ ${term(whole)} × 100 = ${tidy(p)}` },
          ...(p >= 0 && p <= 100 ? [{ label: 'The rest', value: `${tidy(100 - p)}%` }] : []),
          { label: 'As a decimal', value: tidy(part / whole) },
        ],
      };
    }

    if (v.mode === 'change') {
      const from = num(v.from);
      const to = num(v.to);
      if (Number.isNaN(from) || Number.isNaN(to)) return { ok: false, error: 'Enter the old and new numbers.' };
      if (from === 0) return { ok: false, error: 'Percent change from 0 isn’t defined. Compare the two numbers directly instead.' };
      const diff = to - from;
      const p = (diff / Math.abs(from)) * 100;
      const word = diff > 0 ? 'increase' : 'decrease';
      return {
        ok: true,
        rows: [
          {
            label: `From ${tidy(from)} to ${tidy(to)}`,
            value: diff === 0 ? 'No change' : `${tidy(Math.abs(p))}% ${word}`,
            main: true,
            note: `(${term(to)} − ${term(from)}) ÷ ${tidy(Math.abs(from))} × 100 = ${tidy(p)}`,
          },
          { label: 'Difference', value: tidy(diff) },
          ...(diff !== 0 && from > 0 && to > 0
            ? [{ label: 'To get back to the old number', value: `${tidy((Math.abs(diff) / to) * 100)}% ${diff > 0 ? 'decrease' : 'increase'}` }]
            : []),
        ],
        notes: from < 0 ? ['The old number is negative, so this divides by its size without the minus sign. Percent change is easy to misread with negative numbers.'] : undefined,
      };
    }

    if (v.mode === 'adjust' || v.mode === 'reverse') {
      const rate = num(v.rate);
      const add = v.dir === 'add';
      const known = num(v.mode === 'adjust' ? v.start : v.final);
      if (Number.isNaN(rate) || Number.isNaN(known)) return { ok: false, error: 'Enter the percent and the number.' };
      if (rate < 0) return { ok: false, error: 'Enter the percent without a minus sign, then choose added on or taken off.' };
      const factor = (add ? 100 + rate : 100 - rate) / 100;
      const working = `(100 ${add ? '+' : '−'} ${tidy(rate)}) ÷ 100`;

      if (v.mode === 'adjust') {
        const out = known * factor;
        return {
          ok: true,
          rows: [
            { label: `${tidy(known)} ${add ? 'plus' : 'minus'} ${tidy(rate)}%`, value: tidy(out), main: true, note: `${term(known)} × ${working} = ${tidy(out)}` },
            { label: add ? 'Amount added' : 'Amount taken off', value: tidy((known * rate) / 100) },
          ],
        };
      }
      if (factor <= 0) return { ok: false, error: 'Taking off 100% or more leaves nothing to work back from. Enter a percent below 100.' };
      const start = known / factor;
      return {
        ok: true,
        rows: [
          { label: `Before ${tidy(rate)}% was ${add ? 'added' : 'taken off'}`, value: tidy(start), main: true, note: `${term(known)} ÷ (${working}) = ${tidy(start)}` },
          { label: add ? 'Amount added' : 'Amount taken off', value: tidy(Math.abs(known - start)) },
        ],
      };
    }

    const pct = num(v.pct);
    const base = num(v.base);
    if (Number.isNaN(pct) || Number.isNaN(base)) return { ok: false, error: 'Enter the percent and the number.' };
    const out = (pct * base) / 100;
    return {
      ok: true,
      rows: [
        { label: `${tidy(pct)}% of ${tidy(base)}`, value: tidy(out), main: true, note: `${term(pct)} × ${term(base)} ÷ 100 = ${tidy(out)}` },
        ...(pct >= 0 && pct <= 100 ? [{ label: 'The rest', value: tidy(base - out) }] : []),
      ],
    };
  },
};
export default def;
