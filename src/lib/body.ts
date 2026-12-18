import type { CalcInput, CalcValues } from '../tools/types';
import { UNIT_INPUTS, heightCm, num, weightKg } from './format';

const imperial = { field: 'units', in: ['imperial'] };
const metric = { field: 'units', in: ['metric'] };

export const sexInput: CalcInput = {
  id: 'sex',
  label: 'Sex',
  type: 'select',
  default: 'male',
  options: [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
  ],
};

export const ageInput: CalcInput = { id: 'age', label: 'Age', type: 'number', default: 30, min: 15, max: 100, unit: 'years' };

export const weightInputs = (label = 'Weight', prefix = ''): CalcInput[] => [
  { id: `${prefix}lb`, label, type: 'number', default: 180, min: 50, max: 1000, step: 'any', unit: 'lb', showWhen: imperial },
  { id: `${prefix}kg`, label, type: 'number', default: 82, min: 25, max: 450, step: 'any', unit: 'kg', showWhen: metric },
];

export const heightInputs: CalcInput[] = [
  { id: 'ft', label: 'Height (feet)', type: 'number', default: 5, min: 3, max: 8, unit: 'ft', showWhen: imperial },
  { id: 'in', label: 'Height (inches)', type: 'number', default: 10, min: 0, max: 11.9, step: 'any', unit: 'in', showWhen: imperial },
  { id: 'cm', label: 'Height', type: 'number', default: 178, min: 90, max: 250, step: 'any', unit: 'cm', showWhen: metric },
];

export const ACTIVITY = [
  { value: '1.2', label: 'Sedentary (little or no exercise)' },
  { value: '1.375', label: 'Light (exercise 1–3 days/week)' },
  { value: '1.55', label: 'Moderate (exercise 3–5 days/week)' },
  { value: '1.725', label: 'Active (exercise 6–7 days/week)' },
  { value: '1.9', label: 'Very active (hard training or physical job)' },
];

export const activityInput: CalcInput = {
  id: 'activity',
  label: 'Activity level',
  type: 'select',
  default: '1.375',
  options: ACTIVITY,
};

export const bodyInputs = (): CalcInput[] => [UNIT_INPUTS.units, sexInput, ageInput, ...weightInputs(), ...heightInputs];

export interface Body {
  sex: 'male' | 'female';
  age: number;
  kg: number;
  cm: number;
}

export const readBody = (v: CalcValues): Body | string => {
  const kg = weightKg(v.units, v.lb, v.kg);
  const cm = heightCm(v.units, v.ft, v.in, v.cm);
  const age = num(v.age);
  if (!(kg > 20 && kg < 500)) return 'Enter a valid weight.';
  if (!(cm > 90 && cm < 260)) return 'Enter a valid height.';
  if (!(age >= 15 && age <= 100)) return 'This calculator is for ages 15–100.';
  return { sex: v.sex === 'female' ? 'female' : 'male', age, kg, cm };
};

/** Mifflin-St Jeor resting metabolic rate, kcal/day. */
export const mifflin = ({ sex, age, kg, cm }: Body): number =>
  10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);

/** Revised Harris-Benedict (Roza & Shizgal, 1984), kcal/day. */
export const harrisBenedict = ({ sex, age, kg, cm }: Body): number =>
  sex === 'male'
    ? 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age
    : 447.593 + 9.247 * kg + 3.098 * cm - 4.33 * age;

export const bmiOf = (kg: number, cm: number): number => kg / (cm / 100) ** 2;

export const bmiCategory = (bmi: number): string =>
  bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy weight' : bmi < 30 ? 'Overweight' : 'Obesity';

/** Common minimum daily intake used in weight-loss guidance without medical supervision. */
export const calorieFloor = (sex: 'male' | 'female'): number => (sex === 'male' ? 1500 : 1200);
