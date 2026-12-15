// 앱: 첫 화면(시안 home.html) → 경주 → 급식 줄 순서. 고르기와 결과는 다음 단계에서 붙인다.
const $ = (id) => document.getElementById(id)
const show = (id) => { for (const s of document.querySelectorAll('section')) s.hidden = s.id !== id }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// ─ 저장 (localStorage 하나) ─ shortcut: 형식 검증은 최소한만, Task 5에서 Draw.loadAll로 교체
const KEY = 'roleDraft.v1'
const SAMPLE = '김하늘 박서준 이도윤 최유나 정민재 강서아 윤지호 장하린 임도현 한예린 오시우 서지안 신유찬 권나은 황준서 안채원 송하준 류소율 전우진 홍다인 고은호 문서윤 양태민 배수아'.split(' ')
const item = (name, seats, icon = 'bell') => ({ name, seats, icon })
const DEFAULT = {
  classes: [{ name: '1반', students: [] }, { name: '2반', students: SAMPLE }, { name: '3반', students: [] }], cls: 1, bundle: 0,
  bundles: [
    { name: '1인 1역', items: [item('칠판 지우기', 1, 'board'), item('분리수거', 2, 'bin'), item('우유 당번', 2, 'milk'), item('출석부 담당', 1, 'book'), item('창문 열기', 3, 'window'), item('화분 물 주기', 1, 'plant'), item('교실 쓸기', 6, 'broom'), item('전등 끄기', 1, 'bulb'), item('컴퓨터 켜기', 1, 'pc'), item('알림장 쓰기', 2, 'mail'), item('신발장 정리', 3, 'shoe'), item('종 치기', 1, 'bell')] },
    { name: '사회 발표 주제', items: ['지역 축제', '전통 시장', '우리 동네 지도', '옛날 놀이', '마을 지명 유래', '문화재', '특산물', '공공 기관'].map((n) => item(n, 3)) },
    { name: '청소 구역', items: [item('교실 앞', 6), item('교실 뒤', 6), item('복도', 4), item('계단', 4), item('창틀', 2), item('신발장', 2)] },
    { name: '체육대회 종목', items: [item('줄다리기', 6), item('계주', 4), item('피구', 4), item('2인 3각', 2), item('공 굴리기', 2), item('응원', 2)] }]
}
let store
try {
  store = JSON.parse(localStorage.getItem(KEY))
  if (!store || !Array.isArray(store.classes) || !store.classes.length || !Array.isArray(store.bundles) || !store.bundles.length) throw 0
  store.classes = store.classes.filter((c) => c && typeof c.name === 'string' && Array.isArray(c.students)).map((c) => ({ name: c.name, students: c.students.filter((n) => typeof n === 'string') }))
  if (!store.classes.length) throw 0
  store.cls = Math.min(Math.max(0, store.cls | 0), store.classes.length - 1)
  store.bundle = Math.min(Math.max(0, store.bundle | 0), store.bundles.length - 1)
} catch (e) { store = structuredClone(DEFAULT) }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)) } catch (e) { /* 저장 실패해도 이번 수업은 진행 */ } }
const cur = () => store.classes[store.cls]
const seatsOf = (b) => b.items.reduce((s, it) => s + it.seats, 0)

// ─ 첫 화면 그리기 ─
function renderHome() {
  const c = cur(), list = c.students, b = store.bundles[store.bundle], seats = seatsOf(b)
  $('cls').innerHTML = store.classes.map((x, i) => '<button data-i="' + i + '" class="' + (i === store.cls ? 'on' : '') + '">' + esc(x.name) + '</button>').join('') + '<button data-add aria-label="반 추가">+</button>'
  $('count').textContent = list.length + '명'
  const rows = Math.max(12, Math.ceil(list.length / 2))
  $('names').style.setProperty('--rows', rows); $('names').style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
  $('names').innerHTML = list.length ? list.map((n, i) => '<span><i>' + (i + 1) + '</i>' + esc(n) + '</span>').join('') : '<span class="empty">명단 붙여넣기로 이름을 넣어 주세요</span>'
  $('bundles').innerHTML = store.bundles.map((x, i) => {
    const names = x.items.map((it) => it.name), more = names.length > 5 ? ' 외 ' + (names.length - 5) + '개' : ''
    return '<tr data-i="' + i + '" class="' + (i === store.bundle ? 'on' : '') + '"><td>' + (i + 1) + '</td><td><b>' + esc(x.name) + '</b><em>' + esc(names.slice(0, 5).join(' ')) + more + '</em></td><td class="n">' + x.items.length + '개<br>' + seatsOf(x) + '자리</td></tr>'
  }).join('')
  const fit = $('fit'), n = list.length
  fit.className = 'ok' + (seats === n ? '' : ' bad')
  fit.innerHTML = '<i>' + seats + (seats === n ? ' = ' : ' ≠ ') + n + '</i>' + (seats === n ? '자리 수와 학생 수가 맞아요' : seats < n ? '자리가 모자라요. 뒤 순서 ' + (n - seats) + '명은 자유 배정이에요' : '자리가 ' + (seats - n) + '개 남아요. 남는 자리는 비워 둬요')
  $('today').textContent = c.name + ' ' + b.name
  $('go').disabled = n === 0
  $('go-msg').innerHTML = n ? '종이 울리면 2-2반 문이 열리고<br>급식실 달리기가 시작돼요' : '명단에 이름을 한 명 이상 넣어 주세요'
}
$('cls').addEventListener('click', (e) => {
  const btn = e.target.closest('button'); if (!btn) return
  if (btn.hasAttribute('data-add')) { store.classes.push({ name: (store.classes.length + 1) + '반', students: [] }); store.cls = store.classes.length - 1 }
  else store.cls = +btn.dataset.i
  save(); renderHome()
})
$('bundles').addEventListener('click', (e) => { const tr = e.target.closest('tr'); if (tr) { store.bundle = +tr.dataset.i; save(); renderHome() } })
// 명단 붙여넣기
const pasteCount = () => { $('paste-count').textContent = $('paste-text').value.split('\n').map((s) => s.trim()).filter(Boolean).length + '명' }
$('paste-open').addEventListener('click', () => { $('paste-title').textContent = cur().name + ' 명단'; $('paste-text').value = cur().students.join('\n'); pasteCount(); $('paste').showModal(); $('paste-text').focus() })
$('paste-text').addEventListener('input', pasteCount)
$('paste').addEventListener('close', () => {
  if ($('paste').returnValue !== 'ok') return
  // 엑셀 붙여넣기: 탭으로 나뉜 칸이면 첫 칸만 이름으로 쓴다
  cur().students = $('paste-text').value.split('\n').map((s) => s.split('\t')[0].trim()).filter(Boolean).slice(0, 60)
  save(); renderHome()
})
// 1200×675 시안을 화면 크기에 맞춰 확대
const fitScale = () => { for (const f of document.querySelectorAll('.fix')) f.style.setProperty('--s', document.querySelector('.screen').clientWidth / 1200) }
addEventListener('resize', fitScale); fitScale()
renderHome()

// 픽셀 학교 종 (시안 그대로)
{ const g = $('bell').getContext('2d'), P = { N: '#3b3f4e', Y: '#ffcf3f', W: '#ffffff', D: '#c9961f' }
  ;['.........NN.........', '........NNNN........', '.......YYYYYY.......', '......YYWYYYYY......', '.....YYWYYYYYYY.....', '.....YYWYYYYYYY.....', '....YYYYYYYYYYYY....', '....YYYYYYYYYYYY....', '...YYYYYYYYYYYYYY...', '...YYYYYYYYYYYYYY...', '..YYYYYYYYYYYYYYYY..', '..DDDDDDDDDDDDDDDD..', '.........NN.........', '........NNNN........', '..W..............W..', '.W................W.', 'W..................W']
    .forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(i, j + 1, 1, 1) } })) }

$('go').addEventListener('click', () => {
  const list = cur().students, runners = list.map((name, i) => ({ id: 's' + i, name }))
  const seed = (Math.random() * 2 ** 32) >>> 0
  const order = Draw.drawOrder(runners.map((r) => r.id), {}, Draw.rng(seed))
  const script = Draw.buildRaceScript(order, Draw.rng(seed + 1))
  show('race')
  Race.start({
    canvas: $('c'), labels: $('labels'), rankEl: $('rank'), footEl: $('foot'), clockEl: $('clock'), runners, script,
    startAt: +(window.TEST_T || new URLSearchParams(location.search).get('t') || 0),   // 시험용: ?t=20000 이면 20초 지점부터
    onEnd: (ids) => {
      const nameOf = Object.fromEntries(runners.map((r) => [r.id, r.name])), b = store.bundles[store.bundle]
      show('pick'); fitScale()
      Pick.start({ state: Draw.newPick(ids, b.items), names: nameOf, title: cur().name, bundle: b.name, onDone: (st) => showResult(st, nameOf) })
    }
  })
})
$('mute').addEventListener('click', () => { Race.setMuted(!Race.isMuted()); $('mute').textContent = Race.isMuted() ? '소리 끔' : '소리 켬' })
$('home-btn').addEventListener('click', () => show('home'))

// 결과: 식권 모양, 줄 순서 + 고른 것 (shortcut: 인쇄·기록·자유 배정 지정은 Task 6)
function showResult(st, nameOf) {
  const ids = st.order, n = ids.length, cols = n <= 8 ? 2 : n <= 18 ? 3 : n <= 32 ? 4 : 5, rows = Math.ceil(n / cols)
  const el = $('order'); el.innerHTML = ''
  el.style.setProperty('--cols', cols); el.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
  el.style.setProperty('--h', 'calc(' + (480 / rows) + ' * var(--u))')
  ids.forEach((id, k) => {
    const li = document.createElement('li'), num = document.createElement('span'), nm = document.createElement('b'), what = document.createElement('em')
    num.textContent = k + 1; nm.textContent = nameOf[id]; if (k < 3) li.className = 'top'
    what.textContent = st.picks[id] != null ? st.items[st.picks[id]].name : '자유 배정'
    li.append(num, nm, what); el.append(li)
  })
  $('res-sub').textContent = cur().name + ' ' + store.bundles[store.bundle].name
  show('result')
}
