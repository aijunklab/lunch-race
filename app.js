// 임시 앱: 명단 → 경주 → 순서 목록. 첫 화면·고르기·결과는 이후 단계에서 교체한다.
const $ = (id) => document.getElementById(id)
const SAMPLE = '김하늘 박서준 이도윤 최유나 정민재 강서아 윤지호 장하린 임도현 한예린 오시우 서지안 신유찬 권나은 황준서 안채원 송하준 류소율 전우진 홍다인 고은호 문서윤 양태민 배수아'.split(' ')
const names = () => $('names').value.split('\n').map((s) => s.trim()).filter(Boolean)
const show = (id) => { for (const s of document.querySelectorAll('section')) s.hidden = s.id !== id }

$('names').value = SAMPLE.join('\n')
function count() {
  const n = names().length, lines = $('names').value.split('\n').length
  $('count').textContent = n + '명'
  $('nums').innerHTML = Array.from({ length: Math.max(lines, 30) }, (_, i) => '<li>' + (i + 1) + '</li>').join('')
  $('go').disabled = n === 0
  $('go-msg').className = n ? '' : 'warn'
  $('go-msg').innerHTML = n ? '종이 울리면 2-2반 문이 열리고<br>급식실까지 달리기가 시작돼요' : '명단에 이름을 한 명 이상 적어 주세요'
}
$('names').addEventListener('input', count)
$('names').addEventListener('scroll', () => { $('nums').scrollTop = $('names').scrollTop })
count()
// 줄 노트 높이를 줄 간격의 배수로 맞춰 맨 아래 줄이 반쯤 잘리지 않게
function fitLines() {
  const l = $('lines'); l.style.flex = ''; l.style.height = ''
  const lh = parseFloat(getComputedStyle($('names')).lineHeight), h = l.clientHeight
  l.style.flex = 'none'; l.style.height = Math.floor(h / lh) * lh + 2 + 'px'
}
addEventListener('resize', fitLines); fitLines()

// 픽셀 학교 종
{ const g = $('bellpx').getContext('2d'), P = { N: '#3b3f4e', Y: '#ffcf3f', W: '#fff', D: '#c9961f' }
  ;['.........NN.........', '........NNNN........', '.......YYYYYY.......', '......YYWYYYYY......', '.....YYWYYYYYYY.....', '.....YYWYYYYYYY.....', '....YYYYYYYYYYYY....', '....YYYYYYYYYYYY....', '...YYYYYYYYYYYYYY...', '...YYYYYYYYYYYYYY...', '..YYYYYYYYYYYYYYYY..', '..DDDDDDDDDDDDDDDD..', '.........NN.........', '........NNNN........', '..W..............W..', '.W................W.', 'W..................W']
    .forEach((r, j) => [...r].forEach((ch, i) => { if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(i, j, 1, 1) } })) }

$('go').addEventListener('click', () => {
  const list = names(), runners = list.map((name, i) => ({ id: 's' + i, name }))
  const seed = (Math.random() * 2 ** 32) >>> 0
  const order = Draw.drawOrder(runners.map((r) => r.id), {}, Draw.rng(seed))
  const script = Draw.buildRaceScript(order, Draw.rng(seed + 1))
  show('race')
  Race.start({
    canvas: $('c'), labels: $('labels'), rankEl: $('rank'), footEl: $('foot'), clockEl: $('clock'), runners, script,
    startAt: +(window.TEST_T || new URLSearchParams(location.search).get('t') || 0),   // 시험용: ?t=20000 이면 20초 지점부터
    onEnd: (ids) => {
      const nameOf = Object.fromEntries(runners.map((r) => [r.id, r.name]))
      // 식권 모양 번호표: 인원에 맞춰 열 수와 칸 높이를 정한다
      const n = ids.length, cols = n <= 8 ? 2 : n <= 18 ? 3 : n <= 32 ? 4 : 5, rows = Math.ceil(n / cols)
      const el = $('order'); el.innerHTML = ''
      el.style.setProperty('--cols', cols); el.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)'
      el.style.setProperty('--h', 'calc(' + (480 / rows) + ' * var(--u))')
      ids.forEach((id, k) => {
        const li = document.createElement('li'), num = document.createElement('span'), nm = document.createElement('b')
        num.textContent = k + 1; nm.textContent = nameOf[id]; if (k < 3) li.className = 'top'
        li.append(num, nm); el.append(li)
      })
      $('res-sub').textContent = n + '명 줄 선 순서대로 역할을 골라요'
      show('result')
    }
  })
})
$('mute').addEventListener('click', () => { Race.setMuted(!Race.isMuted()); $('mute').textContent = Race.isMuted() ? '소리 끔' : '소리 켬' })
$('home-btn').addEventListener('click', () => show('home'))
