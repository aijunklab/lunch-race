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

  return { rng, drawOrder }
})()
if (typeof module !== 'undefined') module.exports = Draw
