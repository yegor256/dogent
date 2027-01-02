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
  prose: () => [],
  snippet: () => [],
  bullets: () => [],
  frontmatter: () => []
});

describe('Indented headings', () => {
  it('recognizes zero through three spaces while preserving raw columns and depth', () => {
    const lines = ['# One', ' ## Two', '  ### Three', '   #### Four'];
    assert.deepStrictEqual(
      headers(doc(lines.join('\n'))),
      lines.map((text, index) => ({text, row: index + 1, depth: index + 1})),
      'an indented heading lost its text, row or depth'
    );
  });
  it('does not classify four spaces, a leading tab, or fenced examples as headings', () => {
    assert.deepStrictEqual(
      headers(doc('    ## Four\n\t## Tab\n```md\n ## Fenced\n```')),
      [],
      'an indented code line or fenced example was classified as a heading'
    );
  });
  it('finds a duplicate at the original source row', () => {
    assert.deepStrictEqual(
      new DuplicateSection().violations(doc('## Rules\nRun tests.\n\n ## Rules\nCheck logs.')).map((bad) => bad.text()),
      ['x.md:4:1 warning [duplicate-section]: duplicate section "Rules", give each section a distinct name'],
      'the duplicate section was missed or reported at the wrong row'
    );
  });
  it('does not count indentation or the hash marker as a heading word', () => {
    assert.deepStrictEqual(
      new ShortSections().violations(doc('   ## One two three')),
      [],
      'the indentation or heading marker counted as a word'
    );
  });
});

describe('ATX heading delimiters', () => {
  it('does not report a duplicate for a nonbreaking space after the hashes', () => {
    assert.deepStrictEqual(
      new DuplicateSection().violations(doc('## Rules\nRun tests.\n\n  ##\u00a0Rules\nCheck logs.')).map((bad) => bad.text()),
      [],
      'the nonbreaking space made a prose line look like a duplicate heading'
    );
  });
  it('recognizes an indented empty ATX heading at its original depth', () => {
    assert.deepStrictEqual(
      headers(doc('  ##')),
      [{text: '  ##', row: 1, depth: 2}],
      'an empty heading was missed or lost its source text'
    );
  });
  it('recognizes a tab after the hashes but not seven opening hashes', () => {
    assert.deepStrictEqual(
      headers(doc(' ##\tTabbed\n   ####### Invalid')),
      [{text: ' ##\tTabbed', row: 1, depth: 2}],
      'the ATX delimiter or depth was misclassified'
    );
  });
});

describe('Indented heading rules', () => {
  it('recognizes an indented example section', () => {
    assert.deepStrictEqual(
      new Example().violations(doc(' ## Example\nDo it.', 'SKILL.md')),
      [],
      'the indented example section was not recognized'
    );
  });
  it('recognizes an indented output-format section', () => {
    assert.deepStrictEqual(
      new Format().violations(doc('Generate a report.\n  ## Output Format\nJSON.', 'SKILL.md')),
      [],
      'the indented output-format section was not recognized'
    );
  });
  it('reports a buried indented critical section with the correct title', () => {
    const text = 'First.\nSecond.\n  ## Safety\nFourth.\nFifth.';
    assert.deepStrictEqual(
      new Placement().violations(doc(text)).map((bad) => bad.text()),
      ['x.md:3:1 warning [placement]: critical section "Safety" is buried, move it to the top or bottom'],
      'the buried Safety section was missed or described incorrectly'
    );
  });
  it('keeps indentation when computing the raw width', () => {
    assert.deepStrictEqual(
      new LineLength(5).violations(doc('  ## 🔧')).map((bad) => bad.spot.column()),
      [6],
      'the heading lost its indentation when computing line width'
    );
  });
  it('keeps indentation when locating a decorative glyph', () => {
    const line = '  ## 🔧';
    assert.deepStrictEqual(
      new Emoji().violations(doc(line)).map((bad) => bad.spot.column()),
      [line.indexOf('🔧') + 1],
      'the decorative glyph was reported at the wrong column'
    );
  });
});
