import type { CalcDef } from '../types';
import { fmt, num } from '../../lib/format';

const CU_FT_PER_YD = 27;
const BAG_YIELD: Record<string, number> = { '40': 0.3, '60': 0.45, '80': 0.6 }; // cu ft per bag

const def: CalcDef = {
  inputs: [
    {
      id: 'shape',
      label: 'Shape',
      type: 'select',
      default: 'slab',
      options: [
        { value: 'slab', label: 'Slab / patio / footing (rectangle)' },
        { value: 'round', label: 'Round column / post hole' },
      ],
    },
    { id: 'length', label: 'Length', type: 'number', default: 10, min: 0, step: 'any', unit: 'ft', showWhen: { field: 'shape', in: ['slab'] } },
    { id: 'width', label: 'Width', type: 'number', default: 10, min: 0, step: 'any', unit: 'ft', showWhen: { field: 'shape', in: ['slab'] } },
    { id: 'thick', label: 'Thickness', type: 'number', default: 4, min: 0, step: 'any', unit: 'in', showWhen: { field: 'shape', in: ['slab'] } },
    { id: 'diam', label: 'Diameter', type: 'number', default: 10, min: 0, step: 'any', unit: 'in', showWhen: { field: 'shape', in: ['round'] } },
    { id: 'depth', label: 'Depth', type: 'number', default: 36, min: 0, step: 'any', unit: 'in', showWhen: { field: 'shape', in: ['round'] } },
    { id: 'qty', label: 'How many', type: 'number', default: 1, min: 1, step: 1 },
    { id: 'waste', label: 'Extra for waste/spillage', type: 'number', default: 10, min: 0, max: 50, step: 'any', unit: '%' },
  ],
  compute: (v) => {
    const qty = Math.max(1, Math.floor(num(v.qty) || 1));
    let cuft: number;
    if (v.shape === 'round') {
      const r = num(v.diam) / 12 / 2;
      cuft = Math.PI * r * r * (num(v.depth) / 12);
    } else {
      cuft = num(v.length) * num(v.width) * (num(v.thick) / 12);
    }
    if (!(cuft > 0)) return { ok: false, error: 'Enter the dimensions.' };
    cuft *= qty * (1 + (num(v.waste) || 0) / 100);
    const yd = cuft / CU_FT_PER_YD;
    return {
      ok: true,
      rows: [
        { label: 'Concrete needed', value: `${fmt(yd, 2)} cubic yards`, main: true },
        { label: 'In cubic feet', value: `${fmt(cuft, 1)} cu ft` },
        { label: 'In cubic meters', value: `${fmt(cuft * 0.0283168, 2)} m³` },
        { label: '80 lb bags', value: fmt(Math.ceil(cuft / BAG_YIELD['80'])) },
        { label: '60 lb bags', value: fmt(Math.ceil(cuft / BAG_YIELD['60'])) },
        { label: '40 lb bags', value: fmt(Math.ceil(cuft / BAG_YIELD['40'])) },
      ],
      notes: [
        'Bag counts assume typical yields (80 lb ≈ 0.6 cu ft, 60 lb ≈ 0.45 cu ft, 40 lb ≈ 0.3 cu ft). Check the bag label for your brand.',
        ...(yd >= 1 ? ['Over about 1 cubic yard, a ready-mix delivery is usually cheaper and easier than bags.'] : []),
      ],
    };
  },
};
export default def;
