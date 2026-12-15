// 실행: node draw.test.js
const assert = require('assert')
const D = require('./draw.js')
let n = 0
const test = (name, fn) => { fn(); n++; console.log('ok', name) }

test('drawOrder: 같은 원소의 순열', () => {
  const ids = ['a', 'b', 'c', 'd', 'e']
  const o = D.drawOrder(ids, {})
  assert.deepStrictEqual([...o].sort(), [...ids].sort())
  assert.strictEqual(o.length, 5)
})
test('drawOrder: 가중치 없으면 1등 비율이 고르다', () => {
  const ids = ['a', 'b', 'c', 'd'], cnt = { a: 0, b: 0, c: 0, d: 0 }, N = 20000
  for (let i = 0; i < N; i++) cnt[D.drawOrder(ids, {})[0]]++
  for (const k of ids) assert.ok(Math.abs(cnt[k] / N - 0.25) < 0.02, k + ' ' + cnt[k] / N)
})
test('drawOrder: 3단계는 가중치 4', () => {
  const ids = ['a', 'b', 'c', 'd'], N = 20000; let first = 0
  for (let i = 0; i < N; i++) if (D.drawOrder(ids, { a: 3 })[0] === 'a') first++
  assert.ok(Math.abs(first / N - 4 / 7) < 0.03, first / N)
})
test('drawOrder: 범위 밖 값은 잘라낸다', () => {
  const ids = ['a', 'b'], N = 20000; let first = 0
  for (let i = 0; i < N; i++) if (D.drawOrder(ids, { a: 99, b: NaN })[0] === 'a') first++
  assert.ok(Math.abs(first / N - 0.8) < 0.03, first / N)
  let neg = 0
  for (let i = 0; i < N; i++) if (D.drawOrder(ids, { a: -5 })[0] === 'a') neg++
  assert.ok(Math.abs(neg / N - 0.5) < 0.03, neg / N)
})
test('rng: 같은 seed는 같은 수열', () => {
  const r1 = D.rng(42), r2 = D.rng(42)
  for (let i = 0; i < 5; i++) assert.strictEqual(r1(), r2())
  const v = D.rng(7)(); assert.ok(v >= 0 && v < 1)
})
console.log(n + ' passed')
