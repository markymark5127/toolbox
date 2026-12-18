import type { CalcDef } from '../types';
import { bodyInputs, harrisBenedict, mifflin, readBody } from '../../lib/body';
import { fmt } from '../../lib/format';

const def: CalcDef = {
  inputs: bodyInputs(),
  compute: (v) => {
    const b = readBody(v);
    if (typeof b === 'string') return { ok: false, error: b };
    const m = mifflin(b);
    const hb = harrisBenedict(b);
    return {
      ok: true,
      rows: [
        { label: 'BMR (Mifflin-St Jeor)', value: `${fmt(m)} kcal/day`, main: true },
        { label: 'BMR (Harris-Benedict)', value: `${fmt(hb)} kcal/day` },
        { label: 'Per hour at rest', value: `${fmt(m / 24)} kcal` },
      ],
      notes: ['BMR is what your body burns at complete rest. Your daily total (TDEE) is higher once activity is added.'],
    };
  },
};
export default def;
