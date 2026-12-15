# 역할 드래프트 "급식실 달리기" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 급식실 달리기 경주로 순서를 정하고, 그 순서대로 배식대에서 역할을 고르는 교탁 TV용 웹 도구를 만든다.

**Architecture:** 자리 드래프트(`../자리바꾸기`)와 같은 구조로 간다.
- `draw.js`: DOM 없는 순수 로직이다. 추첨, 경주 대본, 고르기 상태, 저장 데이터 검증을 맡는다. node 테스트와 브라우저에서 함께 쓴다.
- `race.js`: 캔버스에 경주를 그린다.
- `app.js`: 화면 전환과 UI를 맡는다.
- `index.html`: 화면 4개(첫 화면, 경주, 고르기, 결과)를 담고 `hidden`으로 바꾼다.

**Tech Stack:** 순수 HTML/CSS/JS, Canvas 2D, localStorage. 테스트는 `node draw.test.js`(assert)로 한다.

**Spec:** `docs/superpowers/specs/2026-12-15-role-draft-design.md` / 시안: `docs/mockups/home.html`, `race.html`, `pick.html`

## Global Constraints

- 시안의 그림, 색, 글꼴, 배치를 그대로 옮긴다. 다시 디자인하지 않는다.
  - 경주는 `race.html`의 캔버스 400×225 픽셀 좌표계와 그리기 코드를 그대로 쓴다.
- 글꼴은 Black Han Sans(제목), DotGothic16(숫자·이름표), Pretendard(본문)이다.
- 학생 데이터는 localStorage에만 둔다. 외부 전송은 없다.
- 비밀 가산점은 경주, 고르기, 결과, 인쇄 어디에도 드러나면 안 된다.
- 기본 추첨은 완전 무작위다(모든 가중치 1). 가산점은 0~3단계이고 가중치는 1+단계, 가중 비복원 추첨이다.
- 경주는 마지막 학생이 줄에 서야 끝난다. 연출은 느리게 하고 기본 길이는 약 40초다.
- 결과 화면에 "다시 하기" 버튼은 없다.
- 결석은 그날만 적용한다. 날짜가 바뀌면 무효다.
- 경주 한 번에 묶음 하나만 고른다.
- 화면 문구에 쉼표를 많이 쓰지 않는다. 예시 이름은 가짜다.

## Review Focus

1. **학생 수가 24명이 아닐 때 (5명, 35명):** 경주 캐릭터, 이름표, 순위판이 깨지지 않아야 한다. 순위판은 줄 높이가 줄어든다. → Task 3 테스트
2. **한글 이름에 `<`, `&`, 따옴표가 섞였을 때:** innerHTML에 그대로 들어가지 않아야 한다(escape). → Task 4 테스트
3. **localStorage 값이 깨졌을 때:** 앱이 멈추지 않고 기본값으로 시작해야 한다. → Task 5 테스트
4. **고르기 도중 새로고침:** 같은 순서와 이미 고른 내용으로 이어져야 한다. → Task 6 테스트
5. **자리 수가 학생 수보다 적을 때:** 자리가 없는 학생은 고르기에서 건너뛰고 결과에 "자유 배정"으로 남는다. → Task 4 테스트

---

### Task 0: 저장소와 뼈대

**Files:**
- Create: `.gitignore`(`.superpowers/`), `index.html`, `style.css`, `draw.js`, `draw.test.js`, `race.js`, `app.js`

- [ ] `git init`을 하고 위 파일을 빈 뼈대로 만든다.
  - `index.html`은 글꼴 링크(시안과 같은 CDN)와 `<section id="home|race|pick|result" hidden>` 4개를 담는다.
  - 스크립트는 `draw.js`, `race.js`, `app.js` 순서로 불러온다.
  - `draw.js`는 `const Draw = (() => { ... return {...} })(); if (typeof module !== 'undefined') module.exports = Draw;` 형태로 만든다.
- [ ] `node draw.test.js`가 아무 테스트 없이 통과하는지 확인한다.
- [ ] Commit: `chore: 역할 드래프트 뼈대`

### Task 1: 순서 추첨

**Interfaces:**
- Produces: `Draw.drawOrder(ids: string[], weights: {[id]: 0..3}, rng = Math.random) → string[]`

- [ ] **실패 테스트:**
  - 결과는 같은 원소의 순열이다.
  - 가중치가 없을 때 2만 번 돌리면 각 학생이 1등 하는 비율이 1/n±0.02 안이다.
  - `{a:3}`이고 나머지가 0이면, 학생 4명일 때 a의 1등 비율이 4/7±0.03 안이다.
  - 3이 넘는 값은 3으로, 음수와 NaN은 0으로 취급한다.
- [ ] 테스트를 돌려 FAIL을 확인한다.
- [ ] 구현: 가중 비복원 추첨이다. 남은 학생 중 (1+단계) 비례로 하나씩 뽑는다.
- [ ] 테스트를 돌려 PASS를 확인한다. Commit: `feat: 가중 순서 추첨`

### Task 2: 경주 대본

결과는 미리 정해 두고, 연출은 그 결과에 맞춰 만든다.

**Interfaces:**
- Consumes: `drawOrder` 결과
- Produces:
  - `Draw.ROUTE`: 구간 배열이다. 각 구간은 `{name, from:[x,y], to:[x,y]}`이고, 이름은 '교실 탈출 중', '2층 복도', '걷기 구간', '계단', '1층 복도', '손 씻는 중'이다. 좌표는 시안 `race.html`의 2-2반 문 → 2층 복도 → 계단 → 1층 복도 → 세면대 → 급식실 줄 순서 경로이고, 400×225 좌표계다.
  - `Draw.buildRaceScript(order, rng, duration = 40000) → [{id, finishAt, keys:[{t, p}], events:[{t, type:'slip'|'walk'|'wash'}]}]`. `p`는 경로 진행률 0~1이다.
  - `Draw.progressAt(runner, t) → p`
  - `Draw.rankAt(script, t) → [{id, p, where}]`. 줄에 선 학생이 위에 오고, 나머지는 p 내림차순이다.

- [ ] **실패 테스트:**
  - `finishAt`은 order 순서대로 엄격히 커진다.
  - 마지막 `finishAt`은 duration 이하이고, duration의 0.9배 이상이다.
  - 모든 runner에서 `progressAt`은 시간에 따라 줄지 않는다.
  - `t = finishAt`일 때 p는 1이고, 그 전에는 1 미만이다.
  - 학생 5명, 24명, 35명 모두 위 조건이 성립한다.
  - 전체 이벤트 중 slip이 1개 이상 있다(학생 6명 이상일 때).
  - `rankAt(script, duration)`은 order와 같은 순서다.
  - 중간 시각에 순위가 한 번 이상 바뀐다(역전이 생긴다).
- [ ] 테스트를 돌려 FAIL을 확인한다.
- [ ] 구현:
  - 각 runner에 기본 속도 곡선을 주고, 무작위 이벤트로 일시 감속이나 정지를 넣는다.
  - 마지막에 시간 축을 runner마다 다시 맞춰서 `finishAt`이 정해진 순서와 간격을 갖게 한다. 간격은 앞쪽이 짧고 뒤쪽이 길다. 꼴찌 직전에는 약간 뜸을 둔다.
  - slip은 '1층 복도' 젖은 바닥 구간에, walk는 '걷기 구간'에, wash는 모든 runner가 '손 씻는 중'에서 짧게 한다.
- [ ] 테스트를 돌려 PASS를 확인한다. Commit: `feat: 경주 대본 생성`

### Task 3: 경주 화면 (첫 시험판)

이 Task가 끝나면 사용자에게 보여 준다. 교실 시험이 가능한 첫 결과물이다.

**Files:**
- `race.js`: `Race.start(canvas, rankEl, script, names, onEnd)`, `Race.stop()`
- `app.js`
- `style.css`

**Interfaces:**
- Consumes: `buildRaceScript`, `rankAt`, `ROUTE`

- [ ] `race.js`를 만든다.
  - `docs/mockups/race.html`의 배경 그리기(교실, 복도, 계단, 급식실, 배식대, 조리사님, 세면대, 젖은 바닥, 선생님) 코드를 `drawMap(g)`로 옮긴다.
  - `kid`, `fallen`, `teacher` 스프라이트도 그대로 옮긴다.
- [ ] 매 프레임 `progressAt`으로 위치를 구한다.
  - 도착한 학생은 급식실 줄 자리(`qpos`를 n명에 맞게 세로 2열로 늘린다)에 식판을 들고 선다.
  - 이벤트 중에는 slip이면 `fallen`과 "으악!", walk면 느린 걸음, wash면 거품을 그린다.
  - 이름표와 말풍선은 HTML 오버레이로 그리고, 앞서가는 학생 이름표가 위에 오게 한다.
  - `requestAnimationFrame`을 쓴다. `prefers-reduced-motion`이면 속도선과 흔들림을 뺀다.
- [ ] 순위판은 `rankAt`으로 200ms마다 다시 그린다. 시안 클래스(`.rank li.in`, ▲▼)를 그대로 쓴다.
  - ▲▼는 1초 전 순위와 비교해 3초 동안 표시한다.
  - 줄 높이는 `flex:1`이라 n명에 맞춰 줄어든다.
- [ ] 끝 연출:
  - 마지막 학생이 도착하면 "마지막 주자 도착!" 말풍선을 2초 띄운 뒤 `onEnd(order)`를 부른다.
  - 효과음은 Web Audio로 직접 만든 삑 소리다(시작 종, 넘어짐, 도착). 음소거 버튼을 둔다.
- [ ] 임시 `app.js`:
  - 첫 화면에 textarea(명단) 하나와 "종 울리기" 버튼만 둔다.
  - 버튼을 누르면 경주가 시작되고, 끝나면 결과 순서를 목록으로 보여 준다. 이 임시 화면은 Task 5에서 교체한다.
- [ ] 검증:
  - 5명, 24명, 35명으로 브라우저에서 끝까지 돌린다.
  - 스크린샷 도구(`ai-junklab-site/tools/shoot.cjs`)로 중간 프레임을 찍어 이름표 겹침, 줄 넘침, 순위판 잘림이 없는지 본다.
- [ ] Commit: `feat: 급식실 달리기 경주 화면`

### Task 4: 고르기

**Interfaces:**
- Produces:
  - `Draw.newPick(order, items) → state`. state는 `{order, items:[{name, icon, seats}], picks:{id:itemIndex}, cursor, skipped:[id]}`이다.
  - `Draw.choose(state, itemIndex) → state`. 불변으로 새 객체를 돌려준다.
  - `Draw.undo(state) → state`
  - `Draw.left(state, itemIndex) → number`
  - `Draw.current(state) → id|null`
  - `Draw.esc(str) → string`

- [ ] **실패 테스트:**
  - 고르면 cursor가 다음으로 간다.
  - 자리가 0인 항목을 고르면 상태가 변하지 않는다.
  - undo를 하면 직전 선택이 지워지고 cursor가 돌아간다.
  - 남은 자리 합이 0이 되면 남은 학생은 모두 `skipped`(자유 배정)로 가고 `current`는 null이 된다.
  - `esc('<b>&"')`는 `'&lt;b&gt;&amp;&quot;'`이다.
- [ ] 테스트를 돌려 FAIL을 확인한다. 구현한다. PASS를 확인한다.
- [ ] `#pick` 화면을 `docs/mockups/pick.html` 그대로 만든다.
  - 반찬통을 누르면 `choose`가 실행되고, 반찬통 위로 식판이 담기는 0.4초 연출이 나온다.
  - "되돌리기" 버튼을 둔다.
  - 아이콘은 시안의 12개 스프라이트를 쓴다. 키가 없으면 'bell'을 쓴다.
  - 항목이 12개보다 많으면 6열 그리드에서 줄이 늘어난다.
  - 모든 이름은 `esc`를 거친다.
- [ ] Commit: `feat: 배식대 고르기 화면`

### Task 5: 첫 화면과 저장

**Interfaces:**
- Produces:
  - `Draw.loadAll(raw:string|null) → {classes:[{id, name, students:[name]}], bundles:[{id, name, items:[{name, seats, icon}]}], secret:{[classId]:{[name]:0..3}}, absent:{date, names:[]}, current, history:[], progress}`. 깨진 값은 버리고 기본값을 채운다.
  - `Draw.validate(students, items) → {ok, errors:[], seats, count}`. 같은 이름, 빈 항목 이름, 자리 0, 학생 0명을 막는다.
- 저장 키는 하나다: `roleDraft.v1`.

- [ ] **실패 테스트:**
  - `loadAll('garbage')`, `loadAll(null)`, 필드 타입이 틀린 JSON에서도 기본 구조를 돌려준다.
  - 기본 묶음은 1인 1역 예시 하나다.
  - `absent.date`가 오늘이 아니면 결석이 비어 있다.
  - `validate`가 위 오류를 하나씩 잡는다.
- [ ] 테스트를 돌려 FAIL을 확인한다. 구현한다. PASS를 확인한다.
- [ ] `#home`을 `docs/mockups/home.html`대로 만든다.
  - 반 탭을 둔다(추가, 이름 바꾸기, 삭제).
  - 명단 붙여넣기는 한 줄에 한 명이다.
  - 이름을 누르면 오늘 결석이 토글된다(흐리게 표시).
  - 식단표 묶음은 선택, 추가, 편집(항목 이름, 자리 수, 아이콘 선택), 삭제가 된다.
  - 자리 수와 학생 수 비교 줄을 둔다. 다르면 빨강으로 "자리가 모자라면 뒤 순서 N명은 자유 배정" 또는 "남는 자리 N개는 비워 둬요"를 띄운다.
  - `validate`가 통과하지 않으면 종 버튼을 막고 오류 문구를 보여 준다.
- [ ] 톱니바퀴를 누르면 비밀 설정 대화상자가 열린다.
  - 학생별 0~3 단계 버튼이 있다.
  - 대화상자를 닫으면 화면 어디에도 흔적이 없다.
- [ ] Task 3의 임시 첫 화면을 지우고, 종을 누르면 `drawOrder`, `buildRaceScript`, 경주, 고르기 순서로 이어지게 연결한다.
- [ ] Commit: `feat: 첫 화면 명단·묶음·비밀 설정`

### Task 6: 결과, 지난 결과, 이어하기

**Interfaces:**
- Produces:
  - `Draw.saveProgress(store, phase, data)` / `progress`는 `{phase:'race'|'pick', order, script seed, pickState}`이다.
  - `Draw.addHistory(store, entry)`는 반과 묶음별 최근 10개를 보관한다.

- [ ] **실패 테스트:**
  - 같은 seed로 만든 `buildRaceScript`는 같은 결과를 낸다. 이를 위해 rng는 seed 기반 함수(mulberry32)로 만든다.
  - `progress`를 저장하고 `loadAll`로 불러오면 같은 `pickState`가 나온다.
  - history는 반과 묶음별로 10개를 넘으면 오래된 것부터 지운다.
- [ ] 테스트를 돌려 FAIL을 확인한다. 구현한다. PASS를 확인한다.
- [ ] `#result`를 같은 급식실 분위기로 만든다(칠판 제목, 식판 모양 표).
  - 보기는 순서별과 항목별 두 가지다.
  - 자유 배정과 결석 학생 칸을 둔다. 학생을 누르고 항목을 누르면 지정된다. 마감된 항목에도 넣을 수 있다.
  - 인쇄용 A4 `@media print`를 둔다.
  - "첫 화면으로" 버튼만 두고 "다시 하기"는 없다.
- [ ] 첫 화면에 "지난 결과" 목록을 둔다.
- [ ] 이어하기:
  - 앱을 열 때 `progress`가 있으면 "하던 것 이어하기 / 처음으로"를 묻는다.
  - 경주는 seed로 다시 재생하고, 고르기는 저장된 상태로 복원한다.
- [ ] 검증:
  - 고르기 도중 새로고침해서 이어지는지 확인한다.
  - 인쇄 미리보기에 가산점 흔적이 없는지 확인한다.
- [ ] Commit: `feat: 결과·지난 결과·이어하기`

---

배포(GitHub Pages 저장소 생성과 push)와 ai.junklab 사이트 등록은 이 계획에 넣지 않는다. 그때마다 사용자 확인을 받고 따로 진행한다.
