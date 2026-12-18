import { describe, expect, it } from 'vitest';
import { TOOLS, toolBySlug } from '../src/tools/catalog';
import { CATEGORIES } from '../src/tools/categories';

const calcs = import.meta.glob('../src/tools/calcs/*.ts');

describe('catalog', () => {
  it('has unique slugs and valid categories', () => {
    const slugs = TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const t of TOOLS) expect(CATEGORIES.map((c) => c.id)).toContain(t.category);
  });
  for (const t of TOOLS) {
    it(`${t.slug} is complete`, () => {
      expect(t.slug).toMatch(/^[a-z0-9-]+$/);
      expect(t.title.length).toBeLessThanOrEqual(70);
      expect(t.description.length).toBeGreaterThan(70);
      expect(t.description.length).toBeLessThanOrEqual(170);
      expect(t.howTo.length).toBeGreaterThan(0);
      expect(t.about.length).toBeGreaterThan(0);
      expect(t.faq.length).toBeGreaterThan(0);
      for (const r of t.related ?? []) expect(toolBySlug(r), `related "${r}"`).toBeTruthy();
      if (t.kind.type === 'calc') expect(calcs[`../src/tools/calcs/${t.kind.calc}.ts`], 'calc module').toBeTruthy();
    });
  }
});
