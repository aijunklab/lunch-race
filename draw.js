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
  // 한 구간 속도가 자기 평균의 MAX_SPEED배를 넘으면 눈에 안 보이게 순간이동한다.
  // 넘는 구간은 시간을 늘리고, 그만큼 나머지 구간을 고르게 줄여 도착 시간 T는 지킨다
  const MAX_SPEED = 2.4
  function capSpeed(ks, T, cap) {
    const d = [], m = []
    for (let i = 1; i < ks.length; i++) { d.push(ks[i].t - ks[i - 1].t); m.push((ks[i].p - ks[i - 1].p) * T / cap) }
    const total = (l) => d.reduce((s, x, i) => s + Math.max(m[i], l * x), 0)
    let lo = 0, hi = 1
    if (total(1) > T + 1e-6) { for (let it = 0; it < 50; it++) { const mid = (lo + hi) / 2; if (total(mid) > T) hi = mid; else lo = mid } } else lo = 1
    const nt = [ks[0].t]
    d.forEach((x, i) => nt.push(nt[i] + Math.max(m[i], lo * x)))
    const scale = (T - ks[0].t) / (nt[nt.length - 1] - ks[0].t || 1)
    for (let i = 1; i < nt.length; i++) nt[i] = ks[0].t + (nt[i] - ks[0].t) * scale
    const old = ks.map((x) => x.t)
    return (t) => {   // 옛 시간 → 새 시간 (구간별 선형)
      if (t <= old[0]) return t
      for (let i = 1; i < old.length; i++) if (t <= old[i]) { const f = old[i] === old[i - 1] ? 1 : (t - old[i - 1]) / (old[i] - old[i - 1]); return nt[i - 1] + f * (nt[i] - nt[i - 1]) }
      return nt[nt.length - 1] + (t - old[old.length - 1])
    }
  }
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
      const T = finishTimes[k], ks = keys.map((x) => ({ t: x.u === U ? T : warp(x.u), p: x.p }))
      const remap = capSpeed(ks, T, MAX_SPEED)
      return {
        id, style, finishAt: T,
        keys: ks.map((x) => ({ t: remap(x.t), p: x.p })),
        events: events.map((ev) => { const t0 = remap(warp(ev.u)); return { type: ev.type, t: t0, dur: remap(warp(ev.u + (ev.du || 0))) - t0 } })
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
    // 동점(출발 전 등)은 명단 순서로: 대본 순서는 곧 결과 순서라 그대로 두면 미리 들킨다
    const idNum = (id) => +String(id).replace(/\D/g, '') || 0
    return rows.sort((a, b) => (a.done && b.done ? a.finishAt - b.finishAt : a.done ? -1 : b.done ? 1 : b.p - a.p || idNum(a.id) - idNum(b.id)))
  }

  // ─ 고르기: 상태는 바꾸지 않고 새 객체를 돌려준다(되돌리기·이어하기 저장이 쉽게) ─
  const newPick = (order, items) => ({ order: order.slice(), items: items.map((it) => ({ ...it })), picks: {}, cursor: 0, random: [] })
  const left = (st, i) => st.items[i].seats - Object.values(st.picks).filter((v) => v === i).length
  const seatsLeft = (st) => st.items.reduce((s, _, i) => s + left(st, i), 0)
  const current = (st) => (st.cursor < st.order.length && seatsLeft(st) > 0 ? st.order[st.cursor] : null)
  const skipped = (st) => (seatsLeft(st) > 0 ? [] : st.order.slice(st.cursor).filter((id) => st.picks[id] == null))   // 자리가 다 차서 못 고른 학생 = 자유 배정
  function choose(st, i) {
    const id = current(st)
    if (id == null || !st.items[i] || left(st, i) <= 0) return st
    return { ...st, picks: { ...st.picks, [id]: i }, cursor: st.cursor + 1 }
  }
  function undo(st) {
    if (st.cursor === 0) return st
    const id = st.order[st.cursor - 1], picks = { ...st.picks }
    delete picks[id]
    return { ...st, picks, cursor: st.cursor - 1, random: (st.random || []).filter((x) => x !== id) }
  }
  // 랜덤: 남은 자리 하나하나가 같은 확률(자리가 많이 남은 항목이 더 잘 나온다)
  function chooseRandom(st, rand = Math.random) {
    const id = current(st); if (id == null) return st
    let r = rand() * seatsLeft(st), i = 0
    for (; i < st.items.length; i++) { const l = Math.max(0, left(st, i)); if (r < l) break; r -= l }
    const next = choose(st, Math.min(i, st.items.length - 1))
    if (next === st) { const any = st.items.findIndex((_, k) => left(st, k) > 0); return any < 0 ? st : { ...choose(st, any), random: [...(st.random || []), id] } }
    return { ...next, random: [...(st.random || []), id] }
  }
  function randomRest(st, rand = Math.random) {
    while (current(st) != null) st = chooseRandom(st, rand)
    return st
  }
  // 선생님이 직접 넣기: 자리 수를 넘겨도 된다(마감된 항목 포함). i가 null이면 빼기
  function assign(st, id, i) {
    const picks = { ...st.picks }
    if (i == null) delete picks[id]; else if (st.items[i]) picks[id] = i; else return st
    return { ...st, picks }
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

  // ─ 저장: localStorage 키 하나(roleDraft.v1). 신뢰 경계라 하나하나 검사하고 깨진 것은 버린다 ─
  const ICONS = ['board', 'bin', 'milk', 'book', 'window', 'plant', 'broom', 'bulb', 'pc', 'mail', 'shoe', 'bell', 'star', 'mic', 'map', 'flag', 'ball', 'trophy', 'pen', 'note', 'heart', 'clock']
  const SAMPLE = '김하늘 박서준 이도윤 최유나 정민재 강서아 윤지호 장하린 임도현 한예린 오시우 서지안 신유찬 권나은 황준서 안채원 송하준 류소율 전우진 홍다인 고은호 문서윤 양태민 배수아'.split(' ')
  const it = (name, seats, icon) => ({ name, seats, icon })
  const defaults = () => ({
    classes: [{ id: 'c1', name: '1반', students: [] }, { id: 'c2', name: '2반', students: SAMPLE.slice() }, { id: 'c3', name: '3반', students: [] }],
    bundles: [
      { id: 'b1', name: '1인 1역', items: [it('칠판 지우기', 1, 'board'), it('분리수거', 2, 'bin'), it('우유 당번', 2, 'milk'), it('출석부 담당', 1, 'book'), it('창문 열기', 3, 'window'), it('화분 물 주기', 1, 'plant'), it('교실 쓸기', 6, 'broom'), it('전등 끄기', 1, 'bulb'), it('컴퓨터 켜기', 1, 'pc'), it('알림장 쓰기', 2, 'mail'), it('신발장 정리', 3, 'shoe'), it('종 치기', 1, 'bell')] },
      { id: 'b2', name: '발표 주제', items: [it('지역 축제', 3, 'flag'), it('전통 시장', 3, 'heart'), it('우리 동네 지도', 3, 'map'), it('옛날 놀이', 3, 'ball'), it('마을 지명 유래', 3, 'book'), it('문화재', 3, 'star'), it('특산물', 3, 'plant'), it('공공 기관', 3, 'mic')] },
      { id: 'b3', name: '청소 구역', items: [it('교실 앞', 6, 'board'), it('교실 뒤', 6, 'broom'), it('복도', 4, 'shoe'), it('계단', 4, 'clock'), it('창틀', 2, 'window'), it('신발장', 2, 'shoe')] },
      { id: 'b4', name: '체육대회 종목', items: [it('줄다리기', 6, 'flag'), it('계주', 4, 'trophy'), it('피구', 4, 'ball'), it('2인 3각', 2, 'heart'), it('공 굴리기', 2, 'ball'), it('응원', 2, 'mic')] }],
    secret: {}, absent: { date: '', byClass: {} }, current: { cls: 'c2', bundle: 'b1' }, history: [], progress: null })
  const str = (v) => (typeof v === 'string' ? v.trim() : '')
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
  const MAX_STUDENTS = 38   // 경주 화면 급식실 자리(줄 8 + 식탁 30)
  const names = (a) => (Array.isArray(a) ? a.map(str).filter(Boolean).slice(0, MAX_STUDENTS) : [])
  const cleanItems = (a) => (Array.isArray(a) ? a : []).filter((x) => isObj(x) && str(x.name)).slice(0, 24).map((x) => it(str(x.name).slice(0, 20), Math.min(60, Math.max(1, Math.round(+x.seats) || 1)), ICONS.includes(x.icon) ? x.icon : 'star'))
  // 지난 결과 하나: 모양이 어긋나면 버린다(화면에 그대로 그리는 값이라)
  function cleanHistory(e) {
    if (!isObj(e) || !str(e.id) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !Array.isArray(e.names) || !e.names.length || !e.names.every((x) => typeof x === 'string')) return null
    const n = e.names.length, ids = e.names.map((_, i) => 's' + i)
    if (!Array.isArray(e.order) || e.order.length !== n || [...e.order].sort().join() !== [...ids].sort().join()) return null
    const absent = Array.isArray(e.absent) ? e.absent.filter((x) => typeof x === 'string') : []
    const items = cleanItems(e.items), picks = {}
    if (isObj(e.picks)) for (const [id, v] of Object.entries(e.picks)) {
      const m = /^([sa])(\d+)$/.exec(id)
      if (m && +m[2] < (m[1] === 's' ? n : absent.length) && Number.isInteger(v) && v >= 0 && v < items.length) picks[id] = v
    }
    return { id: str(e.id), date: e.date, cls: str(e.cls), bundle: str(e.bundle), title: str(e.title), bname: str(e.bname), names: e.names.slice(), absent, order: e.order.slice(), items, picks }
  }
  function loadAll(raw, today) {
    const d = defaults()
    let o; try { o = JSON.parse(raw) } catch (e) { o = null }
    if (!isObj(o)) o = {}
    const classes = (Array.isArray(o.classes) ? o.classes : []).filter((c) => isObj(c) && str(c.id) && str(c.name)).map((c) => ({ id: str(c.id), name: str(c.name).slice(0, 20), students: names(c.students) }))
    const bundles = (Array.isArray(o.bundles) ? o.bundles : []).filter((b) => isObj(b) && str(b.id) && str(b.name) && Array.isArray(b.items)).map((b) => ({
      // 예전 예시 이름 '사회 발표 주제'는 '발표 주제'로 (선생님이 바꾼 이름은 그대로)
      id: str(b.id), name: str(b.id) === 'b2' && str(b.name) === '사회 발표 주제' ? '발표 주제' : str(b.name).slice(0, 30),
      items: b.items.filter((x) => isObj(x) && str(x.name)).slice(0, 24).map((x) => it(str(x.name).slice(0, 20), Math.min(60, Math.max(1, Math.round(+x.seats) || 1)), ICONS.includes(x.icon) ? x.icon : 'star'))
    })).filter((b) => b.items.length)
    // '순서 정하기'는 고를 항목 없이 경주 순서만 정하는 칸. 늘 맨 위에 하나
    const ORDER = { id: 'order', name: '순서 정하기', items: [], orderOnly: true }
    const st = { ...d, classes: classes.length ? classes : d.classes, bundles: [ORDER, ...(bundles.length ? bundles : d.bundles).filter((b) => b.id !== 'order')], secret: {}, history: Array.isArray(o.history) ? o.history.map(cleanHistory).filter(Boolean).slice(-200) : [] }
    if (isObj(o.secret)) for (const [cid, m] of Object.entries(o.secret)) if (isObj(m)) {
      const lv = {}; for (const [nm, v] of Object.entries(m)) { const n = level(v); if (n) lv[nm] = n }
      st.secret[cid] = lv
    }
    st.absent = { date: today, byClass: {} }
    if (isObj(o.absent) && o.absent.date === today && isObj(o.absent.byClass)) for (const [cid, a] of Object.entries(o.absent.byClass)) st.absent.byClass[cid] = names(a)
    const cur = isObj(o.current) ? o.current : {}
    const pickId = (list, ...ids) => ids.find((id) => list.some((x) => x.id === id)) || list[0].id
    st.current = { cls: pickId(st.classes, cur.cls, d.current.cls), bundle: pickId(st.bundles, cur.bundle, d.current.bundle) }
    st.progress = cleanProgress(o.progress)
    return st
  }
  // 이어하기용 진행 상태. 하나라도 어긋나면 통째로 버린다(처음부터 하면 그만이라)
  function cleanProgress(p) {
    if (!isObj(p) || !['race', 'pick', 'result'].includes(p.phase) || !Array.isArray(p.names) || !p.names.length || !p.names.every((x) => typeof x === 'string')) return null
    const n = p.names.length, ids = p.names.map((_, i) => 's' + i)
    if (!Array.isArray(p.order) || p.order.length !== n || [...p.order].sort().join() !== [...ids].sort().join()) return null
    if (!Number.isFinite(p.seed)) return null
    const out = { phase: p.phase, cls: str(p.cls), bundle: str(p.bundle), title: str(p.title), bname: str(p.bname), names: p.names.slice(), absent: names(p.absent), seed: p.seed, order: p.order.slice(), pick: null }
    if (p.phase !== 'race' || p.pick) {
      const k = p.pick
      if (!isObj(k) || !Array.isArray(k.items) || !k.items.length || !isObj(k.picks) || !Number.isInteger(k.cursor) || k.cursor < 0 || k.cursor > n) return null
      const items = k.items.filter((x) => isObj(x) && str(x.name)).map((x) => it(str(x.name), Math.max(1, Math.round(+x.seats) || 1), ICONS.includes(x.icon) ? x.icon : 'star'))
      if (items.length !== k.items.length) return null
      const picks = {}
      for (const [id, v] of Object.entries(k.picks)) if (Number.isInteger(v) && v >= 0 && v < items.length) picks[id] = v
      out.pick = { order: p.order.slice(), items, picks, cursor: k.cursor, random: (Array.isArray(k.random) ? k.random : []).filter((id) => picks[id] != null) }
    }
    return out
  }
  function saveProgress(st, p) { st.progress = p ? cleanProgress(p) : null }
  function addHistory(st, entry) {
    st.history.push(entry)
    const mine = st.history.filter((h) => h.cls === entry.cls && h.bundle === entry.bundle)
    if (mine.length > 10) { const drop = new Set(mine.slice(0, mine.length - 10)); st.history = st.history.filter((h) => !drop.has(h)) }
  }
  function validate(students, items, orderOnly = false) {
    const errors = [], seen = new Set(), dup = new Set()
    for (const n of students) (seen.has(n) ? dup : seen).add(n)
    if (!students.length) errors.push('명단에 이름을 한 명 이상 넣어 주세요')
    if (dup.size) errors.push('같은 이름이 있어요: ' + [...dup].join(', ') + ' (뒤에 A, B를 붙여 구분해 주세요)')
    if (!orderOnly && !items.length) errors.push('고를 항목을 하나 이상 넣어 주세요')
    if (items.some((x) => !str(x.name))) errors.push('이름이 빈 항목이 있어요')
    if (items.some((x) => !(x.seats >= 1))) errors.push('자리가 0인 항목이 있어요')
    return { ok: !errors.length, errors, seats: items.reduce((s, x) => s + (x.seats > 0 ? x.seats : 0), 0), count: students.length }
  }

  // 경주 시계 옆 문구. 흔한 시간표(9시 시작·50분 수업·10분 쉬는 시간·4교시 뒤 점심 1시간)로 어림한다
  // shortcut: 학교마다 시간표가 달라 맞지 않을 수 있다, 선생님 설정으로 시간표를 받을 일이 생기면 그때 바꾼다
  function periodLabel(h, m) {
    const t = h * 60 + m
    if (t < 420) return '방과 후'   // 새벽은 학교 밖 시간
    if (t < 540) return '아침 조회'
    const starts = [540, 600, 660, 720, 830, 890, 950]   // 1~7교시 시작 (분)
    for (let i = starts.length - 1; i >= 0; i--) {
      if (t < starts[i]) continue
      if (t < starts[i] + 50) return (i + 1) + '교시'
      if (i === 3 && t < 830) return '점심시간'
      if (i === 6) return '방과 후'
      return (i + 1) + '교시 끝'
    }
  }
  return { ICONS, MAX_STUDENTS, periodLabel, loadAll, validate, saveProgress, addHistory, assign, chooseRandom, randomRest, rng, drawOrder, ROUTE, pointAt, buildRaceScript, progressAt, rankAt, slipping, newPick, choose, undo, left, current, skipped, esc }
})()
if (typeof module !== 'undefined') module.exports = Draw
