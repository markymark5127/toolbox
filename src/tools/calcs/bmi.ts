import type { CalcDef } from '../types';
import { bmiCategory, bmiOf, heightInputs, weightInputs } from '../../lib/body';
import { LB_PER_KG, UNIT_INPUTS, fmt, heightCm, weightKg } from '../../lib/format';

const def: CalcDef = {
  inputs: [UNIT_INPUTS.units, ...weightInputs(), ...heightInputs],
  compute: (v) => {
    const kg = weightKg(v.units, v.lb, v.kg);
    const cm = heightCm(v.units, v.ft, v.in, v.cm);
    if (!(kg > 20 && kg < 500) || !(cm > 90 && cm < 260)) return { ok: false, error: 'Enter a valid height and weight.' };
    const bmi = bmiOf(kg, cm);
    const m2 = (cm / 100) ** 2;
    const lo = 18.5 * m2;
    const hi = 24.9 * m2;
    const range =
      v.units === 'metric' ? `${fmt(lo, 1)}–${fmt(hi, 1)} kg` : `${fmt(lo * LB_PER_KG)}–${fmt(hi * LB_PER_KG)} lb`;
    return {
      ok: true,
      rows: [
        { label: 'BMI', value: fmt(bmi, 1), main: true },
        { label: 'Category', value: bmiCategory(bmi) },
        { label: 'BMI 18.5–24.9 range for your height', value: range },
      ],
      notes: ['BMI is a rough screening number for adults. It does not account for muscle, age, or body shape.'],
    };
  },
};
export default def;
