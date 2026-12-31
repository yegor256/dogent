/*
 * SPDX-FileCopyrightText: Copyright (c) 2026 Yegor Bugayenko
 * SPDX-License-Identifier: MIT
 */

'use strict';

const assert = require('assert');
const Markdown = require('../src/markdown');
const DescriptionLength = require('../src/rules/description-length');

describe('DescriptionLength', () => {
  it('flags an oversized description', () => {
    const doc = new Markdown('skills/g/SKILL.md', `---\nname: g\ndescription: ${'x'.repeat(1100)}\n---\n# H\nDo it.`).document();
    assert.strictEqual(
      new DescriptionLength().violations(doc).length,
      1,
      'a description beyond the ceiling must be flagged'
    );
  });
  it('flags an empty stub', () => {
    const doc = new Markdown('skills/g/SKILL.md', '---\nname: g\ndescription:\n---\n# H\nDo it.').document();
    assert.strictEqual(
      new DescriptionLength().violations(doc).length,
      1,
      'an empty description must be flagged'
    );
  });
  it('accepts a concise description', () => {
    const doc = new Markdown('skills/g/SKILL.md', '---\nname: g\ndescription: Extracts tables. Use when asked.\n---\n# H\nDo it.').document();
    assert.strictEqual(
      new DescriptionLength().violations(doc).length,
      0,
      'a concise description must pass'
    );
  });
  it('ignores a file that is not a skill', () => {
    const doc = new Markdown('x.md', `---\nname: g\ndescription: ${'x'.repeat(1100)}\n---\n# H\nDo it.`).document();
    assert.strictEqual(
      new DescriptionLength().violations(doc).length,
      0,
      'a non-skill file must escape the description size check'
    );
  });
});

describe('DescriptionLength Unicode boundary', () => {
  it('accepts exactly 1024 code points including a supplementary letter', () => {
    const doc = new Markdown('skills/g/SKILL.md', `---\nname: g\ndescription: ${'a'.repeat(1023)}𐐀\n---`).document();
    assert.deepStrictEqual(
      new DescriptionLength().violations(doc), [], 'exactly 1024 code points must pass'
    );
  });
  it('reports the code-point count beyond the limit', () => {
    const doc = new Markdown('skills/g/SKILL.md', `---\nname: g\ndescription: ${'a'.repeat(1024)}𐐀\n---`).document();
    assert.deepStrictEqual(
      new DescriptionLength().violations(doc).map((bad) => bad.text()),
      ['skills/g/SKILL.md:3:1 warning [description-length]: description is 1025 chars, keep it under 1024'],
      'the warning must count the supplementary letter once'
    );
  });
  it('accepts the exact ASCII boundary', () => {
    const doc = new Markdown('skills/g/SKILL.md', `---\nname: g\ndescription: ${'a'.repeat(1024)}\n---`).document();
    assert.deepStrictEqual(
      new DescriptionLength().violations(doc), [], 'the exact ASCII boundary must still pass'
    );
  });
});
