const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const source = readFileSync(new URL('../script.js', `file://${__filename}`), 'utf8');
const engine = vm.runInNewContext(source + '\nEngine', { document: { addEventListener() {} } });

test('calculator supports precedence, factorial, powers, and implicit multiplication', () => {
  for (const [input, result] of [['2+3×4', 14], ['5!', 120], ['2(3+4)', 14], ['-2^2', -4], ['2^3^2', 512], ['2^-2', .25], ['50%', .5], ['sqrt(9', 3], ['1e-7*2', 2e-7]]) {
    assert.equal(engine.compute(input), result, input);
  }
});

test('calculator rejects missing operands and out-of-range results', () => {
  for (const input of ['(3))', '3+', '1/0', '171!', 'sqrt(-1)', '']) assert.equal(engine.compute(input), null, input);
});
