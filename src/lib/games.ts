/** Degrees of rotation per mouse count at sensitivity 1 ("yaw"). */
export const GAMES: { id: string; name: string; yaw: number }[] = [
  { id: 'cs2', name: 'Counter-Strike 2 / CS:GO', yaw: 0.022 },
  { id: 'valorant', name: 'Valorant', yaw: 0.07 },
  { id: 'apex', name: 'Apex Legends', yaw: 0.022 },
  { id: 'overwatch', name: 'Overwatch 2', yaw: 0.0066 },
  { id: 'cod', name: 'Call of Duty (MW/Warzone, legacy)', yaw: 0.0066 },
  { id: 'destiny2', name: 'Destiny 2', yaw: 0.0066 },
  { id: 'tf2', name: 'Team Fortress 2', yaw: 0.022 },
  { id: 'quake', name: 'Quake Champions', yaw: 0.022 },
];

export const gameOptions = GAMES.map((g) => ({ value: g.id, label: g.name }));
export const yawOf = (id: unknown): number => GAMES.find((g) => g.id === id)?.yaw ?? NaN;

/** Distance in cm to turn 360°. */
export const cm360 = (dpi: number, sens: number, yaw: number): number => (360 / (dpi * sens * yaw)) * 2.54;
