// 역할 드래프트 순수 로직 — DOM 없이 브라우저와 node 테스트에서 함께 쓴다.
const Draw = (() => {
  // seed가 같으면 같은 경주가 다시 재생되도록 결정적 난수(mulberry32)
  function rng(seed) {
    let a = seed >>> 0
    return () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  const level = (v) => (Number.isFinite(v) ? Math.min(3, Math.max(0, Math.round(v))) : 0)

  // 가중 비복원 추첨: 비밀 가산점 단계 0~3 → 가중치 1~4
  function drawOrder(ids, weights = {}, rand = Math.random) {
    const pool = ids.map((id) => ({ id, w: 1 + level(weights[id]) }))
    const out = []
    while (pool.length) {
      let r = rand() * pool.reduce((s, p) => s + p.w, 0), i = 0
      while (i < pool.length - 1 && (r -= pool[i].w) >= 0) i++
      out.push(pool.splice(i, 1)[0].id)
    }
    return out
  }

  // 경주 경로: 시안 race.html의 400×225 좌표, 아이 스프라이트 왼쪽 위 기준
  const ROUTE = [
    { name: '교실 탈출 중', from: [112, 28], to: [122, 54] },
    { name: '2층 복도', from: [122, 54], to: [172, 58] },
    { name: '걷기 구간', from: [172, 58], to: [224, 58] },
    { name: '2층 복도', from: [224, 58], to: [280, 60] },
    { name: '계단', from: [280, 60], to: [302, 122] },
    { name: '계단', from: [302, 122], to: [284, 186] },
    { name: '1층 복도', from: [270, 184], to: [186, 184] },
    { name: '손 씻는 중', from: [186, 184], to: [180, 174] },
    { name: '1층 복도', from: [180, 174], to: [104, 184] }]   // 손 씻고 급식실 문까지 마지막 질주
  ROUTE.forEach((r) => (r.len = Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1])))
  const TOTAL = ROUTE.reduce((s, r) => s + r.len, 0)
  let acc = 0
  for (const r of ROUTE) { r.p0 = acc / TOTAL; acc += r.len; r.p1 = acc / TOTAL }
  ROUTE[5].p1 = ROUTE[6].p0  // 계단 끝 → 1층 복도 시작은 같은 지점으로 본다(좌표만 살짝 다름)

  const segAt = (p) => ROUTE.find((r) => p <= r.p1) || ROUTE.at(-1)
  function pointAt(p) {
    p = Math.min(1, Math.max(0, p))
    const r = segAt(p), k = r.p1 > r.p0 ? (p - r.p0) / (r.p1 - r.p0) : 1
    return { x: r.from[0] + (r.to[0] - r.from[0]) * k, y: r.from[1] + (r.to[1] - r.from[1]) * k, name: r.name, dir: Math.sign(r.to[0] - r.from[0]) }
  }
  const SLIP_P = ROUTE[6].p0 + (ROUTE[6].p1 - ROUTE[6].p0) * 0.55   // 1층 젖은 바닥(x≈224)

  // 결과(order)는 이미 정해져 있다. 각자 들쭉날쭉한 가상 달리기를 만든 뒤
  // 시간축만 늘이고 줄여서 정해진 순서와 간격으로 도착하게 맞춘다.
  function buildRaceScript(order, rand = Math.random, duration = 40000) {
    const n = order.length, slipCount = n >= 6 ? Math.max(1, Math.round(n * 0.15)) : 0
    const slippers = new Set(order.slice().sort(() => rand() - 0.5).slice(0, slipCount))
    // 앞쪽은 촘촘히, 뒤로 갈수록 벌어지고, 꼴찌는 한 박자 늦게(0.94 → 1.0) 들어온다
    // 간격을 좁게 잡아야 시간축 보정보다 각자의 달리기 기복이 더 크게 보인다
    const finishTimes = order.map((_, k) => k === n - 1 ? duration : duration * (0.78 + 0.16 * Math.pow(k / Math.max(1, n - 2), 1.1)))
    const raw = order.map((id, k) => {
      // 앞 순서일수록 '뒷심형'(초반 느림, 후반 빠름), 뒤 순서일수록 '초반 질주형'(일찍 앞서다 지침)이
      // 많이 나오게 해서 중반 선두권이 자주 뒤집힌다
      const f = n > 1 ? k / (n - 1) : 0, roll = rand()
      const style = roll < 0.1 + 0.75 * f ? 'starter' : roll > 0.9 - 0.75 * (1 - f) ? 'closer' : 'steady'
      // 누구나 한 구간은 확 빨라지고 한 구간은 처진다 → 중하위권도 중간에 치고 올라온다
      const fast = Math.floor(rand() * ROUTE.length), slow = Math.floor(rand() * ROUTE.length)
      const pace = ROUTE.map((_, i) => {
        const along = i / (ROUTE.length - 1)
        const shape = style === 'starter' ? 1.9 - 1.3 * along : style === 'closer' ? 0.6 + 1.3 * along : 1
        return shape * (0.4 + rand() * 1.35) * (i === fast ? 2.3 : 1) * (i === slow && slow !== fast ? 0.45 : 1)
      })
      const keys = [{ u: 0, p: 0 }], events = []
      let u = 0, p = 0
      const dp = 0.004
      const slipped = slippers.has(id)
      while (p < 1) {
        const r = segAt(p), i = ROUTE.indexOf(r)
        let speed = pace[i] * (r.name === '걷기 구간' ? 0.35 : r.name === '계단' ? 0.75 : r.name === '손 씻는 중' ? 0.12 : 1)
        if (slipped && p < SLIP_P && p + dp >= SLIP_P) { events.push({ u, type: 'slip', du: 1.6 }); u += 1.6; keys.push({ u, p }) }
        if (r.name === '걷기 구간' && !events.some((e) => e.type === 'walk')) events.push({ u, type: 'walk' })
        if (r.name === '손 씻는 중' && !events.some((e) => e.type === 'wash')) events.push({ u, type: 'wash' })
        // 아이들이 왜 느려지고 빨라지는지 보이게: 후반 들어설 때 말풍선용 이벤트
        if (p >= 0.55 && style === 'starter' && !events.some((e) => e.type === 'tired')) events.push({ u, type: 'tired' })
        if (p >= 0.6 && style === 'closer' && !events.some((e) => e.type === 'surge')) events.push({ u, type: 'surge' })
        p = Math.min(1, p + dp); u += dp * 8 / speed
        keys.push({ u, p })
      }
      return { id, style, k, keys, events, U: u }
    })
    // 시간축 보정: 초반은 각자 실제 달리기 그대로 두고, 정해진 도착 시간에 맞추는 보정은
    // 후반으로 갈수록 세게 건다 → 초중반은 누구든 앞설 수 있고, 막판에 뒤집힌다
    const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1]
    const c = med(finishTimes) / med(raw.map((r) => r.U))
    return raw.map(({ id, style, k, keys, events, U }) => {
      const r = finishTimes[k] / (c * U)
      const e = r > 0.75 ? 2 : r > 0.5 ? 1 : 0   // 단조 증가가 깨지지 않는 범위에서 가장 늦게 보정
      const warp = (u) => c * u * (1 + (r - 1) * Math.pow(u / U, e))
      return {
        id, style, finishAt: finishTimes[k],
        keys: keys.map((x) => ({ t: x.u === U ? finishTimes[k] : warp(x.u), p: x.p })),
        events: events.map((ev) => ({ type: ev.type, t: warp(ev.u), dur: warp(ev.u + (ev.du || 0)) - warp(ev.u) }))
      }
    })
  }

  function progressAt(runner, t) {
    const ks = runner.keys
    if (t >= runner.finishAt) return 1
    if (t <= 0) return 0
    let lo = 0, hi = ks.length - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ks[m].t <= t) lo = m; else hi = m }
    const a = ks[lo], b = ks[hi]
    const p = b.t > a.t ? a.p + (b.p - a.p) * (t - a.t) / (b.t - a.t) : a.p
    return Math.min(p, 0.9999)
  }

  const slipping = (r, t) => r.events.some((e) => e.type === 'slip' && t >= e.t && t < e.t + e.dur)

  function rankAt(script, t) {
    const rows = script.map((r) => {
      const p = progressAt(r, t), done = t >= r.finishAt
      return { id: r.id, p, done, finishAt: r.finishAt, where: done ? '급식실 줄' : slipping(r, t) ? '미끄러짐' : segAt(p).name }
    })
    return rows.sort((a, b) => (a.done && b.done ? a.finishAt - b.finishAt : a.done ? -1 : b.done ? 1 : b.p - a.p))
  }

  // ─ 고르기: 상태는 바꾸지 않고 새 객체를 돌려준다(되돌리기·이어하기 저장이 쉽게) ─
  const newPick = (order, items) => ({ order: order.slice(), items: items.map((it) => ({ ...it })), picks: {}, cursor: 0 })
  const left = (st, i) => st.items[i].seats - Object.values(st.picks).filter((v) => v === i).length
  const seatsLeft = (st) => st.items.reduce((s, _, i) => s + left(st, i), 0)
  const current = (st) => (st.cursor < st.order.length && seatsLeft(st) > 0 ? st.order[st.cursor] : null)
  const skipped = (st) => (seatsLeft(st) > 0 ? [] : st.order.slice(st.cursor))   // 자리가 다 차서 못 고른 학생 = 자유 배정
  function choose(st, i) {
    const id = current(st)
    if (id == null || !st.items[i] || left(st, i) <= 0) return st
    return { ...st, picks: { ...st.picks, [id]: i }, cursor: st.cursor + 1 }
  }
  function undo(st) {
    if (st.cursor === 0) return st
    const id = st.order[st.cursor - 1], picks = { ...st.picks }
    delete picks[id]
    return { ...st, picks, cursor: st.cursor - 1 }
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

  return { rng, drawOrder, ROUTE, pointAt, buildRaceScript, progressAt, rankAt, slipping, newPick, choose, undo, left, current, skipped, esc }
})()
if (typeof module !== 'undefined') module.exports = Draw
