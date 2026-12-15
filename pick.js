// 배식대 고르기 화면 — 그림과 아이콘은 docs/mockups/pick.html 시안 그대로.
const Pick = (() => {
  const SPR = {
    board: ['GGGGGGGGGGGG', 'GWWGGGGGGGGG', 'GGGWWWGGGGGG', 'GGGGGGGWWGGG', 'GGGGGGGGGGGG', 'NNNNNNNNNNNN', '.....YY.....', '....YYYY....'],
    bin: ['..NNNNNNNN..', '.NNNNNNNNNN.', '..BBBBBBBB..', '..BWBBBBWB..', '..BBBWWBBB..', '..BBWBBWBB..', '..BBBBBBBB..', '..BBBBBBBB..', '...BBBBBB...'],
    milk: ['....WW....', '...WWWW...', '..WWWWWW..', '..BBBBBB..', '..BWWWWB..', '..BWBBWB..', '..BWWWWB..', '..BBBBBB..', '..WWWWWW..'],
    book: ['.RRRRRRRR.', '.RWWWWWWR.', '.RWNNNNWR.', '.RWWWWWWR.', '.RWNNNWWR.', '.RWWWWWWR.', '.RRRRRRRR.'],
    window: ['NNNNNNNNNN', 'NBBBBNBBBN', 'NBWBBNBBBN', 'NBBBBNBBBN', 'NNNNNNNNNN', 'NBBBBNBBBN', 'NBBBWNBBBN', 'NNNNNNNNNN'],
    plant: ['...G.G....', '..GGGGG...', '.GGGGGGG..', '..GGGGG...', '....N.....', '..RRRRR...', '..RRRRR...', '...RRR....'],
    broom: ['......NN', '.....NN.', '....NN..', '...NN...', '.YYYY...', 'YYYYY...', 'YYYY....'],
    bulb: ['...YYYY...', '..YYWYYY..', '..YYYYYY..', '..YYYYYY..', '...YYYY...', '....NN....', '....NN....'],
    pc: ['NNNNNNNNNN', 'NBBBBBBBBN', 'NBWBBBBBBN', 'NBBBBBBBBN', 'NNNNNNNNNN', '....NN....', '..NNNNNN..'],
    mail: ['WWWWWWWWWW', 'WNWWWWWWNW', 'WWNWWWWNWW', 'WWWNWWNWWW', 'WWWWNNWWWW', 'WWWWWWWWWW'],
    shoe: ['NNNNNNNNNN', 'NRRNBBNRRN', 'NNNNNNNNNN', 'NBBNRRNBBN', 'NNNNNNNNNN'],
    bell: ['....YY....', '...YYYY...', '..YYYYYY..', '..YYYYYY..', '.YYYYYYYY.', '.YYYYYYYY.', '....NN....'],
    star: ['....YY....', '...YYYY...', 'YYYYYYYYYY', '.YYYWYYYY.', '..YYYYYY..', '..YYYYYY..', '.YYY..YYY.', '.YY....YY.'],
    mic: ['...NNNN...', '..NWNNNN..', '..NNNNNN..', '..NNNNNN..', '...NNNN...', '.N..NN..N.', '..N.NN.N..', '...NNNN...', '....NN....', '..NNNNNN..'],
    map: ['YYYGGGBBBB', 'YYYGGGBBBB', 'YRYGGGBBBB', 'YYYGRGBBBB', 'YYYGGGBWBB', 'YYYGGGBBBB', 'YYYGGGBBBB'],
    flag: ['NRRRRRR...', 'NRRRRRRRR.', 'NRWWRRRRR.', 'NRRRRRRRR.', 'NRRRRR....', 'N.........', 'N.........', 'N.........', 'NN........'],
    ball: ['...NNNN...', '..NWWWWN..', '.NWWNNWWN.', 'NWWNNNNWWN', 'NWWNNNNWWN', 'NWWWNNWWWN', '.NWWWWWWN.', '..NWWWWN..', '...NNNN...'],
    trophy: ['YYYYYYYYYY', 'Y.YYWYYY.Y', 'Y.YYWYYY.Y', '.YYYYYYYY.', '..YYYYYY..', '....YY....', '....YY....', '...YYYY...', '..NNNNNN..'],
    pen: ['.......NN.', '......NBBN', '.....NBBN.', '....NBBN..', '...NBBN...', '..NBBN....', '.YYBN.....', '.YYN......', 'N.........'],
    note: ['...NNNNNNN', '...NNNNNNN', '...N.....N', '...N.....N', '...N.....N', '.NNN...NNN', 'NNNN..NNNN', 'NNNN..NNNN', '.NN....NN.'],
    heart: ['.RRR..RRR.', 'RWWRRRRRRR', 'RWRRRRRRRR', 'RRRRRRRRRR', '.RRRRRRRR.', '..RRRRRR..', '...RRRR...', '....RR....'],
    clock: ['...NNNN...', '..NWWWWN..', '.NWWWNWWN.', 'NWWWWNWWWN', 'NWWWWNWWWN', 'NWWWWNNNWN', 'NWWWWWWWWN', '.NWWWWWWN.', '..NWWWWN..', '...NNNN...']
  }
  const PAL = { G: '#2f5a45', W: '#ffffff', N: '#3b3f4e', Y: '#ffcf3f', B: '#3d7bff', R: '#d63b3b' }
  function icon(cv, rows) {
    const g = cv.getContext('2d'), w = Math.max(...rows.map((r) => r.length)), h = rows.length
    cv.width = 13; cv.height = 11; const ox = Math.floor((13 - w) / 2), oy = Math.floor((11 - h) / 2)
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(ox + i, oy + j, 1, 1) } }))
  }
  // 반찬통 색: 시안의 반찬 색을 돌려 쓴다
  const COLORS = ['#fff6d6', '#cfe8b4', '#fff1b0', '#ffd2b8', '#cfe3ff', '#d9f0c4', '#f6d79a', '#fff1b0', '#d6dcff', '#f2e6d8', '#ffd2c4', '#ffe6a6']
  const $ = (id) => document.getElementById(id)
  const esc = Draw.esc

  function drawKid(cv, hair) {   // 식판 든 아이 (시안의 윤지호 그림)
    const g = cv.getContext('2d'), put = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1) }
    g.clearRect(0, 0, cv.width, cv.height)
    const rows = ['...HHHH...', '..HHHHHH..', '..HSSSSH..', '..SKSSKS..', '...SSSS...', '..TTRRTT..', '.STTTTTTS.', '..TTTTTT..', '...A..A...', '...A..A...', '..BB..BB..']
    rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = { H: hair, S: '#f3cfaa', K: '#1b1b20', T: '#fff', R: '#d63b3b', A: '#2c3550', B: '#1b1b20' }[ch]; if (c) put(i + 2, j + 4, c) }))
    for (let i = 0; i < 12; i++) { put(i + 1, 10, '#c9d0d8'); put(i + 1, 11, '#c9d0d8'); put(i + 1, 12, '#8f99a5') }
    put(3, 10, '#fff'); put(4, 10, '#fff'); put(6, 10, '#e8873a'); put(7, 10, '#e8873a'); put(9, 10, '#d6452f')
    put(6, 1, '#ffcf3f'); put(7, 0, '#ffcf3f'); put(8, 1, '#ffcf3f')
  }
  const HAIR = ['#2b1d16', '#3a2a20', '#1d1d24', '#5a3a26', '#6b4a32']

  // state: Draw.newPick 결과, names: {id: 이름}, title: '2반', bundle: '1인 1역', onChange(state), onDone(state)
  function start({ state, names, title, bundle, onChange, onDone, lastOf = {} }) {
    let st = state, lastGot = -1
    $('pk-title').firstChild.textContent = title + ' 역할 고르기'
    $('pk-sub').textContent = '오늘 묶음 ' + bundle
    const cols = 6, rows = Math.max(2, Math.ceil(st.items.length / cols))
    const counter = $('pk-counter')
    counter.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
    counter.style.setProperty('--fs', (rows > 2 ? 14 : 16) + 'px')
    counter.innerHTML = st.items.map((it, i) => '<button class="dish" data-i="' + i + '"><div class="in" style="--c:' + COLORS[i % COLORS.length] + '"><canvas' + (rows > 2 ? ' style="width:48px;height:40px"' : '') + '></canvas><b>' + esc(it.name) + '</b><div class="tags"></div><span class="left"></span></div></button>').join('')
    ;[...counter.children].forEach((d, i) => icon(d.querySelector('canvas'), SPR[st.items[i].icon] || SPR.bell))
    $('pk-line').style.setProperty('--n', st.order.length)

    function render() {
      const id = Draw.current(st), k = st.cursor, n = st.order.length, free = Draw.skipped(st)
      $('pk-cnt').innerHTML = (id ? k + 1 : n) + '<small>/ ' + n + '번째</small>'
      $('pk-now').classList.toggle('end', !id)
      if (id) {
        drawKid($('pk-me'), HAIR[k % HAIR.length])
        $('pk-who').textContent = '급식 줄 ' + (k + 1) + '번'
        $('pk-name').textContent = names[id]
        $('pk-say').textContent = '무엇을 할지 말해 주세요'
        $('pk-last').innerHTML = lastOf[names[id]] ? '지난번<b>' + esc(lastOf[names[id]]) + '</b>' : ''
        const nx = st.order.slice(k + 1, k + 3)
        $('pk-next').innerHTML = nx.length ? '다음 차례<br>' + nx.map((x, j) => '<b>' + (k + 2 + j) + ' ' + esc(names[x]) + '</b>').join('<br>') : '마지막 차례예요'
      } else {
        $('pk-who').textContent = free.length ? '자리가 다 찼어요' : '모두 골랐어요'
        $('pk-name').textContent = free.length ? '자유 배정 ' + free.length + '명' : '고르기 끝!'
        $('pk-say').textContent = free.length ? '남은 학생은 결과 화면에서 선생님이 정해요' : '결과 보기를 눌러 주세요'
        $('pk-next').innerHTML = ''; $('pk-last').textContent = ''
      }
      ;[...counter.children].forEach((d, i) => {
        const left = Draw.left(st, i), who = st.order.filter((x) => st.picks[x] === i)
        d.classList.toggle('gone', left <= 0); d.disabled = left <= 0 || !id
        d.querySelector('.tags').innerHTML = who.map((x) => '<i>' + esc(names[x]) + '</i>').join('')
        const l = d.querySelector('.left'); l.hidden = left <= 0; l.textContent = left + '자리 남음'
        d.setAttribute('aria-label', st.items[i].name + ' ' + (left > 0 ? left + '자리 남음' : '마감'))
        if (i === lastGot) { d.classList.remove('got'); void d.offsetWidth; d.classList.add('got') }
      })
      lastGot = -1
      $('pk-line').innerHTML = st.order.map((x, j) => {
        const p = st.picks[x], isFree = free.includes(x)
        const cls = p != null ? 'done' : x === id ? 'now' : isFree ? 'free' : ''
        return '<li class="' + cls + '"><span>' + (j + 1) + '</span>' + esc(names[x]) + '<em>' + (p != null ? esc(st.items[p].name) + ((st.random || []).includes(x) ? '<i>랜덤</i>' : '') : x === id ? '고르는 중' : isFree ? '자유 배정' : '') + '</em></li>'
      }).join('')
      const doneN = Object.keys(st.picks).length
      $('pk-foot').innerHTML = '<b>' + doneN + '명</b> 골랐고 <b>' + (n - doneN - free.length) + '명</b> 남았어요'
      $('pk-undo').disabled = st.cursor === 0 || rolling
      $('pk-rnd').hidden = !id; $('pk-rnd').disabled = rolling
      $('pk-rest').hidden = !id; $('pk-rest').disabled = rolling
      $('pk-done').hidden = !!id
    }
    // 이 아이 랜덤: 반찬통이 잠깐 번갈아 반짝이다가 한 곳에 멈춘다
    let rolling = false
    $('pk-rnd').onclick = () => {
      if (rolling || Draw.current(st) == null) return
      const next = Draw.chooseRandom(st), land = next.picks[Draw.current(st)]
      const open = [...counter.children].map((d, i) => i).filter((i) => Draw.left(st, i) > 0)
      const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
      rolling = true; render()
      // 12번 반짝이고 마지막 반짝임이 정해진 칸에 오도록 시작 칸을 맞춘다 (약 1초)
      const steps = quiet ? 0 : 12, L = open.length, off = ((open.indexOf(land) - (steps - 1)) % L + L) % L
      let k = 0
      const tick = () => {
        for (const d of counter.children) d.classList.remove('hot')
        if (k < steps) { counter.children[open[(k + off) % L]].classList.add('hot'); k++; return setTimeout(tick, k === steps ? 260 : 45 + k * 7) }
        rolling = false; st = next; lastGot = land; render(); onChange && onChange(st)
      }
      tick()
    }
    $('pk-rest').onclick = () => {
      if (rolling || Draw.current(st) == null) return
      const n = st.order.length - st.cursor
      if (!confirm('남은 ' + n + '명을 모두 랜덤으로 정할까요? 되돌리기로 한 명씩 되돌릴 수 있어요.')) return
      st = Draw.randomRest(st); render(); onChange && onChange(st)
    }
    counter.onclick = (e) => {
      if (rolling) return
      const d = e.target.closest('.dish'); if (!d || d.disabled) return
      const next = Draw.choose(st, +d.dataset.i); if (next === st) return
      st = next; lastGot = +d.dataset.i; render(); onChange && onChange(st)
    }
    $('pk-undo').onclick = () => { st = Draw.undo(st); render(); onChange && onChange(st) }
    $('pk-done').onclick = () => onDone && onDone(st)
    render()
  }
  return { start, SPR, icon }
})()
