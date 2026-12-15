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

const ids = (k) => Array.from({ length: k }, (_, i) => 's' + i)
for (const k of [1, 5, 24, 35]) test('buildRaceScript: ' + k + '명 기본 조건', () => {
  const order = ids(k), D_ = 40000, sc = D.buildRaceScript(order, D.rng(k), D_)
  const byId = Object.fromEntries(sc.map((r) => [r.id, r]))
  for (let i = 1; i < k; i++) assert.ok(byId[order[i]].finishAt > byId[order[i - 1]].finishAt, '도착 순서')
  const last = byId[order[k - 1]].finishAt
  assert.ok(last <= D_ && last >= D_ * 0.9, 'last ' + last)
  for (const r of sc) {
    let prev = 0
    for (let t = 0; t <= D_; t += 97) { const p = D.progressAt(r, t); assert.ok(p >= prev - 1e-9, '되돌아감'); prev = p }
    assert.strictEqual(D.progressAt(r, r.finishAt), 1)
    assert.ok(D.progressAt(r, r.finishAt - 50) < 1)
  }
  assert.deepStrictEqual(D.rankAt(sc, D_).map((x) => x.id), order)
})
test('buildRaceScript: 넘어지기가 있고 역전이 생긴다', () => {
  const order = ids(24), sc = D.buildRaceScript(order, D.rng(3), 40000)
  assert.ok(sc.some((r) => r.events.some((e) => e.type === 'slip')), 'slip 없음')
  let changes = 0, prev = null
  for (let t = 2000; t < 20000; t += 500) { const cur = D.rankAt(sc, t).map((x) => x.id).join(); if (prev && cur !== prev) changes++; prev = cur }
  assert.ok(changes > 0, '역전 없음')
})
test('rankAt: 위치 이름', () => {
  const sc = D.buildRaceScript(ids(6), D.rng(9), 40000)
  const names = new Set(D.ROUTE.map((r) => r.name).concat(['미끄러짐', '급식실 줄']))
  for (let t = 0; t <= 40000; t += 1000) for (const r of D.rankAt(sc, t)) assert.ok(names.has(r.where), r.where)
  assert.strictEqual(D.rankAt(sc, 40000)[0].where, '급식실 줄')
})
test('pointAt: 경로 양 끝', () => {
  const a = D.pointAt(0), b = D.pointAt(1)
  assert.deepStrictEqual([a.x, a.y], D.ROUTE[0].from); assert.deepStrictEqual([b.x, b.y], D.ROUTE.at(-1).to)
})
test('buildRaceScript: 선두가 여러 번 바뀐다 (엎치락뒤치락)', () => {
  let total = 0
  for (let seed = 1; seed <= 10; seed++) {
    const sc = D.buildRaceScript(ids(24), D.rng(seed), 40000), leaders = []
    for (let t = 1000; t < 40000; t += 250) { const top = D.rankAt(sc, t).find((r) => !r.done); if (top && top.id !== leaders.at(-1)) leaders.push(top.id) }
    total += new Set(leaders).size
  }
  assert.ok(total / 10 >= 6, '평균 선두 수 ' + total / 10)
})
test('buildRaceScript: 중반 선두권 3명 중 1명 이상은 결국 늦게 들어온다', () => {
  let hit = 0
  for (let seed = 1; seed <= 10; seed++) {
    const order = ids(24), sc = D.buildRaceScript(order, D.rng(seed), 40000)
    const mid = D.rankAt(sc, 14000).slice(0, 3).map((r) => order.indexOf(r.id))
    if (mid.some((k) => k >= 8)) hit++
  }
  assert.ok(hit >= 5, 'hit ' + hit)
})
test('buildRaceScript: 지치는 아이와 치고 오는 아이에게 말풍선 이벤트', () => {
  const sc = D.buildRaceScript(ids(24), D.rng(5), 40000)
  for (const r of sc) {
    assert.ok(['starter', 'closer', 'steady'].includes(r.style))
    if (r.style === 'starter') assert.ok(r.events.some((e) => e.type === 'tired' && e.t < r.finishAt), r.id + ' tired')
    if (r.style === 'closer') assert.ok(r.events.some((e) => e.type === 'surge' && e.t < r.finishAt), r.id + ' surge')
  }
  assert.ok(sc.some((r) => r.style === 'starter') && sc.some((r) => r.style === 'closer'))
})
test('buildRaceScript: 결국 하위권인 아이도 경주 중에 상위권에 올라 본다', () => {
  let topVisit = 0, swing = 0, cnt = 0
  for (let seed = 1; seed <= 8; seed++) {
    const order = ids(24), sc = D.buildRaceScript(order, D.rng(seed), 40000)
    const best = {}, worst = {}
    for (let t = 3000; t < 30000; t += 250) {   // 첫 도착(약 31초) 전까지
      const live = D.rankAt(sc, t).filter((r) => !r.done)
      live.forEach((r, k) => { best[r.id] = Math.min(best[r.id] ?? 99, k); worst[r.id] = Math.max(worst[r.id] ?? -1, k) })
    }
    for (const id of order.slice(12)) { cnt++; if (best[id] <= 5) topVisit++; swing += worst[id] - best[id] }
  }
  assert.ok(topVisit / cnt >= 0.4, '하위권의 상위 6위 방문 비율 ' + (topVisit / cnt).toFixed(2))
  assert.ok(swing / cnt >= 10, '하위권 평균 순위 폭 ' + (swing / cnt).toFixed(1))
})
const items3 = () => [{ name: '칠판', seats: 1 }, { name: '분리수거', seats: 2 }, { name: '창문', seats: 1 }]
test('pick: 고르면 다음 사람, 남은 자리 줄어듦', () => {
  let st = D.newPick(['a', 'b', 'c', 'd'], items3())
  assert.strictEqual(D.current(st), 'a')
  st = D.choose(st, 1)
  assert.strictEqual(st.picks.a, 1); assert.strictEqual(D.left(st, 1), 1); assert.strictEqual(D.current(st), 'b')
})
test('pick: 마감된 항목은 못 고른다', () => {
  let st = D.newPick(['a', 'b'], items3())
  st = D.choose(st, 0); const before = st
  st = D.choose(st, 0)
  assert.strictEqual(st, before); assert.strictEqual(D.current(st), 'b')
})
test('pick: 되돌리기', () => {
  let st = D.newPick(['a', 'b'], items3())
  st = D.undo(st); assert.strictEqual(D.current(st), 'a')
  st = D.choose(st, 2); st = D.undo(st)
  assert.strictEqual(st.picks.a, undefined); assert.strictEqual(D.current(st), 'a'); assert.strictEqual(D.left(st, 2), 1)
})
test('pick: 자리가 모자라면 남은 학생은 자유 배정', () => {
  let st = D.newPick(['a', 'b', 'c', 'd', 'e', 'f'], items3())   // 4자리, 6명
  for (const i of [0, 1, 1, 2]) st = D.choose(st, i)
  assert.strictEqual(D.current(st), null)
  assert.deepStrictEqual(D.skipped(st), ['e', 'f'])
  st = D.undo(st); assert.strictEqual(D.current(st), 'd'); assert.deepStrictEqual(D.skipped(st), [])
})
test('pick: 모두 고르면 끝', () => {
  let st = D.newPick(['a', 'b'], items3())
  st = D.choose(D.choose(st, 0), 2)
  assert.strictEqual(D.current(st), null); assert.deepStrictEqual(D.skipped(st), [])
})
test('esc: HTML 특수문자', () => { assert.strictEqual(D.esc('<b>&"\''), '&lt;b&gt;&amp;&quot;&#39;') })
test('loadAll: 깨진 값이면 기본 구조', () => {
  for (const raw of [null, 'garbage', '{"classes":5,"bundles":"x","secret":[],"absent":7}', '[]']) {
    const st = D.loadAll(raw, '2026-12-15')
    assert.ok(Array.isArray(st.classes) && st.classes.length >= 1, raw)
    assert.ok(st.classes.every((c) => c.id && typeof c.name === 'string' && Array.isArray(c.students)))
    assert.strictEqual(st.bundles[1].name, '1인 1역')
    assert.ok(st.bundles.every((b) => b.id && b.items.every((it) => typeof it.name === 'string' && it.seats >= 1 && typeof it.icon === 'string')))
    assert.deepStrictEqual(st.secret, {}); assert.deepStrictEqual(st.history, []); assert.strictEqual(st.progress, null)
    assert.strictEqual(st.current.cls, 'c2', '예시 명단이 있는 2반이 처음 선택')
    assert.ok(st.bundles.some((b) => b.id === st.current.bundle))
  }
})
test('loadAll: 저장한 것은 그대로, 이상한 항목만 버림', () => {
  const raw = JSON.stringify({ classes: [{ id: 'c1', name: '3반', students: ['가', 5, ' 나 ', ''] }], bundles: [{ id: 'b1', name: '청소', items: [{ name: '복도', seats: 2, icon: 'broom' }, { name: 7, seats: 1 }, { name: '창틀', seats: -3, icon: 'x' }] }],
    secret: { c1: { 가: 3, 나: 9 } }, current: { cls: 'c1', bundle: 'zz' } })
  const st = D.loadAll(raw, '2026-12-15')
  assert.deepStrictEqual(st.classes[0].students, ['가', '나'])
  assert.deepStrictEqual(st.bundles[1].items.map((i) => [i.name, i.seats, i.icon]), [['복도', 2, 'broom'], ['창틀', 1, 'star']])
  assert.deepStrictEqual(st.secret, { c1: { 가: 3, 나: 3 } })
  assert.strictEqual(st.current.bundle, 'b1')
})
test('loadAll: 결석은 그날만', () => {
  const mk = (date) => JSON.stringify({ classes: [{ id: 'c1', name: '1반', students: ['가'] }], absent: { date, byClass: { c1: ['가'] } } })
  assert.deepStrictEqual(D.loadAll(mk('2026-12-15'), '2026-12-15').absent.byClass, { c1: ['가'] })
  assert.deepStrictEqual(D.loadAll(mk('2026-12-14'), '2026-12-15').absent, { date: '2026-12-15', byClass: {} })
})
test('validate: 오류를 하나씩 잡는다', () => {
  const it = (name, seats) => ({ name, seats, icon: 'star' })
  assert.ok(D.validate(['가', '나'], [it('a', 2)]).ok)
  assert.strictEqual(D.validate(['가', '나'], [it('a', 1)]).seats, 1)
  const errs = (s, i) => D.validate(s, i).errors.join(' ')
  assert.match(errs([], [it('a', 1)]), /명단/)
  assert.match(errs(['가', '가'], [it('a', 2)]), /같은 이름.*가/)
  assert.match(errs(['가'], [it(' ', 1)]), /이름이 빈/)
  assert.match(errs(['가'], [it('a', 0)]), /자리/)
  assert.match(errs(['가'], []), /항목/)
})
test('같은 seed면 같은 경주', () => {
  const ids = Array.from({ length: 12 }, (_, i) => 's' + i)
  const a = D.buildRaceScript(D.drawOrder(ids, {}, D.rng(7)), D.rng(8)), b = D.buildRaceScript(D.drawOrder(ids, {}, D.rng(7)), D.rng(8))
  assert.deepStrictEqual(a, b)
})
test('progress: 저장했다 불러오면 같은 고르기 상태', () => {
  let pick = D.newPick(['s0', 's1', 's2'], [{ name: '칠판', seats: 2, icon: 'board' }, { name: '창문', seats: 1, icon: 'window' }])
  pick = D.choose(pick, 1)
  const st = D.loadAll(null, '2026-12-15')
  D.saveProgress(st, { phase: 'pick', cls: 'c2', bundle: 'b1', names: ['가', '나', '다'], absent: [], seed: 5, order: pick.order, pick })
  const back = D.loadAll(JSON.stringify(st), '2026-12-15')
  assert.deepStrictEqual(back.progress.pick, pick)
  assert.strictEqual(back.progress.phase, 'pick')
  assert.strictEqual(D.loadAll(JSON.stringify({ progress: { phase: 'pick', names: 'x' } }), '2026-12-15').progress, null)
  assert.strictEqual(D.loadAll(JSON.stringify({ progress: { phase: 'race', names: ['가'], order: ['s0', 's9'], seed: 1 } }), '2026-12-15').progress, null)
})
test('history: 반·묶음별 최근 10개만', () => {
  const st = D.loadAll(null, '2026-12-15')
  for (let i = 0; i < 13; i++) D.addHistory(st, { cls: 'c2', bundle: 'b1', date: 'd' + i })
  D.addHistory(st, { cls: 'c1', bundle: 'b1', date: 'x' })
  const mine = st.history.filter((h) => h.cls === 'c2' && h.bundle === 'b1')
  assert.strictEqual(mine.length, 10); assert.strictEqual(mine[0].date, 'd3'); assert.strictEqual(mine[9].date, 'd12')
  assert.strictEqual(st.history.length, 11)
})
test('assign: 마감된 항목에도 넣을 수 있다', () => {
  let p = D.newPick(['s0', 's1'], [{ name: 'a', seats: 1, icon: 'star' }])
  p = D.choose(p, 0)
  assert.deepStrictEqual(D.skipped(p), ['s1'])
  p = D.assign(p, 's1', 0)
  assert.strictEqual(p.picks.s1, 0); assert.strictEqual(D.left(p, 0), -1)
})
test('순서 정하기: 늘 맨 위에 있고 지워지지 않는다', () => {
  for (const raw of [null, JSON.stringify({ bundles: [{ id: 'b9', name: '청소', items: [{ name: '복도', seats: 2, icon: 'broom' }] }] })]) {
    const st = D.loadAll(raw, '2026-12-15')
    assert.strictEqual(st.bundles[0].id, 'order'); assert.strictEqual(st.bundles[0].orderOnly, true)
    assert.strictEqual(st.bundles.filter((b) => b.id === 'order').length, 1)
  }
  const again = D.loadAll(JSON.stringify(D.loadAll(null, '2026-12-15')), '2026-12-15')
  assert.strictEqual(again.bundles.filter((b) => b.id === 'order').length, 1)
})
test('순서 정하기: 항목 없이도 통과, 명단은 필요', () => {
  assert.ok(D.validate(['가', '나'], [], true).ok)
  assert.ok(!D.validate([], [], true).ok)
  assert.ok(!D.validate(['가', '가'], [], true).ok)
})
test('막판에 눈에 안 보일 만큼 빨라지지 않는다 (평균 속도의 2.6배 이하)', () => {
  const ids = Array.from({ length: 24 }, (_, i) => 's' + i)
  for (let seed = 1; seed <= 10; seed++) for (const r of D.buildRaceScript(ids, D.rng(seed), 40000)) {
    const avg = 1 / r.finishAt
    for (let i = 1; i < r.keys.length; i++) {
      const a = r.keys[i - 1], b = r.keys[i]
      if (b.t - a.t < 1 || a.t < r.finishAt * 0.6) continue
      assert.ok((b.p - a.p) / (b.t - a.t) / avg <= 2.6, 'seed ' + seed + ' ' + r.id + ' 속도 ' + ((b.p - a.p) / (b.t - a.t) / avg).toFixed(1) + '배')
    }
  }
})
test('예시 묶음 이름은 발표 주제 (이미 저장된 옛 이름도 바뀜)', () => {
  assert.ok(D.loadAll(null, '2026-12-15').bundles.some((b) => b.name === '발표 주제'))
  const old = JSON.stringify({ bundles: [{ id: 'b2', name: '사회 발표 주제', items: [{ name: '축제', seats: 1, icon: 'flag' }] }] })
  assert.strictEqual(D.loadAll(old, '2026-12-15').bundles[1].name, '발표 주제')
})
const items4 = () => [{ name: 'a', seats: 1, icon: 'star' }, { name: 'b', seats: 2, icon: 'star' }, { name: 'c', seats: 3, icon: 'star' }]
test('랜덤 한 명: 남은 자리 중에서 고르고 다음 차례로, 랜덤 표시', () => {
  for (let seed = 1; seed < 30; seed++) {
    let p = D.newPick(['s0', 's1', 's2'], items4())
    p = D.choose(p, 0)   // a 마감
    p = D.chooseRandom(p, D.rng(seed))
    assert.notStrictEqual(p.picks.s1, 0); assert.ok(p.picks.s1 === 1 || p.picks.s1 === 2)
    assert.strictEqual(D.current(p), 's2'); assert.deepStrictEqual(p.random, ['s1'])
  }
})
test('남은 아이 모두 랜덤: 자리 수를 넘지 않고, 자리가 모자라면 나머지는 자유 배정', () => {
  for (let seed = 1; seed < 30; seed++) {
    let p = D.newPick(['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], items4())   // 6자리, 8명
    p = D.choose(p, 2)
    p = D.randomRest(p, D.rng(seed))
    for (let i = 0; i < 3; i++) assert.ok(D.left(p, i) >= 0)
    assert.strictEqual(Object.keys(p.picks).length, 6); assert.deepStrictEqual(D.skipped(p), ['s6', 's7'])
    assert.strictEqual(p.random.length, 5); assert.ok(!p.random.includes('s0'))
  }
})
test('랜덤 뒤 되돌리기는 한 명씩, 랜덤 표시도 같이 빠짐', () => {
  let p = D.randomRest(D.newPick(['s0', 's1'], items4()), D.rng(3))
  p = D.undo(p)
  assert.strictEqual(D.current(p), 's1'); assert.deepStrictEqual(p.random, ['s0'])
})
test('지난 결과: 망가진 기록은 버리고, 이상한 아이콘은 별로', () => {
  const good = { id: 'h1', date: '2026-12-15', cls: 'c2', bundle: 'b1', title: '2반', bname: '1인 1역', names: ['가', '나'], absent: ['다'], order: ['s1', 's0'],
    items: [{ name: '칠판', seats: 1, icon: '"><img src=x onerror=alert(1)>' }], picks: { s1: 0, a0: 0, zz: 0, s0: 9 } }
  const raw = JSON.stringify({ history: [good, { ...good, id: 'h2', date: undefined }, { ...good, id: 'h3', order: ['s0', 's7'] }, { ...good, id: 'h4', names: 'x' }, 5, null] })
  const h = D.loadAll(raw, '2026-12-15').history
  assert.strictEqual(h.length, 1)
  assert.strictEqual(h[0].items[0].icon, 'star')
  assert.deepStrictEqual(h[0].picks, { s1: 0, a0: 0 })
})
test('명단은 38명까지 (경주 화면 자리 수)', () => {
  const many = Array.from({ length: 45 }, (_, i) => '학생' + i)
  const st = D.loadAll(JSON.stringify({ classes: [{ id: 'c1', name: '1반', students: many }] }), '2026-12-15')
  assert.strictEqual(st.classes[0].students.length, 38); assert.strictEqual(D.MAX_STUDENTS, 38)
})
test('출발 전 순위판이 결과 순서를 미리 보여 주지 않는다 (동점이면 명단 순서)', () => {
  const ids = Array.from({ length: 12 }, (_, i) => 's' + i)
  const order = D.drawOrder(ids, {}, D.rng(4)), sc = D.buildRaceScript(order, D.rng(5))
  assert.deepStrictEqual(D.rankAt(sc, 0).map((r) => r.id), ids)
})
test('시계 옆 문구는 시각에 맞춘 교시 (50분 수업 10분 쉬는 시간, 점심 12:50~13:50)', () => {
  const at = (h, m) => D.periodLabel(h, m)
  assert.strictEqual(at(8, 30), '아침 조회')
  assert.strictEqual(at(9, 0), '1교시')
  assert.strictEqual(at(9, 55), '1교시 끝')
  assert.strictEqual(at(11, 49), '3교시')
  assert.strictEqual(at(12, 50), '점심시간')
  assert.strictEqual(at(13, 49), '점심시간')
  assert.strictEqual(at(13, 50), '5교시')
  assert.strictEqual(at(14, 45), '5교시 끝')
  assert.strictEqual(at(16, 39), '7교시')
  assert.strictEqual(at(16, 40), '방과 후')
  assert.strictEqual(at(23, 0), '방과 후')
  assert.strictEqual(at(0, 2), '방과 후')
})
console.log(n + ' passed')
