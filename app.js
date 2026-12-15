// 임시 앱: 명단 → 경주 → 순서 목록. 첫 화면·고르기·결과는 이후 단계에서 교체한다.
const $ = (id) => document.getElementById(id)
const SAMPLE = '김하늘 박서준 이도윤 최유나 정민재 강서아 윤지호 장하린 임도현 한예린 오시우 서지안 신유찬 권나은 황준서 안채원 송하준 류소율 전우진 홍다인 고은호 문서윤 양태민 배수아'.split(' ')
const names = () => $('names').value.split('\n').map((s) => s.trim()).filter(Boolean)
const show = (id) => { for (const s of document.querySelectorAll('section')) s.hidden = s.id !== id }

$('names').value = SAMPLE.join('\n')
const count = () => { const n = names().length; $('count').textContent = n + '명'; $('go').disabled = n === 0 }
$('names').addEventListener('input', count); count()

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
      $('order').innerHTML = ''
      $('order').style.gridTemplateRows = 'repeat(' + Math.ceil(ids.length / 4) + ', 1fr)'
      ids.forEach((id, k) => { const li = document.createElement('li'), b = document.createElement('span'); b.textContent = k + 1; li.append(b, nameOf[id]); $('order').append(li) })
      show('result')
    }
  })
})
$('mute').addEventListener('click', () => { Race.setMuted(!Race.isMuted()); $('mute').textContent = Race.isMuted() ? '소리 끔' : '소리 켬' })
$('home-btn').addEventListener('click', () => show('home'))
