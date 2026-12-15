// 앱: 첫 화면(시안 home.html) → 경주 → 배식대 고르기 → 급식 줄 결과
const $ = (id) => document.getElementById(id)
const show = (id) => { for (const s of document.querySelectorAll('section')) s.hidden = s.id !== id; document.body.dataset.scr = id }
const esc = Draw.esc
const KEY = 'roleDraft.v1'
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
let store = Draw.loadAll(localStorage.getItem(KEY), today())
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)) } catch (e) { alert('이 컴퓨터에 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.') } }
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
const cur = () => store.classes.find((c) => c.id === store.current.cls)
const bundle = () => store.bundles.find((b) => b.id === store.current.bundle)
const absentOf = () => store.absent.byClass[cur().id] || []
const present = () => cur().students.filter((n) => !absentOf().includes(n))
const seatsOf = (b) => b.items.reduce((s, it) => s + it.seats, 0)
const iconCanvas = (name) => { const c = document.createElement('canvas'); Pick.icon(c, Pick.SPR[name] || Pick.SPR.star); return c }

// ─ 첫 화면 그리기 ─
function renderHome() {
  const c = cur(), list = c.students, ab = absentOf(), b = bundle(), here = present()
  $('cls').innerHTML = store.classes.map((x) => '<button data-id="' + esc(x.id) + '" class="' + (x.id === c.id ? 'on' : '') + '">' + esc(x.name) + '</button>').join('') + '<button data-add aria-label="반 추가">+</button>'
  $('count').textContent = ab.length ? here.length + '명 (결석 ' + ab.length + ')' : list.length + '명'
  const rows = Math.max(12, Math.ceil(list.length / 2))
  $('names').style.setProperty('--rows', rows); $('names').style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
  $('names').innerHTML = list.length
    ? list.map((n, i) => '<button data-n="' + esc(n) + '" class="' + (ab.includes(n) ? 'off' : '') + '" title="누르면 오늘 결석"><i>' + (i + 1) + '</i>' + esc(n) + '</button>').join('')
    : '<span class="empty">명단 붙여넣기로 이름을 넣어 주세요</span>'
  $('bundles').innerHTML = store.bundles.map((x, i) => {
    const nm = x.items.map((it) => it.name), more = nm.length > 5 ? ' 외 ' + (nm.length - 5) + '개' : '', on = x.id === b.id
    if (x.orderOnly) return '<tr data-id="order" class="' + (on ? 'on' : '') + '"><td>' + (i + 1) + '</td><td><b>' + esc(x.name) + '</b><em>고르기 없이 줄 선 순서만 정해요</em></td><td class="n">순서만</td></tr>'
    return '<tr data-id="' + esc(x.id) + '" class="' + (on ? 'on' : '') + '"><td>' + (i + 1) + '</td><td><b>' + esc(x.name) + (on ? '<button class="edit" data-edit>고치기</button>' : '') + '</b><em>' + esc(nm.slice(0, 5).join(' ')) + more + '</em></td><td class="n">' + x.items.length + '개<br>' + seatsOf(x) + '자리</td></tr>'
  }).join('')
  const v = Draw.validate(here, b.items, b.orderOnly), fit = $('fit'), n = here.length, seats = v.seats
  fit.className = 'ok' + (seats === n || b.orderOnly ? '' : ' bad')
  if (b.orderOnly) fit.innerHTML = '<i>' + n + '명</i>줄 선 순서가 그대로 결과예요'
  else fit.innerHTML = '<i>' + seats + (seats === n ? ' = ' : ' ≠ ') + n + '</i>' + (seats === n ? '자리 수와 학생 수가 맞아요' : seats < n ? '자리가 모자라면 뒤 순서 ' + (n - seats) + '명은 자유 배정이에요' : '남는 자리 ' + (seats - n) + '개는 비워 둬요')
  $('today').textContent = c.name + ' ' + b.name
  $('go').disabled = !v.ok
  $('go-msg').className = v.ok ? '' : 'warn'
  $('go-msg').innerHTML = v.ok ? '종이 울리면 ' + esc(c.name) + ' 문이 열리고<br>급식실 달리기가 시작돼요' : esc(v.errors[0])
}
$('cls').addEventListener('click', (e) => {
  const btn = e.target.closest('button'); if (!btn) return
  if (btn.hasAttribute('data-add')) { const id = uid('c'); store.classes.push({ id, name: (store.classes.length + 1) + '반', students: [] }); store.current.cls = id; save(); renderHome(); openClass(); return }
  store.current.cls = btn.dataset.id; save(); renderHome()
})
$('names').addEventListener('click', (e) => {
  const btn = e.target.closest('button'); if (!btn) return
  const id = cur().id, ab = absentOf(), n = btn.dataset.n
  store.absent = { date: today(), byClass: { ...store.absent.byClass, [id]: ab.includes(n) ? ab.filter((x) => x !== n) : [...ab, n] } }
  save(); renderHome()
})
$('bundles').addEventListener('click', (e) => {
  const tr = e.target.closest('tr'); if (!tr) return
  if (e.target.closest('[data-edit]')) return openBundle(bundle())
  store.current.bundle = tr.dataset.id; save(); renderHome()
})
$('add-bundle').addEventListener('click', () => openBundle(null))

// ─ 반 명단 고치기 ─
const splitNames = (t) => t.split('\n').map((s) => s.split('\t')[0].trim()).filter(Boolean)
const pasteCount = () => {
  const n = splitNames($('paste-text').value).length, over = n > Draw.MAX_STUDENTS
  $('paste-count').textContent = over ? n + '명 (' + Draw.MAX_STUDENTS + '명까지만 저장돼요)' : n + '명'
  $('paste-count').classList.toggle('over', over)
}
function openClass() {
  $('cls-name').value = cur().name; $('paste-text').value = cur().students.join('\n'); pasteCount()
  $('cls-del').hidden = store.classes.length < 2   // 반이 하나면 못 지운다
  $('paste').returnValue = ''; $('paste').showModal(); $('paste-text').focus()
}
$('paste-open').addEventListener('click', openClass)
$('paste-text').addEventListener('input', pasteCount)
// 반 이름 칸에서 Enter는 저장 (폼 기본 버튼이 '지우기'나 '취소'가 되지 않게)
$('cls-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('paste').close('ok') } })
$('cls-del').addEventListener('click', () => {
  const c = cur()
  if (!confirm(c.name + '을(를) 지울까요? 명단과 지난 결과도 함께 지워져요.')) return
  // 반을 지우면 그 반 아이 이름이 남는 곳(지난 결과, 하던 것, 결석, 비밀 설정)을 모두 지운다
  store.classes = store.classes.filter((x) => x !== c); delete store.secret[c.id]; delete store.absent.byClass[c.id]
  store.history = store.history.filter((h) => h.cls !== c.id)
  if (store.progress && store.progress.cls === c.id) store.progress = null
  store.current.cls = store.classes[0].id
  save(); $('paste').close(); renderHome()
})
$('paste').addEventListener('close', () => {
  if ($('paste').returnValue !== 'ok') return
  const c = cur()
  c.name = $('cls-name').value.trim().slice(0, 20) || c.name
  c.students = splitNames($('paste-text').value).slice(0, Draw.MAX_STUDENTS)
  save(); renderHome()
})

// ─ 묶음 만들기·고치기 ─
let editing = null   // 고치는 중인 묶음 (새 묶음이면 id 없음)
function itemRow(it) {
  const li = document.createElement('li')
  li.innerHTML = '<button type="button" class="ic" aria-label="아이콘 바꾸기"></button><input class="iname" maxlength="20" placeholder="항목 이름" aria-label="항목 이름"><span class="seat"><button type="button" data-d="-1" aria-label="자리 하나 빼기">−</button><input type="number" min="1" max="60" aria-label="자리 수"><button type="button" data-d="1" aria-label="자리 하나 더하기">+</button>자리</span><button type="button" class="x" aria-label="항목 지우기">지우기</button>'
  li.dataset.icon = it.icon; li.querySelector('.ic').append(iconCanvas(it.icon))
  li.querySelector('.iname').value = it.name; li.querySelector('[type=number]').value = it.seats
  return li
}
function bundleSum() {
  const items = readItems(), seats = items.reduce((s, x) => s + (x.seats || 0), 0)
  $('bd-sum').textContent = items.length + '개 항목, ' + seats + '자리 (오늘 ' + present().length + '명)'
}
const readItems = () => [...$('bd-items').querySelectorAll(':scope > li:not(.icons)')].map((li) => ({ name: li.querySelector('.iname').value.trim(), seats: Math.round(+li.querySelector('[type=number]').value) || 0, icon: li.dataset.icon }))
function openBundle(b) {
  editing = b
  $('bd-title').textContent = b ? '묶음 고치기' : '새 묶음 만들기'
  $('bd-name').value = b ? b.name : ''
  $('bundle').querySelector('form').append($('icons'))   // 목록을 비우기 전에 아이콘 줄을 빼 둔다
  $('bd-items').innerHTML = ''
  for (const it of b ? b.items : [{ name: '', seats: 1, icon: 'star' }]) $('bd-items').append(itemRow(it))
  $('bd-del').hidden = !b || store.bundles.filter((x) => !x.orderOnly).length < 2   // 고를 묶음은 하나는 남긴다
  $('bd-err').textContent = ''; $('icons').hidden = true; bundleSum()
  $('bundle').showModal(); $('bd-name').focus()
}
$('bd-add').addEventListener('click', () => { const li = itemRow({ name: '', seats: 1, icon: 'star' }); $('bd-items').append(li); li.querySelector('.iname').focus(); bundleSum() })
$('bd-items').addEventListener('input', bundleSum)
let iconFor = null
$('bd-items').addEventListener('click', (e) => {
  const li = e.target.closest('li'); if (!li || li.id === 'icons') return
  if (e.target.closest('.x')) { if (iconFor === li) $('icons').hidden = true; li.remove(); bundleSum() }
  else if (e.target.closest('[data-d]')) { const n = li.querySelector('[type=number]'); n.value = Math.min(60, Math.max(1, (+n.value || 1) + +e.target.closest('[data-d]').dataset.d)); bundleSum() }
  else if (e.target.closest('.ic')) {
    const p = $('icons'), open = !p.hidden && iconFor === li
    iconFor = li; li.after(p); p.hidden = open   // 누른 항목 바로 아래에 펼친다, 다시 누르면 접힘
    for (const b of p.children) b.classList.toggle('on', b.dataset.k === li.dataset.icon)
    if (!open) p.scrollIntoView({ block: 'nearest' })
  }
})
for (const k of Draw.ICONS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-label', k); b.append(iconCanvas(k)); $('icons').append(b) }
$('icons').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !iconFor) return
  iconFor.dataset.icon = b.dataset.k; const ic = iconFor.querySelector('.ic'); ic.innerHTML = ''; ic.append(iconCanvas(b.dataset.k)); $('icons').hidden = true
})
$('bundle').querySelector('form').addEventListener('click', (e) => { if (!e.target.closest('#icons, .ic')) $('icons').hidden = true })
$('bd-save').addEventListener('click', () => {
  const name = $('bd-name').value.trim(), items = readItems()
  const v = Draw.validate(['_'], items), err = !name ? '묶음 이름을 적어 주세요' : v.errors[0]
  if (err) { $('bd-err').textContent = err; return }
  if (editing) Object.assign(editing, { name: name.slice(0, 30), items: items.slice(0, 24) })
  else { const id = uid('b'); store.bundles.push({ id, name: name.slice(0, 30), items: items.slice(0, 24) }); store.current.bundle = id }
  save(); $('bundle').close(); renderHome()
})
$('bd-del').addEventListener('click', () => {
  if (!editing || !confirm(editing.name + ' 묶음을 지울까요?')) return
  store.bundles = store.bundles.filter((x) => x !== editing); store.current.bundle = store.bundles[0].id
  save(); $('bundle').close(); renderHome()
})
$('bd-cancel').addEventListener('click', () => $('bundle').close())

// ─ 비밀 설정 (가산점): 이 창 밖 어디에도 표시하지 않는다 ─
function renderSecret() {
  const lv = store.secret[cur().id] || {}
  $('sc-title').textContent = cur().name + ' 비밀 설정'
  $('sc-list').innerHTML = cur().students.map((n) => '<li><span>' + esc(n) + '</span>' + [0, 1, 2, 3].map((k) => '<button type="button" data-n="' + esc(n) + '" data-k="' + k + '" class="' + ((lv[n] || 0) === k ? 'on' : '') + '">' + (k ? '+' + k : '0') + '</button>').join('') + '</li>').join('') || '<li class="empty">명단이 비어 있어요</li>'
}
$('gear').addEventListener('click', () => { renderSecret(); $('secret').showModal() })
$('sc-list').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return
  const id = cur().id, lv = { ...(store.secret[id] || {}) }, k = +b.dataset.k
  if (k) lv[b.dataset.n] = k; else delete lv[b.dataset.n]
  store.secret[id] = lv; save(); renderSecret()
})
$('sc-reset').addEventListener('click', () => { delete store.secret[cur().id]; save(); renderSecret() })

// 1200×675 시안을 화면 크기에 맞춰 확대
const fitScale = () => { for (const f of document.querySelectorAll('.fix')) f.style.setProperty('--s', document.querySelector('.screen').clientWidth / 1200) }
addEventListener('resize', fitScale); fitScale()
document.body.dataset.scr = 'home'; renderHome()

// 픽셀 학교 종 (시안 그대로)
{ const g = $('bell').getContext('2d'), P = { N: '#3b3f4e', Y: '#ffcf3f', W: '#ffffff', D: '#c9961f' }
  ;['.........NN.........', '........NNNN........', '.......YYYYYY.......', '......YYWYYYYY......', '.....YYWYYYYYYY.....', '.....YYWYYYYYYY.....', '....YYYYYYYYYYYY....', '....YYYYYYYYYYYY....', '...YYYYYYYYYYYYYY...', '...YYYYYYYYYYYYYY...', '..YYYYYYYYYYYYYYYY..', '..DDDDDDDDDDDDDDDD..', '.........NN.........', '........NNNN........', '..W..............W..', '.W................W.', 'W..................W']
    .forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(i, j + 1, 1, 1) } })) }

// ─ 종 → 경주 → 고르기 → 결과. 진행 상태를 저장해 창이 닫혀도 이어 한다 ─
const saveP = (p) => { Draw.saveProgress(store, p); save() }
$('go').addEventListener('click', () => {
  const list = present(), lv = store.secret[cur().id] || {}, ids = list.map((_, i) => 's' + i), b = bundle()
  const seed = (Math.random() * 2 ** 32) >>> 0
  const order = Draw.drawOrder(ids, Object.fromEntries(ids.map((id, i) => [id, lv[list[i]] || 0])), Draw.rng(seed))
  const p = { phase: 'race', cls: cur().id, bundle: b.id, title: cur().name, bname: b.name, names: list, absent: absentOf().filter((n) => cur().students.includes(n)), seed, order, pick: b.orderOnly ? null : Draw.newPick(order, b.items) }
  saveP(p); startRace(p)
})
function startRace(p) {
  const runners = p.names.map((name, i) => ({ id: 's' + i, name }))
  show('race'); $('fast').textContent = '2배속'; $('fast').classList.remove('on')
  Race.start({
    canvas: $('c'), labels: $('labels'), rankEl: $('rank'), footEl: $('foot'), clockEl: $('clock'), periodEl: $('period'), room: p.title, runners, script: Draw.buildRaceScript(p.order, Draw.rng(p.seed + 1)),
    startAt: +(window.TEST_T || new URLSearchParams(location.search).get('t') || 0),   // 시험용: ?t=20000 이면 20초 지점부터
    onEnd: () => { if (!p.pick) return finish(p, { order: p.order, items: [], picks: {} }); p.phase = 'pick'; saveP(p); startPick(p) }
  })
}
function startPick(p) {
  show('pick'); fitScale()
  Pick.start({
    state: p.pick, names: Object.fromEntries(p.names.map((n, i) => ['s' + i, n])), title: p.title, bundle: p.bname, lastOf: lastRoles(p),
    onChange: (st) => { p.pick = st; saveP(p) },
    onDone: (st) => finish(p, st)
  })
}
// 같은 반·같은 묶음의 가장 최근 결과에서 아이별로 지난번에 맡은 것 {이름: 항목 이름}
function lastRoles(p) {
  const h = store.history.filter((x) => x.cls === p.cls && x.bundle === p.bundle && x.items.length).at(-1), out = {}
  if (!h) return out
  for (const [id, i] of Object.entries(h.picks)) { const nm = (id[0] === 's' ? h.names : h.absent)[+id.slice(1)]; if (nm != null && h.items[i]) out[nm] = h.items[i].name }
  return out
}
function finish(p, st) {
  const e = { id: uid('h'), date: today(), cls: p.cls, bundle: p.bundle, title: p.title, bname: p.bname, names: p.names, absent: p.absent, order: st.order, items: st.items, picks: st.picks }
  Draw.addHistory(store, e); Draw.saveProgress(store, null); save(); showResult(e)
}
$('fast').addEventListener('click', () => { const on = $('fast').classList.toggle('on'); Race.setSpeed(on ? 2 : 1); $('fast').textContent = on ? '보통 속도' : '2배속' })
$('skip').addEventListener('click', () => Race.skip())
// 전체 화면: 교실 TV에서 주소창·탭 없이 보이게. 버튼 글씨는 지금 상태에 맞춘다
const fsBtns = document.querySelectorAll('[data-fs]')
for (const b of fsBtns) b.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))
document.addEventListener('fullscreenchange', () => { for (const b of fsBtns) b.textContent = document.fullscreenElement ? '전체 화면 끄기' : '전체 화면' })
$('mute').addEventListener('click', () => { Race.setMuted(!Race.isMuted()); $('mute').textContent = Race.isMuted() ? '소리 끔' : '소리 켬' })

// ─ 결과: 줄 순서(식권) / 항목별, 자유 배정·결석 학생은 선생님이 눌러서 넣는다 ─
let R = null, view = 'order', sel = null
const nameOf = (id) => (id[0] === 's' ? R.names : R.absent)[+id.slice(1)]
const pendingIds = () => !R.items.length ? [] : [...R.order, ...R.absent.map((_, i) => 'a' + i)].filter((id) => R.picks[id] == null)
const chip = (id, extra = '') => '<button class="chip' + (sel === id ? ' sel' : '') + '" data-id="' + esc(id) + '">' + esc(nameOf(id)) + extra + '</button>'
function showResult(e) { R = e; sel = null; view = 'order'; $('v-item').hidden = $('v-order').hidden = !e.items.length; show('result'); renderResult() }
function renderResult() {
  const pend = pendingIds(), n = R.order.length
  $('res-title').textContent = view === 'order' ? '오늘의 급식 줄' : '항목별 결과'
  $('res-sub').textContent = R.title + ' ' + R.bname + ', ' + R.date.slice(5).replace('-', '월 ') + '일'
  $('v-order').classList.toggle('on', view === 'order'); $('v-item').classList.toggle('on', view === 'item')
  $('order').hidden = view !== 'order'; $('byitem').hidden = view !== 'item'
  const space = pend.length ? 410 : 480
  if (view === 'order') {
    const cols = n <= 8 ? 2 : n <= 18 ? 3 : n <= 32 ? 4 : 5, rows = Math.ceil(n / cols), el = $('order')
    el.style.setProperty('--cols', cols); el.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
    el.style.setProperty('--h', 'calc(' + (space / rows) + ' * var(--u))')
    el.innerHTML = R.order.map((id, k) => {
      const p = R.picks[id]
      return '<li class="' + (k < 3 ? 'top' : '') + '"><span>' + (k + 1) + '</span><b>' + esc(nameOf(id)) + '</b>' + (!R.items.length ? '' : '<em class="' + (p == null ? 'free' : '') + '">' + (p == null ? '<button class="chip" data-id="' + esc(id) + '">자유 배정</button>' : esc(R.items[p].name)) + '</em>') + '</li>'
    }).join('')
  } else {
    const m = R.items.length, cols = m <= 3 ? m : m <= 8 ? 4 : m <= 10 ? 5 : 6, rows = Math.ceil(m / cols), el = $('byitem')
    el.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)'; el.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
    el.innerHTML = R.items.map((it, i) => {
      const who = Object.keys(R.picks).filter((id) => R.picks[id] === i).sort((x, y) => R.order.indexOf(x) - R.order.indexOf(y))
      return '<div class="card' + (sel ? ' target' : '') + '" data-i="' + i + '"><h3><canvas data-icon="' + esc(it.icon) + '"></canvas>' + esc(it.name) + '<small>' + who.length + '/' + it.seats + '</small></h3><div class="who">' + who.map((id) => chip(id, id[0] === 'a' ? '<i>결석</i>' : '')).join('') + '</div></div>'
    }).join('')
    for (const c of el.querySelectorAll('canvas[data-icon]')) Pick.icon(c, Pick.SPR[c.dataset.icon] || Pick.SPR.star)
  }
  const pb = $('pending'); pb.hidden = !pend.length && !sel
  pb.innerHTML = '<b>' + (sel ? esc(nameOf(sel)) + ': 넣을 항목을 누르세요' + (R.picks[sel] != null ? ' (여기를 누르면 빼요)' : '') : '아직 안 정한 학생 ' + pend.length + '명') + '</b>' + pend.map((id) => chip(id, id[0] === 'a' ? '<i>결석</i>' : '')).join('')
  renderPrint()
}
$('result').addEventListener('click', (e) => {
  const c = e.target.closest('.chip'), card = e.target.closest('.card'), bar = e.target.closest('#pending')
  if (c) { sel = sel === c.dataset.id ? null : c.dataset.id; if (sel) view = 'item' }
  else if (card && sel) { R.picks = Draw.assign(R, sel, +card.dataset.i).picks; sel = null; save() }
  else if (bar && sel && R.picks[sel] != null) { R.picks = Draw.assign(R, sel, null).picks; sel = null; save() }
  else return
  renderResult()
})
$('v-order').addEventListener('click', () => { view = 'order'; sel = null; renderResult() })
$('v-item').addEventListener('click', () => { view = 'item'; renderResult() })
$('print-btn').addEventListener('click', () => print())
$('home-btn').addEventListener('click', () => { show('home'); renderHome() })
// 인쇄용 A4 (가산점은 결과 데이터에 아예 없다)
// 고를 것이 있으면 1장: 교실 게시판에 거는 항목별 포스터, 2장: 줄 순서표. 순서 정하기는 줄 순서표 한 장
function renderPrint() {
  const ab = R.absent.map((_, i) => 'a' + i), has = R.items.length > 0, n = R.order.length
  const [y, m, d] = R.date.split('-'), when = y + '. ' + +m + '. ' + +d + '.'
  const head = (sub) => '<header><div><small>' + sub + '</small><h1>' + esc(R.title + ' ' + R.bname) + '</h1></div><p>' + when + '<br><span>' + n + '명' + (ab.length ? ', 결석 ' + ab.length + '명' : '') + '</span></p></header>'
  const cols = n > 30 ? 3 : 2, rows = Math.ceil(n / cols)
  const orderList = '<ol class="pv-order' + (has ? '' : ' only') + '" style="--rows:' + rows + ';--cols:' + cols + '">' + R.order.map((id, k) =>
    '<li><span>' + (k + 1) + '</span><b>' + esc(nameOf(id)) + '</b>' + (has ? (R.picks[id] == null ? '<em class="blank"></em>' : '<em>' + esc(R.items[R.picks[id]].name) + '</em>') : '') + '</li>').join('') + '</ol>'
  const absentLine = ab.length ? '<p class="pv-absent"><b>결석</b>' + ab.map((id) => esc(nameOf(id)) + (has && R.picks[id] != null ? ' (' + esc(R.items[R.picks[id]].name) + ')' : '')).join(', ') + '</p>' : ''
  let h = ''
  if (has) {
    const k = R.items.length, pc = k <= 6 ? 2 : 3
    const left = [...R.order, ...ab].filter((id) => R.picks[id] == null)
    h += '<div class="pv-page fill">' + head('급식실 달리기로 정했어요') + '<div class="pv-poster' + (k <= 6 ? ' big' : '') + '" style="--pc:' + pc + '">' + R.items.map((it, i) => {
      const who = [...R.order, ...ab].filter((id) => R.picks[id] === i)
      return '<div class="pv-card"><h3><canvas data-icon="' + esc(it.icon) + '"></canvas><span>' + esc(it.name) + '</span></h3><ul>' + (who.map((id) => '<li>' + esc(nameOf(id)) + '</li>').join('') || '<li class="none">비어 있음</li>') + '</ul></div>'
    }).join('') + '</div>' + (left.length ? '<p class="pv-absent"><b>아직 안 정함</b>' + left.map((id) => esc(nameOf(id))).join(', ') + '</p>' : '') + '</div>'
    h += '<div class="pv-page">' + head('급식 줄 순서') + orderList + absentLine + '</div>'
  } else h += '<div class="pv-page">' + head('급식실 달리기로 정했어요') + orderList + absentLine + '</div>'
  $('print').innerHTML = h
  for (const c of $('print').querySelectorAll('canvas[data-icon]')) Pick.icon(c, Pick.SPR[c.dataset.icon] || Pick.SPR.star)
}

// ─ 지난 결과 ─
$('hist-btn').addEventListener('click', () => {
  const mine = store.history.filter((x) => x.cls === cur().id && Array.isArray(x.order) && Array.isArray(x.items) && x.picks && Array.isArray(x.names)).reverse()
  $('hist-title').textContent = cur().name + ' 지난 결과'
  $('hist-list').innerHTML = mine.length ? mine.map((x) => '<li><button type="button" data-h="' + esc(x.id) + '"><b>' + esc(x.date.slice(5).replace('-', '월 ')) + '일</b> ' + esc(x.bname) + '<span>' + x.order.length + '명</span></button></li>').join('') : '<li class="empty">아직 기록이 없어요. 종을 울리고 끝까지 고르면 여기에 남아요.</li>'
  $('hist').showModal()
})
$('hist-list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-h]'); if (!b) return
  const x = store.history.find((h) => h.id === b.dataset.h); $('hist').close(); if (x) showResult(x)
})

// ─ 이어 하기: 창이 닫혔다 열려도 하던 데서 ─
if (store.progress) {
  const p = store.progress, done = Object.keys(p.pick ? p.pick.picks : {}).length
  $('resume-what').textContent = p.title + ' ' + p.bname + (p.phase === 'race' ? ' 경주 중이었어요. 경주를 처음부터 다시 보여 줘요(결과는 같아요).' : ' 고르는 중이었어요. ' + p.names.length + '명 중 ' + done + '명이 골랐어요.')
  $('resume').addEventListener('close', () => {
    const r = $('resume').returnValue
    if (r === 'no') { Draw.saveProgress(store, null); save(); return }
    if (r !== 'yes') return   // Esc로 닫으면 지우지 않고 다음에 다시 묻는다
    if (p.phase === 'race') startRace(p); else startPick(p)
  }, { once: true })
  $('resume').showModal()
}
