/*
 * SPDX-FileCopyrightText: Copyright (c) 2026 Yegor Bugayenko
 * SPDX-License-Identifier: MIT
 */

'use strict';

const assert = require('assert');
const Yaml = require('../src/yaml');

describe('Yaml', () => {
  it('parses a flat key into one pair', () => {
    const pairs = new Yaml('name: shut-gate', 2).pairs();
    assert.strictEqual(pairs[0].key, 'name', 'a "key: value" line must yield that key');
  });
  it('reads the value of a key', () => {
    const pairs = new Yaml('description: Shut gate', 2).pairs();
    assert.strictEqual(pairs[0].value, 'Shut gate', 'the text after the colon must be the value');
  });
  it('tracks the absolute line of a key', () => {
    const pairs = new Yaml('name: shut-gate\ndescription: Shut gate', 2).pairs();
    assert.strictEqual(pairs[1].row, 3, 'the second key must report its absolute line');
  });
  it('holds no pair for a comment line', () => {
    const pairs = new Yaml('# just a note', 2).pairs();
    assert.strictEqual(pairs.length, 0, 'a comment line must yield no pair');
  });
  it('folds a literal block scalar into the value', () => {
    const pairs = new Yaml('description: |\n  Shut the gate\n  when it rains', 2).pairs();
    assert.strictEqual(pairs[0].value, 'Shut the gate when it rains', 'a "|" block must fold its lines into the value');
  });
  it('folds a folded block scalar into the value', () => {
    const pairs = new Yaml('description: >\n  Shut the gate', 2).pairs();
    assert.strictEqual(pairs[0].value, 'Shut the gate', 'a ">" block must fold its lines into the value');
  });
  it('keeps the key row of a block scalar', () => {
    const pairs = new Yaml('description: |\n  Shut the gate', 2).pairs();
    assert.strictEqual(pairs[0].row, 2, 'a block scalar must report the row of its key');
  });
  it('stops folding a block scalar at the next key', () => {
    const pairs = new Yaml('description: |\n  Shut the gate\nname: shut-gate', 2).pairs();
    assert.strictEqual(pairs[1].key, 'name', 'a top-level key must end the block scalar');
  });
});

describe('Yaml quoted values', () => {
  it('reads a double-quoted value without its quotes', () => {
    const pairs = new Yaml('name: "shut-gate"', 2).pairs();
    assert.deepStrictEqual(
      pairs[0],
      {key: 'name', value: 'shut-gate', row: 2},
      'a double-quoted scalar must yield its decoded value'
    );
  });
  it('reads a single-quoted value without its quotes', () => {
    const pairs = new Yaml("name: 'shut-gate'", 2).pairs();
    assert.deepStrictEqual(
      pairs[0],
      {key: 'name', value: 'shut-gate', row: 2},
      'a single-quoted scalar must yield its decoded value'
    );
  });
  it('unwinds doubled quotes inside a single-quoted value', () => {
    const pairs = new Yaml("title: 'it''s shut'", 2).pairs();
    assert.strictEqual(
      pairs[0].value, "it's shut", 'a doubled quote inside a single-quoted scalar must become one quote'
    );
  });
  it('decodes escapes inside a double-quoted value', () => {
    const pairs = new Yaml('title: "say \\"stop\\" a\\tb\\nnow"', 2).pairs();
    assert.strictEqual(
      pairs[0].value, 'say "stop" a\tb\nnow', 'a double-quoted scalar must decode its escapes'
    );
  });
  it('decodes a hex escape inside a double-quoted value', () => {
    const pairs = new Yaml('title: "shut-gate\\x21"', 2).pairs();
    assert.strictEqual(
      pairs[0].value, 'shut-gate!', 'a hex escape inside a double-quoted scalar must become its code point'
    );
  });
  it('keeps a quoted pipe a plain value', () => {
    const pairs = new Yaml('title: "|"', 2).pairs();
    assert.strictEqual(
      pairs[0].value, '|', 'a quoted pipe must stay a plain value, not fold a block'
    );
  });
});

describe('Yaml trailing comments', () => {
  it('strips a trailing comment from a plain value', () => {
    const pairs = new Yaml('name: shut-gate # invocation name', 2).pairs();
    assert.deepStrictEqual(
      pairs[0],
      {key: 'name', value: 'shut-gate', row: 2},
      'a comment after the value must not become part of it'
    );
  });
  it('strips a trailing comment after a quoted value', () => {
    const pairs = new Yaml('name: "shut-gate" # note', 2).pairs();
    assert.deepStrictEqual(
      pairs[0],
      {key: 'name', value: 'shut-gate', row: 2},
      'a comment after a quoted value must be stripped before decoding'
    );
  });
  it('unwinds a single-quoted value that carries doubled quotes and a comment', () => {
    const pairs = new Yaml("name: 'it''s here' # note", 2).pairs();
    assert.strictEqual(
      pairs[0].value, "it's here", 'a comment must be stripped after the closing quote'
    );
  });
  it('keeps a hash inside a quoted value', () => {
    const pairs = new Yaml('name: "shut-gate # cool"', 2).pairs();
    assert.strictEqual(
      pairs[0].value, 'shut-gate # cool', 'a hash inside quotes must stay part of the value'
    );
  });
  it('keeps an unseparated hash in a plain value', () => {
    const pairs = new Yaml('name: shut-gate#tag', 2).pairs();
    assert.strictEqual(
      pairs[0].value, 'shut-gate#tag', 'a hash without a space before it must stay in the value'
    );
  });
  it('keeps a hash that a plain URL carries', () => {
    const pairs = new Yaml('description: see https://ex.com/#anchor today', 2).pairs();
    assert.strictEqual(
      pairs[0].value, 'see https://ex.com/#anchor today', 'a URL hash must not be read as a comment'
    );
  });
  it('folds a block scalar whose indicator carries a comment', () => {
    const pairs = new Yaml('description: | # note\n  Shut the gate', 2).pairs();
    assert.strictEqual(
      pairs[0].value, 'Shut the gate', 'a comment after a block indicator must not hide the block'
    );
  });
});

describe('Yaml comment-only values', () => {
  it('yields no value when the value is only a comment', () => {
    const pairs = new Yaml('description: # note', 2).pairs();
    const bare = new Yaml('description:', 2).pairs()[0].value;
    assert.strictEqual(pairs[0].value, '', 'a comment-only value must not carry the comment text');
    assert.strictEqual(
      pairs[0].value, bare, 'a comment-only value must read like an empty value'
    );
  });
  it('keeps a hash that opens a quoted value', () => {
    const pairs = new Yaml('name: "# cool"', 2).pairs();
    assert.strictEqual(
      pairs[0].value, '# cool', 'a hash opening a quoted value must stay part of the value'
    );
  });
});
