import type { CalcDef } from '../types';
import { fmt, num } from '../../lib/format';

const DOOR_SQFT = 20;
const WINDOW_SQFT = 15;

const def: CalcDef = {
  inputs: [
    { id: 'length', label: 'Room length', type: 'number', default: 12, min: 0, step: 'any', unit: 'ft' },
    { id: 'width', label: 'Room width', type: 'number', default: 12, min: 0, step: 'any', unit: 'ft' },
    { id: 'height', label: 'Wall height', type: 'number', default: 8, min: 0, step: 'any', unit: 'ft' },
    { id: 'doors', label: 'Doors', type: 'number', default: 1, min: 0, step: 1 },
    { id: 'windows', label: 'Windows', type: 'number', default: 2, min: 0, step: 1 },
    { id: 'coats', label: 'Coats', type: 'number', default: 2, min: 1, max: 4, step: 1 },
    {
      id: 'ceiling',
      label: 'Paint the ceiling too?',
      type: 'select',
      default: 'no',
      options: [
        { value: 'no', label: 'No' },
        { value: 'yes', label: 'Yes' },
      ],
    },
    { id: 'coverage', label: 'Coverage per gallon', type: 'number', default: 350, min: 100, max: 600, step: 'any', unit: 'sq ft', hint: 'Most paint cans list 350–400 sq ft per gallon.' },
  ],
  compute: (v) => {
    const L = num(v.length);
    const W = num(v.width);
    const H = num(v.height);
    if (!(L > 0 && W > 0 && H > 0)) return { ok: false, error: 'Enter the room size.' };
    const walls = Math.max(0, 2 * (L + W) * H - (num(v.doors) || 0) * DOOR_SQFT - (num(v.windows) || 0) * WINDOW_SQFT);
    const ceiling = v.ceiling === 'yes' ? L * W : 0;
    const coats = Math.max(1, num(v.coats) || 1);
    const coverage = num(v.coverage) || 350;
    const wallGal = (walls * coats) / coverage;
    const ceilGal = (ceiling * coats) / coverage;
    const total = wallGal + ceilGal;
    const gallons = Math.floor(total);
    const quarts = Math.ceil((total - gallons) * 4);
    const buy = quarts >= 3 ? `${gallons + 1} gallon${gallons + 1 === 1 ? '' : 's'}` : `${gallons} gal + ${quarts} qt`;
    return {
      ok: true,
      rows: [
        { label: 'Paint to buy', value: total <= 0 ? '—' : buy.replace(/^0 gal \+ /, ''), main: true },
        { label: 'Total paint', value: `${fmt(total, 2)} gallons` },
        { label: 'Wall area (minus doors/windows)', value: `${fmt(walls)} sq ft` },
        ...(ceiling ? [{ label: 'Ceiling area', value: `${fmt(ceiling)} sq ft` }, { label: 'Ceiling paint', value: `${fmt(ceilGal, 2)} gallons` }] : []),
      ],
      notes: ['Dark colors, fresh drywall or a big color change may need a primer coat first.'],
    };
  },
};
export default def;
