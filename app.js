// 앱: 첫 화면(시안 home.html) → 경주 → 배식대 고르기 → 급식 줄 결과
const $ = (id) => document.getElementById(id)
const show = (id) => { for (const s of document.querySelectorAll('section')) s.hidden = s.id !== id }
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
    return '<tr data-id="' + esc(x.id) + '" class="' + (on ? 'on' : '') + '"><td>' + (i + 1) + '</td><td><b>' + esc(x.name) + (on ? '<button class="edit" data-edit>고치기</button>' : '') + '</b><em>' + esc(nm.slice(0, 5).join(' ')) + more + '</em></td><td class="n">' + x.items.length + '개<br>' + seatsOf(x) + '자리</td></tr>'
  }).join('')
  const v = Draw.validate(here, b.items), fit = $('fit'), n = here.length, seats = v.seats
  fit.className = 'ok' + (seats === n ? '' : ' bad')
  fit.innerHTML = '<i>' + seats + (seats === n ? ' = ' : ' ≠ ') + n + '</i>' + (seats === n ? '자리 수와 학생 수가 맞아요' : seats < n ? '자리가 모자라면 뒤 순서 ' + (n - seats) + '명은 자유 배정이에요' : '남는 자리 ' + (seats - n) + '개는 비워 둬요')
  $('today').textContent = c.name + ' ' + b.name
  $('go').disabled = !v.ok
  $('go-msg').className = v.ok ? '' : 'warn'
  $('go-msg').innerHTML = v.ok ? '종이 울리면 2-2반 문이 열리고<br>급식실 달리기가 시작돼요' : esc(v.errors[0])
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
const splitNames = (t) => t.split('\n').map((s) => s.split('\t')[0].trim()).filter(Boolean).slice(0, 80)
const pasteCount = () => { $('paste-count').textContent = splitNames($('paste-text').value).length + '명' }
function openClass() {
  $('cls-name').value = cur().name; $('paste-text').value = cur().students.join('\n'); pasteCount()
  $('cls-del').hidden = store.classes.length < 2
  $('paste').returnValue = ''; $('paste').showModal(); $('paste-text').focus()
}
$('paste-open').addEventListener('click', openClass)
$('paste-text').addEventListener('input', pasteCount)
$('paste').addEventListener('close', () => {
  const r = $('paste').returnValue, c = cur()
  if (r === 'del') {
    if (!confirm(c.name + '을(를) 지울까요? 명단도 함께 지워져요.')) return
    store.classes = store.classes.filter((x) => x !== c); delete store.secret[c.id]; store.current.cls = store.classes[0].id
  } else if (r === 'ok') {
    c.name = $('cls-name').value.trim().slice(0, 20) || c.name
    c.students = splitNames($('paste-text').value)
  } else return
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
  $('bd-del').hidden = !b || store.bundles.length < 2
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
renderHome()

// 픽셀 학교 종 (시안 그대로)
{ const g = $('bell').getContext('2d'), P = { N: '#3b3f4e', Y: '#ffcf3f', W: '#ffffff', D: '#c9961f' }
  ;['.........NN.........', '........NNNN........', '.......YYYYYY.......', '......YYWYYYYY......', '.....YYWYYYYYYY.....', '.....YYWYYYYYYY.....', '....YYYYYYYYYYYY....', '....YYYYYYYYYYYY....', '...YYYYYYYYYYYYYY...', '...YYYYYYYYYYYYYY...', '..YYYYYYYYYYYYYYYY..', '..DDDDDDDDDDDDDDDD..', '.........NN.........', '........NNNN........', '..W..............W..', '.W................W.', 'W..................W']
    .forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(i, j + 1, 1, 1) } })) }

$('go').addEventListener('click', () => {
  const list = present(), lv = store.secret[cur().id] || {}, runners = list.map((name, i) => ({ id: 's' + i, name }))
  const seed = (Math.random() * 2 ** 32) >>> 0
  const order = Draw.drawOrder(runners.map((r) => r.id), Object.fromEntries(runners.map((r) => [r.id, lv[r.name] || 0])), Draw.rng(seed))
  const script = Draw.buildRaceScript(order, Draw.rng(seed + 1))
  show('race')
  Race.start({
    canvas: $('c'), labels: $('labels'), rankEl: $('rank'), footEl: $('foot'), clockEl: $('clock'), runners, script,
    startAt: +(window.TEST_T || new URLSearchParams(location.search).get('t') || 0),   // 시험용: ?t=20000 이면 20초 지점부터
    onEnd: (ids) => {
      const nameOf = Object.fromEntries(runners.map((r) => [r.id, r.name])), b = bundle()
      show('pick'); fitScale()
      Pick.start({ state: Draw.newPick(ids, b.items), names: nameOf, title: cur().name, bundle: b.name, onDone: (st) => showResult(st, nameOf) })
    }
  })
})
$('mute').addEventListener('click', () => { Race.setMuted(!Race.isMuted()); $('mute').textContent = Race.isMuted() ? '소리 끔' : '소리 켬' })
$('home-btn').addEventListener('click', () => { show('home'); renderHome() })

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
  $('res-sub').textContent = cur().name + ' ' + bundle().name
  show('result')
}
