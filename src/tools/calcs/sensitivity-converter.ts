import type { CalcDef } from '../types';
import { cm360, gameOptions, yawOf } from '../../lib/games';
import { fmt, num } from '../../lib/format';

const def: CalcDef = {
  inputs: [
    { id: 'from', label: 'From game', type: 'select', default: 'cs2', options: gameOptions },
    { id: 'sens', label: 'Your sensitivity', type: 'number', default: 1.5, min: 0, step: 'any' },
    { id: 'to', label: 'To game', type: 'select', default: 'valorant', options: gameOptions },
    { id: 'dpi', label: 'Mouse DPI', type: 'number', default: 800, min: 50, max: 64000, step: 1, hint: 'Only needed for cm/360.' },
  ],
  compute: (v) => {
    const sens = num(v.sens);
    const fromYaw = yawOf(v.from);
    const toYaw = yawOf(v.to);
    if (!(sens > 0) || !fromYaw || !toYaw) return { ok: false, error: 'Enter your sensitivity.' };
    const out = (sens * fromYaw) / toYaw;
    const dpi = num(v.dpi);
    const rows = [
      { label: 'Converted sensitivity', value: fmt(out, out < 1 ? 4 : 3), main: true },
      { label: 'Ratio', value: `× ${fmt(fromYaw / toYaw, 4)}` },
    ];
    if (dpi > 0) {
      const cm = cm360(dpi, sens, fromYaw);
      rows.push({ label: 'cm/360 (both games)', value: `${fmt(cm, 1)} cm` });
      rows.push({ label: 'inches/360', value: `${fmt(cm / 2.54, 1)} in` });
      rows.push({ label: 'eDPI in target game', value: fmt(dpi * out, 1) });
    }
    return {
      ok: true,
      rows,
      notes: ['Converts hip-fire (360° distance). Scoped / ADS multipliers differ by game. Turn off mouse acceleration for this to match.'],
    };
  },
};
export default def;
