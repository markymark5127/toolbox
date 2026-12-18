import type { CalcDef } from '../types';
import { cm360, gameOptions, yawOf } from '../../lib/games';
import { fmt, num } from '../../lib/format';

const def: CalcDef = {
  inputs: [
    { id: 'dpi', label: 'Mouse DPI', type: 'number', default: 800, min: 50, max: 64000, step: 1 },
    { id: 'sens', label: 'In-game sensitivity', type: 'number', default: 0.4, min: 0, step: 'any' },
    { id: 'game', label: 'Game (for cm/360)', type: 'select', default: 'valorant', options: gameOptions },
  ],
  compute: (v) => {
    const dpi = num(v.dpi);
    const sens = num(v.sens);
    if (!(dpi > 0 && sens > 0)) return { ok: false, error: 'Enter your DPI and sensitivity.' };
    const edpi = dpi * sens;
    const yaw = yawOf(v.game);
    const cm = cm360(dpi, sens, yaw);
    const feel = cm > 50 ? 'Low (arm aiming)' : cm >= 25 ? 'Medium' : 'High (wrist aiming)';
    return {
      ok: true,
      rows: [
        { label: 'eDPI', value: fmt(edpi, edpi % 1 ? 1 : 0), main: true },
        { label: 'cm/360', value: `${fmt(cm, 1)} cm` },
        { label: 'inches/360', value: `${fmt(cm / 2.54, 1)} in` },
        { label: 'Sensitivity feel', value: feel },
      ],
      notes: ['eDPI only compares players within the same game. Use cm/360 to compare across games.'],
    };
  },
};
export default def;
