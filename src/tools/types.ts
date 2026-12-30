export type CategoryId = 'image' | 'pdf' | 'health' | 'diy' | 'money' | 'gaming' | 'dev' | 'video';

export interface Category {
  id: CategoryId;
  name: string;
  emoji: string;
  blurb: string;
}

export interface Faq {
  q: string;
  a: string;
}

/** Which UI renders the tool. "calc" uses the generic calculator engine. */
export type ToolKind =
  | { type: 'calc'; calc: string }
  | { type: 'image-convert'; from?: string; to?: string; mode?: 'convert' | 'compress' | 'resize' }
  | { type: 'epub-clean' }
  | { type: 'pdf-merge' }
  | { type: 'pdf-split' }
  | { type: 'json-format' }
  | { type: 'base64' }
  | { type: 'jwt-decode' }
  | { type: 'unix-timestamp' }
  | { type: 'discord-timestamp' }
  | { type: 'media'; mode: 'audio' | 'trim' | 'convert' };

export interface Tool {
  slug: string;
  category: CategoryId;
  /** Short name used in cards and nav, e.g. "BMR Calculator". */
  name: string;
  /** <title> — target search phrase first. Keep under ~60 chars. */
  title: string;
  /** Meta description, ~150 chars. */
  description: string;
  /** One-line summary shown under the H1. */
  lede: string;
  emoji: string;
  kind: ToolKind;
  /** Short "how to use" steps. */
  howTo: string[];
  /** Explanation paragraphs (formula, background). Plain text; may contain basic inline HTML. */
  about: string[];
  faq: Faq[];
  /** Extra search words for the on-site search box. */
  keywords?: string[];
  /** Slugs of hand-picked related tools (same category tools are added automatically). */
  related?: string[];
  /** Show the "estimate, not professional advice" note. */
  disclaimer?: 'health' | 'money';
}

// ---------- Calculator engine types ----------

export interface CalcOption {
  value: string;
  label: string;
}

export interface CalcInput {
  id: string;
  label: string;
  type: 'number' | 'select';
  default?: number | string;
  min?: number;
  max?: number;
  step?: number | 'any';
  unit?: string;
  options?: CalcOption[];
  hint?: string;
  /** Only show this input when another input has one of these values. */
  showWhen?: { field: string; in: string[] };
}

export type CalcValues = Record<string, number | string>;

export interface CalcResultRow {
  label: string;
  value: string;
  /** Highlight as the main answer. */
  main?: boolean;
  note?: string;
}

export type CalcOutput =
  | { ok: true; rows: CalcResultRow[]; notes?: string[] }
  | { ok: false; error: string };

export interface CalcDef {
  inputs: CalcInput[];
  compute: (v: CalcValues) => CalcOutput;
}
