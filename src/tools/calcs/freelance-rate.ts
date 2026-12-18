import type { CalcDef } from '../types';
import { fmt, money, num } from '../../lib/format';

const def: CalcDef = {
  inputs: [
    { id: 'income', label: 'Take-home pay you want per year', type: 'number', default: 75000, min: 0, step: 'any', unit: '$' },
    { id: 'expenses', label: 'Business expenses per year', type: 'number', default: 6000, min: 0, step: 'any', unit: '$', hint: 'Software, equipment, insurance, health coverage, etc.' },
    { id: 'tax', label: 'Estimated tax rate', type: 'number', default: 28, min: 0, max: 70, step: 'any', unit: '%', hint: 'Income + self-employment tax combined. Your accountant can give you a better number.' },
    { id: 'hours', label: 'Billable hours per week', type: 'number', default: 30, min: 1, max: 80, step: 'any', unit: 'hrs' },
    { id: 'weeksOff', label: 'Weeks off per year', type: 'number', default: 4, min: 0, max: 40, step: 1, unit: 'weeks', hint: 'Vacation, holidays, sick days.' },
  ],
  compute: (v) => {
    const income = num(v.income);
    const expenses = num(v.expenses) || 0;
    const tax = num(v.tax) || 0;
    const hours = num(v.hours);
    const weeks = 52 - (num(v.weeksOff) || 0);
    if (!(income >= 0) || !(hours > 0) || !(weeks > 0) || tax >= 100) return { ok: false, error: 'Check your numbers.' };
    const gross = income / (1 - tax / 100) + expenses;
    const billable = hours * weeks;
    const rate = gross / billable;
    return {
      ok: true,
      rows: [
        { label: 'Minimum hourly rate', value: money(rate), main: true },
        { label: 'Day rate (8 hrs)', value: money(rate * 8) },
        { label: 'Revenue needed per year', value: money(gross) },
        { label: 'Revenue needed per month', value: money(gross / 12) },
        { label: 'Billable hours per year', value: fmt(billable) },
      ],
      notes: ['This is a floor, not a target — most freelancers add 10–30% for slow months and unpaid admin time.'],
    };
  },
};
export default def;
