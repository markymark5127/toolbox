import type { CalcDef } from '../types';
import { fmt, num } from '../../lib/format';

const IN3_PER_GAL = 231;
const OZ_PER_GAL = 128;
const L_PER_GAL = 3.785411784;
/** TotalBoat TableTop Epoxy instruction sheet: a seal coat covers "roughly 24 sq. ft." per gallon. */
const SEAL_SQFT_PER_GAL = 24;

const pos = (v: unknown) => Math.max(0, num(v) || 0);
/** Gallons once there's a gallon or more, fluid ounces below that. */
const amount = (gal: number) => (gal >= 1 ? `${fmt(gal, 2)} gal` : `${fmt(gal * OZ_PER_GAL, 1)} fl oz`);

const def: CalcDef = {
  inputs: [
    {
      id: 'shape',
      label: 'Shape',
      type: 'select',
      default: 'rect',
      options: [
        { value: 'rect', label: 'Rectangle (table, bar top, river, mold)' },
        { value: 'round', label: 'Round' },
        { value: 'area', label: 'Square feet I already measured' },
      ],
    },
    { id: 'length', label: 'Length', type: 'number', default: 48, min: 0, step: 'any', unit: 'in', showWhen: { field: 'shape', in: ['rect'] } },
    { id: 'width', label: 'Width', type: 'number', default: 24, min: 0, step: 'any', unit: 'in', showWhen: { field: 'shape', in: ['rect'] } },
    { id: 'diameter', label: 'Diameter', type: 'number', default: 36, min: 0, step: 'any', unit: 'in', showWhen: { field: 'shape', in: ['round'] } },
    { id: 'area', label: 'Area', type: 'number', default: 8, min: 0, step: 'any', unit: 'sq ft', showWhen: { field: 'shape', in: ['area'] } },
    { id: 'depth', label: 'Total depth of epoxy', type: 'number', default: 0.125, min: 0, step: 'any', unit: 'in', hint: '1/8 in = 0.125, 1/4 in = 0.25, 1/2 in = 0.5.' },
    { id: 'count', label: 'How many the same', type: 'number', default: 1, min: 1, step: 1 },
    {
      id: 'seal',
      label: 'Seal coat first?',
      type: 'select',
      default: 'yes',
      options: [
        { value: 'yes', label: 'Yes — bare wood or another porous surface' },
        { value: 'no', label: 'No — already sealed, or a mold' },
      ],
    },
    { id: 'maxPour', label: 'Deepest single pour allowed', type: 'number', default: 0.25, min: 0, step: 'any', unit: 'in', hint: 'It’s on your epoxy’s label. Often about 1/4 in for table-top epoxy; deep-pour epoxy allows more.' },
    {
      id: 'ratio',
      label: 'Mix ratio by volume (resin : hardener)',
      type: 'select',
      default: '1',
      options: [
        { value: '1', label: '1 : 1' },
        { value: '2', label: '2 : 1' },
        { value: '3', label: '3 : 1' },
        { value: '4', label: '4 : 1' },
      ],
    },
    { id: 'waste', label: 'Extra for waste', type: 'number', default: 10, min: 0, max: 100, step: 'any', unit: '%', hint: '10% covers what sticks to cups and tools. Use about 30% if it will run over the edges.' },
  ],
  compute: (v) => {
    let sqIn: number;
    if (v.shape === 'round') sqIn = Math.PI * (pos(v.diameter) / 2) ** 2;
    else if (v.shape === 'area') sqIn = pos(v.area) * 144;
    else sqIn = pos(v.length) * pos(v.width);
    if (!(sqIn > 0)) return { ok: false, error: 'Enter the size of the surface or mold.' };
    const depth = pos(v.depth);
    if (!(depth > 0)) return { ok: false, error: 'Enter how deep the epoxy should be. 1/8 inch is 0.125.' };
    const count = num(v.count);
    if (!(count >= 1)) return { ok: false, error: 'Enter how many pieces you’re making (1 or more).' };

    sqIn *= Math.floor(count);
    const extra = 1 + Math.min(100, pos(v.waste)) / 100;
    const pour = ((sqIn * depth) / IN3_PER_GAL) * extra;
    const seal = v.seal === 'no' ? 0 : (sqIn / 144 / SEAL_SQFT_PER_GAL) * extra;
    const total = pour + seal;

    const parts = Math.max(1, num(v.ratio) || 1);
    const hardener = total / (parts + 1);
    const maxPour = pos(v.maxPour);
    // The tiny offset stops floating-point dust from adding a whole extra pour.
    const pours = maxPour > 0 ? Math.max(1, Math.ceil(depth / maxPour - 1e-9)) : 0;

    return {
      ok: true,
      rows: [
        {
          label: 'Mixed epoxy needed',
          value: amount(total),
          main: true,
          note: `${total >= 1 ? `${fmt(total * OZ_PER_GAL)} fl oz` : `${fmt(total, 2)} gal`}, or ${fmt(total * L_PER_GAL, 2)} liters. Resin and hardener together, extra included.`,
        },
        { label: 'Resin (part A)', value: amount(total - hardener) },
        { label: 'Hardener (part B)', value: amount(hardener) },
        ...(seal > 0 ? [{ label: 'Seal coat', value: amount(seal), note: 'Included in the total. Mix it separately and brush it on thin.' }] : []),
        { label: seal > 0 ? 'Main pour' : 'Pour', value: amount(pour) },
        ...(pours > 0
          ? [{
              label: 'Number of pours',
              value: fmt(pours),
              ...(pours > 1 ? { note: `About ${+(depth / pours).toFixed(3)} in deep and ${amount(pour / pours)} each. Follow the label for the wait between pours.` } : {}),
            }]
          : []),
        { label: 'Surface area', value: `${fmt(sqIn / 144, 1)} sq ft` },
      ],
      notes: [
        'Epoxy heats up as it cures. Pouring too deep, or leaving a lot of it sitting in the cup, can make it crack, yellow or get hot enough to burn you. Stay under the label’s limits for depth and batch size.',
        'The resin and hardener amounts are by volume. If you use a scale, use the ratio by weight from the label, which is often different.',
      ],
    };
  },
};
export default def;
