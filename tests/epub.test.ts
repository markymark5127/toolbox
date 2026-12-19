import { expect, it } from 'vitest';
import { repairXml } from '../src/lib/epub';

it('repairs control codes and entities without double escaping', () => {
  const source = 'A\x01 & B&nbsp;&amp;&#123;&#xAB;<![CDATA[&]]><!-- & -->';
  const fixed = 'A &amp; B&#160;&amp;&#123;&#xAB;<![CDATA[&]]><!-- & -->';
  expect(repairXml(source)).toBe(fixed);
  expect(repairXml(fixed)).toBe(fixed);
});
