/*
 * SPDX-FileCopyrightText: Copyright (c) 2026 Yegor Bugayenko
 * SPDX-License-Identifier: MIT
 */

'use strict';

const assert = require('assert');
const Markdown = require('../src/markdown');
const Unique = require('../src/rules/unique');

describe('Unique', () => {
  it('flags an instruction that repeats another', () => {
    const doc = new Markdown('x.md', '# Tests\nWrite tests first.\nWrite first tests.').document();
    assert.strictEqual(
      new Unique().violations(doc).length,
      1,
      'a repeated instruction must be flagged'
    );
  });
  it('accepts a file with distinct instructions', () => {
    const doc = new Markdown('x.md', '# Tests\nWrite tests first.\nShip clean code.').document();
    assert.strictEqual(
      new Unique().violations(doc).length,
      0,
      'distinct instructions must pass'
    );
  });
  it('accepts shell flags that differ only by case', () => {
    const doc = new Markdown('CLAUDE.md', '# Commands\nRun `ls -l`.\nRun `ls -L`.').document();
    assert.strictEqual(
      new Unique().violations(doc).length,
      0,
      'ls -l and ls -L must stay distinct instructions'
    );
  });
  it('accepts backtick paths that differ by a hyphen', () => {
    const doc = new Markdown('x.md', '# Paths\nRead `a-b`.\nRead `ab`.').document();
    assert.strictEqual(
      new Unique().violations(doc).length,
      0,
      'punctuation inside backticks must stay significant'
    );
  });
  it('flags a repeated lowercase shell flag', () => {
    const doc = new Markdown('CLAUDE.md', '# Commands\nRun `ls -l`.\nRun `ls -l`.').document();
    assert.strictEqual(
      new Unique().violations(doc).length,
      1,
      'an identical backtick command must be flagged once'
    );
  });
});
