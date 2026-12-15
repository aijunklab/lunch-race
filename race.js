// 급식실 달리기 경주 화면 — 그림은 docs/mockups/race.html 시안 코드를 그대로 옮겼다.
// 좌표계 400×225, 아이 스프라이트는 왼쪽 위 기준.
const Race = (() => {
  let g
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  const sprite = (x, y, rows, pal) => rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = pal[ch]; if (c) rect(x + i, y + j, 1, 1, c) }))
  function tiles(x, y, w, h, a, b) { for (let i = 0; i < w; i += 6) for (let j = 0; j < h; j += 6) rect(x + i, y + j, Math.min(6, w - i), Math.min(6, h - j), ((i + j) / 6) % 2 ? a : b) }
  const WALL = '#5d6272', WALL_HI = '#7d8294'

  function drawMap() {
    
    // ─ 바탕 ─
    rect(0, 0, 400, 225, '#262833')
    for (let x = 0; x < 400; x += 8) for (let y = 86; y < 166; y += 8) if ((x * 7 + y * 3) % 5 === 0) rect(x + 3, y + 2, 1, 1, '#33364a') // 중정 잔디 대신 어두운 바닥 점
    
    // ─ 2층 교실 3칸 (위에서 본 책상) ─
    function classroom(x, w, open) {
      rect(x, 18, w, 26, '#c79a63'); for (let i = 0; i < w; i += 5) rect(x + i, 18, 1, 26, '#b88a55')
      for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const dx = x + 6 + c * 10, dy = 22 + r * 10; rect(dx, dy, 7, 4, '#e9e2d0'); rect(dx, dy + 4, 7, 1, '#9b8f75'); rect(dx + 2, dy + 6, 3, 2, '#5a6a8a') }
      rect(x, 18, 1, 26, WALL); rect(x + w - 1, 18, 1, 26, WALL)
      if (open) { rect(x + 34, 42, 18, 4, '#ffcf3f'); rect(x + 34, 41, 18, 1, '#ffe48a') }
    }
    classroom(8, 70, 0); classroom(80, 70, 1); classroom(152, 70, 0)
    rect(8, 17, 262, 1, WALL)
    
    // ─ 2층 복도 ─
    tiles(8, 46, 262, 34, '#dcd6c4', '#d2cbb7')
    rect(8, 42, 262, 4, WALL); rect(8, 80, 262, 4, WALL); rect(8, 84, 262, 1, '#1d1f27')
    for (let x = 20; x < 262; x += 30) { rect(x, 81, 16, 2, '#9fd4ff'); rect(x + 7, 81, 1, 2, '#fff') }  // 바깥 창
    for (let x = 228; x < 266; x += 6) { rect(x, 46, 5, 6, '#7f9bb8'); rect(x + 2, 48, 1, 2, '#cfd9e6') }   // 사물함
    // 걷기 구간 (선생님 앞): 바닥에 노란 사선
    for (let x = 176; x < 224; x += 6) { rect(x, 47, 3, 1, '#ffcf3f'); rect(x, 78, 3, 1, '#ffcf3f') }
    rect(176, 47, 1, 32, '#ffcf3f88'); rect(223, 47, 1, 32, '#ffcf3f88')
    
    // ─ 계단 ─
    rect(270, 42, 50, 170, WALL)
    for (let y = 46; y < 118; y += 5) { rect(273, y, 44, 4, '#ebe5d6'); rect(273, y + 4, 44, 1, '#aaa494'); rect(276, y + 1, 1, 2, '#ffcf3f55') }
    rect(273, 118, 44, 18, '#d9d3c1'); rect(273, 118, 44, 1, '#aaa494')  // 층계참
    for (let y = 136; y < 208; y += 5) { rect(273, y, 44, 4, '#ebe5d6'); rect(273, y + 4, 44, 1, '#aaa494') }
    rect(294, 46, 2, 162, '#8a6a3c'); rect(294, 46, 2, 1, '#c49a5e')   // 난간
    const arrow = (x, y) => { rect(x + 2, y, 2, 5, '#ffffff66'); rect(x, y + 4, 6, 1, '#ffffff66'); rect(x + 1, y + 5, 4, 1, '#ffffff66'); rect(x + 2, y + 6, 2, 1, '#ffffff66') }
    arrow(306, 92); arrow(281, 170)
    
    // ─ 1층 복도 ─
    tiles(104, 172, 170, 34, '#dcd6c4', '#d2cbb7')
    rect(104, 168, 170, 4, WALL); rect(104, 206, 170, 4, WALL)
    for (let x = 120; x < 262; x += 30) { rect(x, 207, 16, 2, '#9fd4ff'); rect(x + 7, 207, 1, 2, '#fff') }
    // 세면대 (1층 복도 가운데 벽, 개수대 + 수도꼭지 3개) — 씻고 나서 급식실 문까지 한 번 더 달린다
    rect(166, 172, 30, 6, '#e3e8ee'); rect(167, 173, 28, 3, '#9fd3ff'); rect(166, 178, 30, 1, '#8f99a5')
    for (const x of [171, 180, 189]) { rect(x, 170, 2, 4, '#b7c0ca'); rect(x, 173, 1, 1, '#d8f0ff') }
    // 젖은 바닥 + 표지판
    rect(208, 191, 32, 4, '#7cc4ff'); rect(212, 190, 20, 1, '#b9e1ff'); rect(236, 195, 6, 1, '#7cc4ff')
    sprite(244, 180, ['..Y..', '.YKY.', '.YKY.', 'YYYYY', 'Y...Y'], { Y: '#ffcf3f', K: '#121318' })
    
    // ─ 급식실 ─
    rect(4, 98, 104, 122, WALL)
    tiles(8, 102, 96, 114, '#f4f0e6', '#ebe5d6')
    rect(104, 176, 4, 28, '#ffcf3f'); rect(103, 176, 1, 28, '#ffe48a')                // 문
    // 메뉴 칠판
    rect(44, 102, 56, 15, '#2f5a45'); rect(43, 101, 58, 1, '#9a6a3c'); rect(43, 117, 58, 2, '#9a6a3c')
    // 배식대: 유리 칸막이 + 반찬통
    rect(10, 104, 24, 104, '#aeb9c4'); rect(10, 104, 24, 1, '#dfe6ec')
    const dishes = ['#f7f7f2', '#e8873a', '#d6452f', '#7fb24a', '#f4d35e', '#c98a3a']
    dishes.forEach((c, i) => { const y = 120 + i * 14; rect(13, y, 18, 10, '#7f8a96'); rect(14, y + 1, 16, 8, c); rect(14, y + 1, 16, 1, '#ffffff66') })
    rect(33, 112, 1, 96, '#d8f0ffaa')                                               // 칸막이 유리
    rect(14, 106, 12, 10, '#8a8f9e'); rect(13, 105, 14, 2, '#6b6f7e'); rect(15, 107, 10, 3, '#f1e3c0')  // 국솥
    for (const [x, y] of [[16, 100], [20, 97], [23, 101], [18, 94]]) rect(x, y, 2, 3, '#ffffffbb')
    // 조리사님 (배식대 뒤)
    sprite(36, 104, ['.WWWW.', 'WWWWWW', '.SSSS.', '.KSSK.', '.SSSS.', 'WWWWWW', 'WWWWWW', 'WWWWWW'], { W: '#fff', S: '#f3cfaa', K: '#1b1b20' })
    rect(30, 110, 6, 1, '#8a8f9e'); rect(29, 109, 2, 3, '#8a8f9e')                   // 국자
    // 식탁 + 의자
    for (const y of [128, 154, 180]) { rect(58, y, 40, 10, '#c99a5e'); rect(58, y + 10, 40, 2, '#8a6638'); for (let x = 60; x < 96; x += 8) { rect(x, y - 4, 5, 3, '#7f9bb8'); rect(x, y + 13, 5, 3, '#7f9bb8') } }
    // 식판 더미·수저통
    for (let i = 0; i < 7; i++) rect(86, 208 - i * 2, 14, 1, i % 2 ? '#aeb6bf' : '#d0d7de')
    rect(76, 202, 6, 7, '#8a8f9e'); for (const x of [77, 79, 80]) rect(x, 199, 1, 3, '#e6e6e6')
    
  }

  const HAIR = ['#2b1d16', '#3a2a20', '#1d1d24', '#5a3a26', '#6b4a32']
  const shadow = (x, y) => { rect(x + 1, y + 11, 7, 2, '#00000030') }
  function kid(x, y, i, frame = 0, tray = 0) {       // x,y = 왼쪽 위
    const long = i % 3 === 1, gym = i % 4 === 2
    const H = HAIR[i % 5], T = gym ? '#2c3a6b' : '#fff', R = gym ? '#fff' : '#d63b3b', A = gym ? '#2c3a6b' : '#2c3550'
    shadow(x, y)
    const legs = tray ? ['..A..A..', '..A..A..', '.BB..BB.'] : frame ? ['.AA..A..', '.A...AA.', 'BB....B.'] : ['..A..AA.', '.AA...A.', '.B....BB']
    const rows = ['..HHHH..', '.HHHHHH.', long ? 'HHSSSSHH' : '.HSSSSH.', long ? 'HSKSSKSH' : '.SKSSKS.', long ? 'H.SSSS.H' : '..SSSS..',
      '.TTRRTT.', tray ? '.TTTTTT.' : 'STTTTTTS', '.TTTTTT.', ...legs]
    sprite(x, y, rows, { H, S: '#f3cfaa', K: '#1b1b20', T, R, A, B: '#1b1b20' })
    if (tray) { rect(x - 2, y + 6, 12, 3, '#c9d0d8'); rect(x - 2, y + 9, 12, 1, '#8f99a5'); rect(x - 1, y + 7, 3, 1, '#fff'); rect(x + 3, y + 7, 3, 1, '#e8873a'); rect(x + 7, y + 7, 2, 1, '#d6452f'); rect(x - 3, y + 7, 1, 2, '#f3cfaa'); rect(x + 10, y + 7, 1, 2, '#f3cfaa') }
  }
  const speed = (x, y, dir) => { for (const [dy, len] of [[3, 5], [6, 7], [9, 4]]) rect(dir > 0 ? x - len - 1 : x + 9, y + dy, len, 1, '#ffffff88') }
  function fallen(x, y, i) {
    rect(x + 1, y + 9, 18, 2, '#00000030')
    rect(x + 4, y + 4, 10, 5, '#fff'); rect(x + 6, y + 6, 2, 1, '#d63b3b'); rect(x + 14, y + 4, 5, 5, HAIR[i % 5]); rect(x, y + 4, 4, 2, '#2c3550'); rect(x, y + 7, 4, 2, '#2c3550'); rect(x - 2, y + 4, 2, 2, '#1b1b20'); rect(x - 2, y + 7, 2, 2, '#1b1b20')
    for (const [a, b] of [[6, -1], [11, -3], [16, 0], [9, 1]]) rect(x + a, y + b, 1, 1, '#ffcf3f')
  }
  function teacher(x, y) {
    shadow(x, y)
    sprite(x, y, ['..KKKK..', '.KKKKKK.', '.KSSSSK.', '.SGSSGS.', '..SMMS..', '.CCCCCC.', 'SCCCCCCS', '.CCCCCC.', '.PP..PP.', '.PP..PP.', '.BB..BB.'],
      { K: '#2b2b2b', S: '#f3cfaa', G: '#1b1b20', M: '#b5523b', C: '#3f7d5a', P: '#3b3b46', B: '#1b1b20' })
    rect(x + 8, y + 5, 2, 1, '#f3cfaa'); rect(x + 10, y + 3, 1, 3, '#ffcf3f')     // 들어 올린 손 + 호루라기 줄
  }
  

  // ─ 급식실 자리: 줄 8칸(배식대 앞), 넘치면 앞사람부터 식탁에 앉는다 ─
  const LINE = Array.from({ length: 8 }, (_, i) => [40, 116 + i * 12])
  const SEATS = []
  for (const y of [128, 154, 180]) for (const side of [-4, 13]) for (let x = 60; x < 96; x += 8) SEATS.push([x - 1, y + side - 6])
  function seated(x, y, i) {   // 의자에 앉은 아이: 머리와 어깨만
    const H = HAIR[i % 5]
    rect(x + 1, y, 5, 2, H); rect(x, y + 2, 7, 3, H); rect(x + 1, y + 3, 5, 2, '#f3cfaa'); rect(x, y + 5, 7, 3, i % 4 === 2 ? '#2c3a6b' : '#fff')
  }

  const LANES = [0, -7, 6, -3, 9, -9, 3, -5, 7, -1, 4]
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

  // ─ 효과음: 파일 없이 Web Audio로 짧게 ─
  let audio = null, muted = false
  function beep(notes) {
    if (muted) return
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)()
      let at = audio.currentTime
      for (const [f, d, type = 'square'] of notes) {
        const o = audio.createOscillator(), v = audio.createGain()
        o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0.08, at); v.gain.exponentialRampToValueAtTime(0.001, at + d)
        o.connect(v).connect(audio.destination); o.start(at); o.stop(at + d); at += d * 0.9
      }
    } catch (e) { /* 소리가 안 나도 경주는 계속 */ }
  }
  const SND = {
    bell: [[784, .35, 'sine'], [659, .35, 'sine'], [523, .35, 'sine'], [392, .6, 'sine']],   // 딩동댕동
    slip: [[600, .08], [400, .08], [250, .15]],
    arrive: [[880, .06], [1320, .1]],
    lead: [[660, .07], [990, .07], [1320, .12]],
    last: [[523, .12], [659, .12], [784, .12], [1047, .4]],
    tick: [[523, .12]]
  }
  let ctl = null   // 지금 경주의 빨리 보기·건너뛰기 손잡이

  let raf = 0
  function stop() { cancelAnimationFrame(raf); raf = 0 }

  // canvas: 400×225 캔버스, labels: 이름표 겹 요소, rankEl: 순위 <ol>, footEl: 순위 아래 줄, clockEl: 시계
  // runners: [{id, name}] (id = drawOrder에 넣은 값), script: Draw.buildRaceScript 결과
  // 교실 표지판: 가운데는 우리 반, 양옆은 "3반"이면 2반·4반처럼 이웃 번호, 아니면 비워 둔다
  function rooms(name) {
    const m = /^(.*?)(\d+)(반?)$/.exec(name || '')
    if (!m) return ['', name || '', '']
    const n = +m[2], nb = (k) => (k >= 1 ? m[1] + k + m[3] : '')
    return [nb(n - 1), name, nb(n + 1)]
  }
  function start({ canvas, labels, rankEl, footEl, clockEl, periodEl, runners, script, onEnd, startAt = 0, room = '' }) {
    stop()
    g = canvas.getContext('2d')
    const map = document.createElement('canvas'); map.width = 400; map.height = 225
    const main = g; g = map.getContext('2d'); drawMap(); g = main

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const nameOf = Object.fromEntries(runners.map((r) => [r.id, r.name]))
    const idx = Object.fromEntries(runners.map((r, i) => [r.id, i]))
    const byId = Object.fromEntries(script.map((r) => [r.id, r]))
    const order = script.slice().sort((a, b) => a.finishAt - b.finishAt).map((r) => r.id)
    const end = byId[order.at(-1)].finishAt

    // 이름표·말풍선·장소 표시 (HTML 겹)
    labels.innerHTML = ''
    const put = (html, cls, x, y) => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; labels.append(el); if (x != null) move(el, x, y); return el }
    const move = (el, x, y) => { el.style.left = x / 4 + '%'; el.style.top = y / 2.25 + '%' }
    put('<b>오늘의 메뉴</b><br>돈가스 쌀밥 미역국', 'menu', 72, 103)
    const place = (t, x, y, cls = '') => put(t, 'place ' + cls, x, y)
    const [r1, r2, r3] = rooms(room)
    if (r1) place(r1, 11, 19, 'plate'); place(r2, 83, 19, 'plate on'); if (r3) place(r3, 155, 19, 'plate')
    place('걷기 구간', 200, 80, 'zone'); place('손 씻기', 181, 161, 'zone'); place('미끄럼 주의', 224, 197, 'zone')
    place('2층', 296, 44, 'floor'); place('1층', 296, 199, 'floor'); place('급식실', 40, 211, 'room')
    const tags = Object.fromEntries(runners.map((r) => [r.id, put(esc(r.name), 'nm')]))
    const bubTeacher = put('뛰지 마!', 'bub', 202, 40), bubCook = put('줄 서세요~', 'bub', 39, 101)
    const bubSlip = put('으악!', 'bub'), bubLast = put('마지막 주자 도착!', 'bub big', 104, 166)
    for (const b of [bubTeacher, bubCook, bubSlip, bubLast]) b.hidden = true
    // 가운데 빈 마당 = 늘 켜진 전광판: 지금 선두 → 선두 교체! → 방금 도착
    const yard = put('<small></small><b></b>', 'yard', 188, 127), yLabel = yard.children[0], yName = yard.children[1]
    let leader = null, swapUntil = 0, lastSwap = -1e9, cand = null, candSince = 0
    const says = Array.from({ length: 4 }, () => { const b = put('', 'bub say'); b.hidden = true; return b })
    const SAY = { tired: ['헥헥..', '힘들어..', '다리 아파..'], surge: ['간다!', '돈가스!!', '비켜비켜!'] }
    const pop = (el) => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop') }

    // 순위판
    rankEl.style.setProperty('--n', runners.length)
    rankEl.innerHTML = runners.map(() => '<li><span></span><b></b><em></em></li>').join('')
    const lis = [...rankEl.children]
    let prevRank = {}, prevAt = -1e9, moves = {}, rankAt = -1e9, arrived = 0

    // 경주 시계: 실제 시간 × 배속. 처음부터 시작하면 3, 2, 1 카운트다운 뒤 출발
    let t = startAt, prevNow = null, rate = 1, hold = startAt ? 0 : 3000, shown = 0
    const count = document.getElementById('countdown')
    ctl = { setSpeed: (s) => (rate = s), skip: () => { hold = 0; t = Math.max(t, end + 2500) } }
    let lastSlip = new Set()
    if (!hold) beep(SND.bell)

    function frame(now) {
      const dt = prevNow == null ? 0 : now - prevNow
      prevNow = now
      if (hold > 0) {
        hold -= dt
        const n = Math.ceil(hold / 1000)
        yard.style.visibility = hold > 0 ? 'hidden' : ''   // 카운트다운 동안 가운데 전광판은 숨김
        if (n !== shown) { shown = n; count.hidden = n <= 0; if (n > 0) { count.textContent = n; pop(count); beep(SND.tick) } }
        if (hold <= 0) { count.hidden = true; yard.style.visibility = ''; beep(SND.bell) }
      } else t += dt * rate
      g.drawImage(map, 0, 0)
      const ranking = Draw.rankAt(script, t)
      const done = ranking.filter((r) => r.done)
      const inLine = Math.min(done.length, LINE.length), seatedN = done.length - inLine

      // 그리는 순서: 위(y 작은)부터 → 아래 아이가 앞에 보인다
      const draws = []
      done.forEach((r, k) => {
        const i = idx[r.id]
        if (k < seatedN) { const [x, y] = SEATS[k % SEATS.length]; draws.push([y, () => seated(x, y, i)]); move(tags[r.id], x + 3, y - 1); tags[r.id].className = 'nm sit' }   // 앉은 아이 이름표는 숨긴다(순위판에 있음)
        else { const [x, y] = LINE[k - seatedN]; draws.push([y, () => kid(x, y, i, 0, 1)]); move(tags[r.id], x - 3, y + 5); tags[r.id].className = 'nm top side'; tags[r.id].textContent = (k + 1) + '. ' + nameOf[r.id] }
      })
      let slipNow = null, walking = false
      for (const r of ranking) {
        if (r.done) continue
        const run = byId[r.id], i = idx[r.id], pt = Draw.pointAt(r.p)
        // 한 줄로 몰리지 않게 아이마다 자기 줄(lane)이 있다: 복도는 위아래, 계단은 좌우
        const lane = LANES[i % LANES.length], stair = pt.name === '계단' || pt.name === '교실 탈출 중'
        const x = Math.round(pt.x + (stair ? lane * 1.6 : 0)), y = Math.round(pt.y + (stair ? 0 : lane))
        if (Draw.slipping(run, t)) {
          slipNow = slipNow || [x, y]
          draws.push([y, () => fallen(x - 4, y + 2, i)])
          if (!lastSlip.has(r.id)) { lastSlip.add(r.id); beep(SND.slip) }
        } else {
          const walk = pt.name === '걷기 구간', wash = pt.name === '손 씻는 중'
          walking = walking || walk
          const f = Math.floor(t / (walk ? 320 : 140) + i) % 2
          draws.push([y, () => {
            kid(x, y, i, wash ? 0 : f)
            if (wash) for (const [a, b] of [[-1, -2], [3, -4], [6, -1]]) rect(x + a, y + b, 2, 2, '#fff')
            else if (!reduce && !walk && pt.name !== '계단' && pt.dir) speed(x, y, pt.dir)
          }])
        }
        move(tags[r.id], x + 4, y - 1); tags[r.id].className = 'nm'; tags[r.id].textContent = nameOf[r.id]
      }
      draws.push([47, () => teacher(198, 47)])
      draws.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn())
      // 이름표도 아래 아이가 위에 오도록
      const taken = []
      for (const r of ranking) {
        const el = tags[r.id]; el.style.visibility = ''
        el.style.zIndex = Math.round(parseFloat(el.style.top) * 10)
        if (r.done) continue
        const b = el.getBoundingClientRect()
        if (taken.some((o) => b.left < o.right && b.right > o.left && b.top < o.bottom && b.bottom > o.top)) el.style.visibility = 'hidden'
        else taken.push(b)
      }

      bubTeacher.hidden = !walking
      bubCook.hidden = done.length === 0
      bubSlip.hidden = !slipNow; if (slipNow) move(bubSlip, slipNow[0] + 16, slipNow[1] - 10)
      if (done.length > arrived) { arrived = done.length; beep(arrived === runners.length ? SND.last : SND.arrive) }

      // 시계: 지금 실제 시각 (교실 벽시계와 같은 시간이 떠야 실감 난다)
      const d = new Date(); clockEl.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':')
      if (periodEl) periodEl.textContent = Draw.periodLabel(d.getHours(), d.getMinutes())

      const top = ranking.find((r) => !r.done)
      if (top && top.id !== cand) { cand = top.id; candSince = t }
      if (!done.length) {
        if (top && top.id !== leader && t - candSince > 500) {
          if (leader && t > 3000 && t - lastSwap > 2500) { lastSwap = t; swapUntil = t + 2000; yard.classList.add('swap'); pop(yard); beep(SND.lead) }
          leader = top.id
        }
        if (t > swapUntil) yard.classList.remove('swap')
        yLabel.textContent = t < swapUntil ? '선두 교체!' : '지금 선두'
        yName.textContent = leader ? nameOf[leader] : '출발!'
      } else {
        const lastIn = done.at(-1)
        const all = done.length === runners.length
        yLabel.textContent = all ? '마지막 주자 도착!' : '방금 도착'
        yard.classList.toggle('swap', all)   // 끝: 전광판이 노랗게
        const txt = done.length + '등 ' + nameOf[lastIn.id]
        if (yName.textContent !== txt) { yName.textContent = txt; pop(yard) }
      }

      // 말풍선: 지친 아이 "헥헥..", 치고 오는 아이 "간다!" (2.2초, 동시에 4개까지)
      let si = 0
      for (const r of ranking) {
        if (r.done || si >= says.length) continue
        const run = byId[r.id], e = run.events.find((e) => (e.type === 'tired' || e.type === 'surge') && t >= e.t && t < e.t + 2200)
        if (!e || Draw.slipping(run, t)) continue
        const pt = Draw.pointAt(r.p), i = idx[r.id], lane = LANES[i % LANES.length], stair = pt.name === '계단' || pt.name === '교실 탈출 중'
        const b = says[si++]; b.hidden = false; b.className = 'bub say ' + e.type
        b.textContent = SAY[e.type][(i * 5 + Math.floor(e.t / 1000)) % 3]
        move(b, pt.x + (stair ? lane * 1.6 : 0) + 4, pt.y + (stair ? 0 : lane) - 9)
      }
      for (; si < says.length; si++) says[si].hidden = true

      if (t - rankAt > 200) {
        rankAt = t
        if (t - prevAt > 1000) {   // 1초 전 순위와 비교해 ▲▼를 3초 보여 준다
          ranking.forEach((r, k) => { const d = (prevRank[r.id] ?? k) - k; if (d && !r.done) moves[r.id] = { d, until: t + 3000 } })
          prevRank = Object.fromEntries(ranking.map((r, k) => [r.id, k])); prevAt = t
        }
        ranking.forEach((r, k) => {
          const li = lis[k], mv = moves[r.id] && moves[r.id].until > t && !r.done ? moves[r.id].d : 0
          li.className = r.done ? 'in' : ''
          li.children[0].textContent = k + 1
          li.children[1].innerHTML = esc(nameOf[r.id]) + (mv ? '<i class="' + (mv > 0 ? 'up' : 'dn') + '">' + (mv > 0 ? '▲' : '▼') + Math.abs(mv) + '</i>' : '')
          li.children[2].textContent = r.where
        })
        footEl.innerHTML = '<b>' + done.length + '명</b> 줄 섰고 <b>' + (runners.length - done.length) + '명</b> 달리는 중<br>마지막 한 명까지 들어와야 끝나요'
      }

      if (t >= end) {
        if (t >= end + 2500) { stop(); count.hidden = true; onEnd && onEnd(order); return }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
  }

  return { start, stop, setSpeed: (s) => ctl && ctl.setSpeed(s), skip: () => ctl && ctl.skip(), setMuted: (m) => (muted = m), isMuted: () => muted }
})()
