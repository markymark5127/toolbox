import type { CalcDef } from '../types';
import { activityInput, bodyInputs, calorieFloor, mifflin, readBody } from '../../lib/body';
import { fmt, num } from '../../lib/format';

const def: CalcDef = {
  inputs: [...bodyInputs(), activityInput],
  compute: (v) => {
    const b = readBody(v);
    if (typeof b === 'string') return { ok: false, error: b };
    const bmr = mifflin(b);
    const tdee = bmr * (num(v.activity) || 1.2);
    const floor = calorieFloor(b.sex);
    const loseHalf = Math.max(tdee - 250, floor);
    const loseOne = Math.max(tdee - 500, floor);
    return {
      ok: true,
      rows: [
        { label: 'Maintenance calories (TDEE)', value: `${fmt(tdee)} kcal/day`, main: true },
        { label: 'BMR (at rest)', value: `${fmt(bmr)} kcal/day` },
        { label: 'Lose ~0.5 lb/week', value: `${fmt(loseHalf)} kcal/day` },
        { label: 'Lose ~1 lb/week', value: `${fmt(loseOne)} kcal/day` },
        { label: 'Gain ~0.5 lb/week', value: `${fmt(tdee + 250)} kcal/day` },
      ],
      notes:
        tdee - 500 < floor
          ? [`Weight-loss targets are capped at ${fmt(floor)} kcal/day, a common minimum without medical supervision.`]
          : undefined,
    };
  },
};
export default def;
