import type { CalcDef } from '../types';
import { fmt, money, num } from '../../lib/format';

const HOURLY = { field: 'period', in: ['hour'] };
const HOURS_IN_WEEK = 168;

const def: CalcDef = {
  inputs: [
    {
      id: 'period',
      label: 'I know my pay per',
      type: 'select',
      default: 'hour',
      options: [
        { value: 'hour', label: 'Hour' },
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
        { value: 'biweek', label: 'Two weeks (26 paychecks a year)' },
        { value: 'semimonth', label: 'Half month (24 paychecks a year)' },
        { value: 'month', label: 'Month' },
        { value: 'year', label: 'Year (salary)' },
      ],
    },
    { id: 'pay', label: 'Pay before taxes', type: 'number', default: 25, min: 0, step: 'any', unit: '$' },
    { id: 'hours', label: 'Hours per week', type: 'number', default: 40, min: 1, max: 168, step: 'any', unit: 'hrs' },
    { id: 'days', label: 'Days per week', type: 'number', default: 5, min: 1, max: 7, step: 'any', unit: 'days' },
    { id: 'weeks', label: 'Paid weeks per year', type: 'number', default: 52, min: 1, max: 52, step: 'any', unit: 'weeks', hint: 'Keep 52 if your time off is paid. Subtract any weeks you take off without pay.' },
    { id: 'overtime', label: 'Overtime hours per week', type: 'number', default: 0, min: 0, max: 128, step: 'any', unit: 'hrs', hint: 'On top of the hours above. Leave at 0 if you don’t get any.', showWhen: HOURLY },
    {
      id: 'otRate',
      label: 'Overtime pays',
      type: 'select',
      default: '1.5',
      options: [
        { value: '1.5', label: 'Time and a half (1.5×)' },
        { value: '2', label: 'Double time (2×)' },
        { value: '1', label: 'Regular rate (1×)' },
      ],
      showWhen: HOURLY,
    },
  ],
  compute: (v) => {
    const pay = num(v.pay);
    const hours = num(v.hours);
    const days = num(v.days);
    const weeks = num(v.weeks);
    const hourly = v.period === 'hour';
    // The overtime fields are hidden unless pay is hourly, so ignore whatever was left in them.
    const overtime = hourly ? Math.max(0, num(v.overtime) || 0) : 0;

    if (!(pay > 0)) return { ok: false, error: 'Enter your pay.' };
    if (!(hours > 0)) return { ok: false, error: 'Enter how many hours you work per week.' };
    if (hours + overtime > HOURS_IN_WEEK) return { ok: false, error: 'There are only 168 hours in a week — check your hours.' };
    if (!(days > 0 && days <= 7)) return { ok: false, error: 'Days per week should be between 1 and 7.' };
    if (!(weeks > 0 && weeks <= 52)) return { ok: false, error: 'Paid weeks per year should be between 1 and 52.' };

    const overtimeWeek = overtime * pay * (num(v.otRate) || 1.5);
    const perYear: Record<string, number> = {
      hour: (pay * hours + overtimeWeek) * weeks,
      day: pay * days * weeks,
      week: pay * weeks,
      biweek: (pay / 2) * weeks,
      semimonth: pay * 24,
      month: pay * 12,
      year: pay,
    };
    const year = perYear[String(v.period)] ?? perYear.hour;
    const week = year / weeks;
    const hoursPerYear = (hours + overtime) * weeks;
    const perHour = year / hoursPerYear;

    const yearRow = { label: 'Per year', value: money(year), main: hourly };
    const hourRow = { label: 'Per hour', value: money(perHour), main: !hourly };
    return {
      ok: true,
      rows: [
        ...(hourly ? [yearRow] : [hourRow, yearRow]),
        { label: 'Per month (average)', value: money(year / 12) },
        { label: 'Twice a month (24 checks)', value: money(year / 24) },
        { label: 'Every two weeks', value: money(week * 2) },
        { label: 'Per week', value: money(week) },
        { label: 'Per day', value: money(week / days) },
        ...(overtime > 0
          ? [
              { label: 'Overtime part of the year', value: money(overtimeWeek * weeks) },
              { label: 'Average per hour with overtime', value: money(perHour) },
            ]
          : []),
        { label: 'Hours per year', value: fmt(hoursPerYear, Number.isInteger(hoursPerYear) ? 0 : 1) },
      ],
      notes: ['All amounts are before taxes and deductions, so your take-home pay will be lower.'],
    };
  },
};
export default def;
