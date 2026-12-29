/*
 * SPDX-FileCopyrightText: Copyright (c) 2026 Yegor Bugayenko
 * SPDX-License-Identifier: MIT
 */

'use strict';

const assert = require('assert');
const Markdown = require('../src/markdown');
const DuplicateSection = require('../src/rules/duplicate-section');
const ShortSections = require('../src/rules/short-sections');
const Example = require('../src/rules/example');
const Format = require('../src/rules/format');
const Placement = require('../src/rules/placement');
const LineLength = require('../src/rules/line-length');
const Emoji = require('../src/rules/emoji');

const doc = (text, uri = 'x.md') => new Markdown(uri, text).document();
const headers = (document) => document.walk({
  header: (text, row, depth) => [{text, row, depth}],
  prose: () => [], snippet: () => [], bullets: () => [], frontmatter: () => []
});

describe('Indented headings', () => {
  it('recognizes zero through three spaces while preserving raw columns and depth', () => {
    const lines = ['# One', ' ## Two', '  ### Three', '   #### Four'];
    assert.deepStrictEqual(
      headers(doc(lines.join('\n'))),
      lines.map((text, index) => ({text, row: index + 1, depth: index + 1}))
    );
  });
  it('does not classify four spaces, a leading tab, or fenced examples as headings', () => {
    assert.deepStrictEqual(
      headers(doc('    ## Four\n\t## Tab\n```md\n ## Fenced\n```')), []
    );
  });
  it('finds a duplicate at the original source row', () => {
    assert.deepStrictEqual(
      new DuplicateSection().violations(doc('## Rules\nRun tests.\n\n ## Rules\nCheck logs.')).map((bad) => bad.text()),
      ['x.md:4:1 warning [duplicate-section]: duplicate section "Rules", give each section a distinct name']
    );
  });
  it('does not count indentation or the hash marker as a heading word', () => {
    assert.deepStrictEqual(new ShortSections().violations(doc('   ## One two three')), []);
  });
});

describe('Indented heading rules', () => {
  it('recognizes an indented example section', () => {
    assert.deepStrictEqual(new Example().violations(doc(' ## Example\nDo it.', 'SKILL.md')), []);
  });
  it('recognizes an indented output-format section', () => {
    assert.deepStrictEqual(
      new Format().violations(doc('Generate a report.\n  ## Output Format\nJSON.', 'SKILL.md')), []
    );
  });
  it('reports a buried indented critical section with the correct title', () => {
    const text = 'First.\nSecond.\n  ## Safety\nFourth.\nFifth.';
    assert.deepStrictEqual(
      new Placement().violations(doc(text)).map((bad) => bad.text()),
      ['x.md:3:1 warning [placement]: critical section "Safety" is buried, move it to the top or bottom']
    );
  });
  it('keeps indentation in the raw width and decorative glyph column', () => {
    const line = '  ## 🔧';
    const document = doc(line);
    assert.deepStrictEqual(
      new LineLength(5).violations(document).map((bad) => bad.spot.column()), [6]
    );
    assert.deepStrictEqual(
      new Emoji().violations(document).map((bad) => bad.spot.column()), [line.indexOf('🔧') + 1]
    );
  });
});
