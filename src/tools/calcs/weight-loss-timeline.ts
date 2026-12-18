import type { CalcDef } from '../types';
import { activityInput, bmiOf, bodyInputs, calorieFloor, mifflin, readBody, weightInputs } from '../../lib/body';
import { LB_PER_KG, fmt, num } from '../../lib/format';

const KCAL_PER_LB = 3500;

const def: CalcDef = {
  inputs: [
    ...bodyInputs(),
    activityInput,
    ...weightInputs('Goal weight', 'goal').map((i) => ({ ...i, default: i.unit === 'lb' ? 165 : 75 })),
    {
      id: 'rate',
      label: 'Pace',
      type: 'select',
      default: '1',
      options: [
        { value: '0.5', label: 'Gentle — 0.5 lb (0.25 kg) / week' },
        { value: '1', label: 'Steady — 1 lb (0.45 kg) / week' },
        { value: '1.5', label: 'Faster — 1.5 lb (0.7 kg) / week' },
        { value: '2', label: 'Maximum — 2 lb (0.9 kg) / week' },
      ],
    },
  ],
  compute: (v) => {
    const b = readBody(v);
    if (typeof b === 'string') return { ok: false, error: b };
    const goalKg = v.units === 'metric' ? num(v.goalkg) : num(v.goallb) / LB_PER_KG;
    if (!(goalKg > 20)) return { ok: false, error: 'Enter a goal weight.' };
    if (goalKg >= b.kg) return { ok: false, error: 'Goal weight should be lower than your current weight.' };
    if (bmiOf(goalKg, b.cm) < 18.5) {
      return {
        ok: false,
        error:
          'That goal is below a BMI of 18.5 (underweight) for your height. Please talk with a doctor before aiming for it.',
      };
    }
    const rateLb = Math.min(Math.max(num(v.rate) || 1, 0.25), 2);
    const activity = num(v.activity) || 1.2;
    const floor = calorieFloor(b.sex);

    let kg = b.kg;
    let weeks = 0;
    let startIntake = 0;
    let endIntake = 0;
    let capped = false;
    while (kg > goalKg && weeks < 520) {
      const tdee = mifflin({ ...b, kg }) * activity;
      let intake = tdee - (rateLb * KCAL_PER_LB) / 7;
      if (intake < floor) {
        intake = floor;
        capped = true;
      }
      if (weeks === 0) startIntake = intake;
      endIntake = intake;
      const lostLb = ((tdee - intake) * 7) / KCAL_PER_LB;
      if (lostLb <= 0.01) break;
      kg -= lostLb / LB_PER_KG;
      weeks++;
    }
    if (kg > goalKg) {
      return {
        ok: false,
        error: 'At a safe calorie minimum this goal would take years at your activity level. Try a nearer goal or more activity.',
      };
    }

    const date = new Date(Date.now() + weeks * 7 * 86400000);
    const toLose = (b.kg - goalKg) * (v.units === 'metric' ? 1 : LB_PER_KG);
    const unit = v.units === 'metric' ? 'kg' : 'lb';
    const notes = [
      'Estimate uses the Mifflin-St Jeor equation and ~3,500 kcal per pound. Real progress is rarely a straight line — water weight, sleep and muscle all move the scale.',
    ];
    if (capped) {
      notes.push(
        `Your pace was slowed where needed so daily calories never go below ${fmt(floor)}, a common minimum without medical supervision.`,
      );
    }
    return {
      ok: true,
      rows: [
        { label: 'Estimated time', value: `${weeks} weeks (~${fmt(weeks / 4.345, 1)} months)`, main: true },
        { label: 'Estimated goal date', value: date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) },
        { label: 'Weight to lose', value: `${fmt(toLose, 1)} ${unit}` },
        { label: 'Daily calories to start', value: `${fmt(startIntake)} kcal` },
        { label: 'Daily calories near the end', value: `${fmt(endIntake)} kcal` },
      ],
      notes,
    };
  },
};
export default def;
