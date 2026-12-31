/*
 * SPDX-FileCopyrightText: Copyright (c) 2026 Yegor Bugayenko
 * SPDX-License-Identifier: MIT
 */

'use strict';

const assert = require('assert');
const Markdown = require('../src/markdown');

describe('Markdown', () => {
  it('parses a lone header into one header piece', () => {
    const pieces = new Markdown('x.md', '# Tools').document().walk({
      header: () => ['header'],
      prose: () => ['prose'],
      snippet: () => ['snippet'],
      bullets: () => []
    });
    assert.deepStrictEqual(
      pieces, ['header'], 'a single header line must produce one header piece'
    );
  });
  it('parses a fenced block into one snippet piece', () => {
    const pieces = new Markdown('x.md', '```bash\nls -la\npwd\n```').document().walk({
      header: () => ['header'],
      prose: () => ['prose'],
      snippet: () => ['snippet'],
      bullets: () => []
    });
    assert.deepStrictEqual(
      pieces, ['snippet'], 'a fenced block must collapse into one snippet piece'
    );
  });
  it('collapses consecutive bullets into one bullets piece', () => {
    const pieces = new Markdown('x.md', '- alpha\n- beta\n- gamma').document().walk({
      header: () => [], prose: () => [], snippet: () => [], bullets: () => ['bullets']
    });
    assert.deepStrictEqual(
      pieces, ['bullets'], 'three dashes in a row must produce one bullets piece'
    );
  });
  it('keeps each bullet as its own inner prose piece', () => {
    const items = new Markdown('x.md', '- alpha\n- beta\n- gamma').document().walk({
      header: () => [], prose: () => ['item'], snippet: () => [], bullets: () => []
    });
    assert.strictEqual(items.length, 3, 'each bullet line must become its own inner prose piece');
  });
  it('keeps two prose lines as two pieces', () => {
    const pieces = new Markdown('x.md', 'Close door\nLock gate').document().walk({
      header: () => [], prose: () => ['prose'], snippet: () => [], bullets: () => []
    });
    assert.strictEqual(pieces.length, 2, 'two prose lines must produce two prose pieces');
  });
  it('tracks the line number of a header', () => {
    const rows = new Markdown('x.md', '\n\n# Late').document().walk({
      header: (text, line) => [line], prose: () => [], snippet: () => [], bullets: () => []
    });
    assert.deepStrictEqual(rows, [3], 'a header on the third line must report line three');
  });
});

describe('Markdown long fences', () => {
  it('keeps one snippet open across shorter inner fences', () => {
    const pieces = new Markdown(
      'x.md', '````markdown\n```\nPlease save result.\n```\n````'
    ).document().walk({
      header: () => [], prose: () => ['prose'], snippet: () => ['snippet'], bullets: () => []
    });
    assert.deepStrictEqual(
      pieces, ['snippet'], 'a shorter inner fence must not close a longer opening fence'
    );
  });
});

describe('Markdown inline code spans', () => {
  it('does not open a fence when backticks follow the opener', () => {
    const pieces = new Markdown(
      'x.md', '```mode`fast```\n\nPlease record the result.'
    ).document().walk({
      header: () => [], prose: () => ['prose'], snippet: () => ['snippet'], bullets: () => []
    });
    assert.deepStrictEqual(
      pieces, ['prose', 'prose'], 'a backtick opener with backticks after it must not open a fence'
    );
  });
  it('keeps prose after an inline code span lintable', () => {
    const texts = new Markdown(
      'x.md', '```mode`fast```\n\nPlease record the result.'
    ).document().walk({
      header: () => [], prose: (text) => [text], snippet: () => [], bullets: () => []
    });
    assert.ok(
      texts.includes('Please record the result.'), 'prose after an inline code span must not hide inside a snippet'
    );
  });
  it('still opens a fence that carries no backticks after the opener', () => {
    const pieces = new Markdown(
      'x.md', '```bash\nls -la\n```'
    ).document().walk({
      header: () => [], prose: () => [], snippet: () => ['snippet'], bullets: () => []
    });
    assert.deepStrictEqual(
      pieces, ['snippet'], 'a plain fence opener must still open a snippet'
    );
  });
});

describe('Markdown bullet continuations', () => {
  it('keeps the list open across a wrapped continuation line', () => {
    const pieces = new Markdown(
      'x.md', '- alpha that wraps\n  onto a second line\n- beta'
    ).document().walk({
      header: () => [], prose: () => [], snippet: () => [], bullets: () => ['bullets']
    });
    assert.deepStrictEqual(
      pieces, ['bullets'], 'a wrapped continuation must not break the bullet list'
    );
  });
  it('folds a continuation into the bullet it belongs to', () => {
    const items = new Markdown(
      'x.md', '- alpha that wraps\n  onto a second line\n- beta'
    ).document().walk({
      header: () => [], prose: (text) => [text], snippet: () => [], bullets: () => []
    });
    assert.strictEqual(
      items.length, 2, 'a continuation must fold into its bullet, not add a piece'
    );
  });
  it('joins the continuation text to its bullet', () => {
    const texts = new Markdown(
      'x.md', '- alpha that wraps\n  onto a second line\n- beta'
    ).document().walk({
      header: () => [], prose: (text) => [text], snippet: () => [], bullets: () => []
    });
    assert.ok(
      texts[0].includes('onto a second line'),
      'the wrapped line must attach to the bullet it belongs to'
    );
  });
});

describe('Markdown line endings', () => {
  it('strips trailing carriage returns from CRLF prose', () => {
    const texts = new Markdown('x.md', 'Close door\r\nLock gate\r\n').document().walk({
      header: () => [], prose: (text) => [text], snippet: () => [], bullets: () => []
    });
    assert.ok(texts.every((text) => !text.includes('\r')), 'CRLF must not leave a carriage return');
  });
});
