import type { CalcDef } from '../types';
import { fmt, num } from '../../lib/format';

const DOOR_SQFT = 20;
const WINDOW_SQFT = 15;
/** USG's published coverage for all-purpose compound (submittal J1969): about 10 gal per 1,000 sq ft. */
const MUD_GAL_PER_1000 = 10;
/** Common planning rate for joint tape. */
const TAPE_FT_PER_1000 = 370;
const PAIL_GAL = 4.5;
const ROLL_FT = 500;
/**
 * Widest screw spacing along wood framing, in inches (Gypsum Association GA-216 §5.4):
 * ceilings 12; walls 16 with framing at 16 in, but 12 with framing at 24 in.
 */
const CEILING_SCREW_IN = 12;
const wallScrewIn = (framingIn: number) => (framingIn === 24 ? 12 : 16);

/** Sheet width and length in feet. */
const SHEETS: Record<string, [number, number]> = {
  '4x8': [4, 8],
  '4x9': [4, 9],
  '4x10': [4, 10],
  '4x12': [4, 12],
  '4.5x12': [4.5, 12],
};

// The tiny offset stops floating-point dust (e.g. 10.000000001) from adding a whole extra item.
const up = (n: number) => Math.ceil(n - 1e-9);
const pos = (v: unknown) => Math.max(0, num(v) || 0);
const plural = (n: number, one: string) => `${fmt(n)} ${one}${n === 1 ? '' : 's'}`;

/** Screws in one full sheet: framing members it crosses × screws along each one. */
export const screwsPerSheet = (width: number, length: number, framingIn: number, spacingIn: number): number =>
  (up((length * 12) / framingIn) + 1) * (up((width * 12) / spacingIn) + 1);

const def: CalcDef = {
  inputs: [
    {
      id: 'mode',
      label: 'Measure by',
      type: 'select',
      default: 'room',
      options: [
        { value: 'room', label: 'Room size' },
        { value: 'area', label: 'Square feet I already measured' },
      ],
    },
    { id: 'length', label: 'Room length', type: 'number', default: 12, min: 0, step: 'any', unit: 'ft', showWhen: { field: 'mode', in: ['room'] } },
    { id: 'width', label: 'Room width', type: 'number', default: 12, min: 0, step: 'any', unit: 'ft', showWhen: { field: 'mode', in: ['room'] } },
    { id: 'height', label: 'Wall height', type: 'number', default: 8, min: 0, step: 'any', unit: 'ft', showWhen: { field: 'mode', in: ['room'] } },
    { id: 'doors', label: 'Doors', type: 'number', default: 1, min: 0, step: 1, showWhen: { field: 'mode', in: ['room'] } },
    { id: 'windows', label: 'Windows', type: 'number', default: 1, min: 0, step: 1, showWhen: { field: 'mode', in: ['room'] } },
    {
      id: 'ceiling',
      label: 'Drywall the ceiling too?',
      type: 'select',
      default: 'yes',
      options: [
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No, walls only' },
      ],
      showWhen: { field: 'mode', in: ['room'] },
    },
    { id: 'wallArea', label: 'Wall area', type: 'number', default: 400, min: 0, step: 'any', unit: 'sq ft', showWhen: { field: 'mode', in: ['area'] } },
    { id: 'ceilingArea', label: 'Ceiling area', type: 'number', default: 0, min: 0, step: 'any', unit: 'sq ft', showWhen: { field: 'mode', in: ['area'] } },
    {
      id: 'sheet',
      label: 'Sheet size',
      type: 'select',
      default: '4x8',
      options: [
        { value: '4x8', label: '4 × 8 ft (32 sq ft)' },
        { value: '4x9', label: '4 × 9 ft (36 sq ft)' },
        { value: '4x10', label: '4 × 10 ft (40 sq ft)' },
        { value: '4x12', label: '4 × 12 ft (48 sq ft)' },
        { value: '4.5x12', label: '54 in × 12 ft (54 sq ft)' },
      ],
    },
    {
      id: 'framing',
      label: 'Stud / joist spacing',
      type: 'select',
      default: '16',
      options: [
        { value: '16', label: '16 in on center' },
        { value: '24', label: '24 in on center' },
      ],
    },
    { id: 'waste', label: 'Extra for cuts and mistakes', type: 'number', default: 10, min: 0, max: 50, step: 'any', unit: '%', hint: '10% suits most rooms. Use 15% for lots of corners, angles or a first project.' },
  ],
  compute: (v) => {
    let walls: number;
    let ceiling: number;
    if (v.mode === 'area') {
      walls = pos(v.wallArea);
      ceiling = pos(v.ceilingArea);
      if (!(walls + ceiling > 0)) return { ok: false, error: 'Enter the wall or ceiling area.' };
    } else {
      const L = num(v.length);
      const W = num(v.width);
      const H = num(v.height);
      if (!(L > 0 && W > 0 && H > 0)) return { ok: false, error: 'Enter the room size.' };
      walls = 2 * (L + W) * H - pos(v.doors) * DOOR_SQFT - pos(v.windows) * WINDOW_SQFT;
      if (walls <= 0) return { ok: false, error: 'The doors and windows take up more space than the walls — check your numbers.' };
      ceiling = v.ceiling === 'no' ? 0 : L * W;
    }

    const [sheetW, sheetL] = SHEETS[String(v.sheet)] ?? SHEETS['4x8'];
    const sheetArea = sheetW * sheetL;
    const framing = num(v.framing) === 24 ? 24 : 16;
    const area = walls + ceiling;
    const extra = 1 + Math.min(50, pos(v.waste)) / 100;

    const sheets = up((area * extra) / sheetArea);
    const mud = (area / 1000) * MUD_GAL_PER_1000;
    const tape = up((area / 1000) * TAPE_FT_PER_1000);
    const screws =
      ((walls * extra) / sheetArea) * screwsPerSheet(sheetW, sheetL, framing, wallScrewIn(framing)) +
      ((ceiling * extra) / sheetArea) * screwsPerSheet(sheetW, sheetL, framing, CEILING_SCREW_IN);

    return {
      ok: true,
      rows: [
        { label: 'Drywall to buy', value: plural(sheets, 'sheet'), main: true },
        { label: 'Joint compound (mud)', value: `${fmt(mud, 1)} gal`, note: `${plural(up(mud / PAIL_GAL), 'pail')} at ${PAIL_GAL} gallons each, ready-mixed.` },
        { label: 'Joint tape', value: `${fmt(tape)} ft`, note: `${plural(up(tape / ROLL_FT), 'roll')} at ${ROLL_FT} ft each.` },
        { label: 'Drywall screws', value: `about ${fmt(up(screws / 10) * 10)}` },
        { label: 'Wall area', value: `${fmt(walls)} sq ft` },
        ...(ceiling > 0 ? [{ label: 'Ceiling area', value: `${fmt(ceiling)} sq ft` }] : []),
      ],
      notes: [
        'For one layer of board with a standard smooth finish. A full skim coat or heavy texture needs more mud.',
        'Garages, shared walls and wet areas often need fire-rated or moisture-resistant board. Check your local building code before you buy.',
      ],
    };
  },
};
export default def;
