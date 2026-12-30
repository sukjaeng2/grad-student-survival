import './ui/style.css'
import {
  stats,
  weapons,
  perks,
  recipes,
  bosses,
  job,
  jobs,
  difficulties,
  starters,
  journals,
  reviewsAt,
  bossRounds,
} from './data/catalog'
import { enemies, events, relics, rules, promotionLines, bossIntros, type Effect } from './data/contentDb'
import {
  newRun,
  type Run,
  type Offer,
  statKeys,
  shopOpen,
  bossIndex,
  maxHP,
  healCost,
  heal,
  canFuse,
  fuse,
  weapon,
  pick,
  roll,
  take,
  advance,
  stock,
  buyOffer,
  offerCost,
  buyRelic,
  relicCost,
  reroll,
  rerollCost,
  valid,
  eventEffect,
  cap,
  discount,
} from './engine/run'
import { checkpoint, read, write, initMeta, reward } from './engine/save'
import { Battle } from './engine/battle'
import { character, icon } from './render/pixelSprites'
import { enemySprite } from './render/lab'
import { titleScene } from './render/studio'
import { Arena } from './render/arena'
import { audio } from './audio/synth'
import { Feedback, changeText } from './ui/feedback'
import { Updates } from './ui/update'
import { certificate } from './ui/certificate'

declare const __BUILD__: string
const el = (id: string) => document.getElementById(id)!
const root = el('root'),
  modal = el('modal'),
  stage = el('stage')
const canvas = el('scene') as HTMLCanvasElement
const ctx = canvas.getContext('2d')!
const meta = read('meta', initMeta())
const prefs = read('prefs', {
  mute: false,
  volume: 0.3,
  music: true,
  range: true,
  reduced: false,
  numbers: true,
})
Object.assign(audio, prefs)
const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const images = new WeakMap<HTMLCanvasElement, string>()
function img(c: HTMLCanvasElement, size: number) {
  if (!images.has(c)) images.set(c, c.toDataURL())
  return `<img src="${images.get(c)}" width="${size}" height="${size}" alt="">`
}
const ico = (id: number, c = '#ffce74', s = 30) => img(icon(id, c), s)
const gun = (i: number, s = 36) => ico(i + 5, weapons[i][2], s)
const btn = (a: string, label: string, id = 0, cl = '', disabled = false, title = '') =>
  `<button data-act="${a}" data-id="${id}" class="${cl}" ${disabled ? 'disabled' : ''} title="${esc(title)}">${label}</button>`
const selected = (on: boolean) => (on ? 'selected' : '')
const tools = () =>
  `<div class="tools">${btn('sound', prefs.mute ? '음소거' : '소리 켬', 0, 'tool')}${btn('settings', '설정', 0, 'tool')}</div>`
const titleBar = (name: string, back = 'home') =>
  `<div class="head">${btn(back, '‹ 돌아가기')}<h2>${name}</h2>${tools()}</div>`
const money = (n: number) => `<em>${n} G</em>`
const head = (k: string, h: string, p = '') =>
  `<header><b>${k}</b><h2>${h}</h2>${p ? `<p>${p}</p>` : ''}</header>`
const close = () => btn('close', '×', 0, 'x', false, '닫기')
const foot = (html: string) => `<footer>${html}</footer>`
const frame = (s: string, extra = '') => `<section class="panel ${extra}">${s}</section>`
const metaItems = [6, 7, 12, 13, 20, 21]
const metaCost = [8, 12, 15, 20, 12, 20]
let screen = 'title',
  overlay = '',
  tab = 0,
  speed = 1,
  form = { name: '김연구', female: true, difficulty: 0 }
let labs: number[] = [],
  chosen: number[] = [],
  redraws = 1
let game: Run | null = null,
  b: Battle | null = null,
  view: Arena | null = null,
  feedback: Feedback | null = null
let market: number[] = [],
  offers: Offer[] = [],
  eventId = 0,
  result = '',
  points = 0,
  card: HTMLCanvasElement | undefined
let qaMode = '',
  frozen = false,
  acc = 0,
  settle = 0,
  prev = performance.now(),
  lastStamp = 0
const updates = new Updates(__BUILD__, () => screen === 'title' && !game && !overlay, refreshSettings)
function refreshSettings() {
  const status = el('updateStatus')
  if (status) {
    status.textContent = updates.status
    const toggle = el('autoUpdate') as HTMLInputElement
    toggle.checked = updates.enabled
    if (location.protocol === 'file:') {
      toggle.disabled = true
      modal.querySelector<HTMLButtonElement>('[data-act=check]')!.disabled = true
    }
  }
}
function notice(text: string) {
  const n = el('notice')
  n.textContent = text
  n.getAnimations().forEach((a) => a.cancel())
  n.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 2300 })
}
function save(id: string, data: unknown) {
  if (!qaMode && !write(id, data)) notice('이 브라우저에서 기록을 저장할 수 없습니다.')
}
function commit() {
  Object.assign(audio, prefs)
  audio.apply()
  save('prefs', prefs)
}
function switchTo(s: string) {
  screen = s
  overlay = ''
  document.activeElement instanceof HTMLElement && document.activeElement.blur()
  el('stamp').replaceChildren()
  el('notice')
    .getAnimations()
    .forEach((a) => a.cancel())
  if (s === 'title') {
    game = b = view = feedback = null
    qaMode = ''
    frozen = false
  }
  render()
  updates.applyIfSafe()
}
function pop(type: string) {
  overlay = type
  drawModal()
  updates.applyIfSafe()
}
function title() {
  const saved = checkpoint()
  return `${tools()}<article class="title">
 <div class="kicker"><i></i> GRAD STUDENT SURVIVAL</div>
 <h1>대학원생<br><span>키우기</span></h1>
 <div class="sub">학부생에서 노벨상까지</div>
 <div class="menu">
 ${btn('start', ico(0, '#faf7cc', 32) + '새 연구 시작 <span>▶</span>', 0, 'primary')}
 ${saved ? btn('continue', '이어하기 · ' + saved.round + 'R &nbsp; ' + esc(saved.name)) : ''}
 <div>${btn('guide', ico(1, '#75ede1', 24) + ' 연구 도감')}${btn('meta', ico(4, '#ffce61', 24) + ' 학계 명성 ' + meta.fame)}</div></div></article>
 <div class="version">v${__BUILD__.split('-')[0]} &nbsp; · &nbsp; 60 ROUND DEFENSE</div>
 <div class="record">최고 기록 &nbsp; <em>${meta.best} R</em> &nbsp; / &nbsp; 노벨상 &nbsp; <em>${meta.wins} 회</em></div>`
}
function creation() {
  return (
    titleBar('연구자 등록') +
    frame(
      `<div class="creation">
 <div class="portrait"><b>1R　·　Lv.1</b><canvas id="portrait" width="256" height="256"></canvas><h2>${jobs[job(1)]}</h2>
 <small>${bossRounds[0]}R 보스를 이기면 ${jobs[1]}으로 자동 진급합니다.</small></div>
 <div class="fields"><h3>연구자 이름</h3><input id="name" maxlength="10" placeholder="김연구" value="${esc(form.name)}">
 <h3>캐릭터</h3><div class="row">${['남성', '여성'].map((s, i) => btn('female', s, i, selected(+form.female === i))).join('')}</div>
 <h3>난이도</h3><div class="row">${difficulties.map((s, i) => btn('difficulty', s, i, selected(form.difficulty === i))).join('')}</div>
 <small>${['처음이라면 보통 난이도를 추천합니다.', '더 빠르고 튼튼한 적들이 몰려옵니다.', '적이 대폭 강해집니다. 행운 +2, 정예 처치 연구비 2배'][form.difficulty]}</small>
 ${btn('setup', '연구실 선택  ▶', 0, 'primary')}</div></div>`,
      'create',
    )
  )
}
function deal() {
  const pool = rules.map((_, i) => i).filter((i) => i < 6 || meta.unlocks.includes(i))
  labs = []
  chosen = []
  for (let i = 0; i < 4; i++) labs.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
}
function setup() {
  return (
    titleBar('연구실 선택', 'start') +
    frame(
      head('01 / 02', '함께할 연구실 특성 두 가지를 고르세요', '두 특성의 장점과 단점이 모두 적용됩니다.') +
        `<div class="grid two labs">${labs.map((i) => btn('lab', `${ico(i + 1, chosen.includes(i) ? '#ffcd66' : '#8ed5ff', 46)}<div><strong>${rules[i].name}</strong><p class="good">+ ${rules[i].buff}</p><small class="bad">− ${rules[i].debuff}</small></div>`, i, 'lab ' + selected(chosen.includes(i)), false, rules[i].flavor)).join('')}</div>` +
        foot(
          btn('redraw', '다시 뽑기 · ' + redraws + '회', 0, '', !redraws) +
            btn('confirmLabs', '시작 무기 선택  ▶', 0, 'primary', chosen.length !== 2),
        ),
      'wide',
    )
  )
}
function starter() {
  return (
    titleBar('시작 무기', 'backLabs') +
    frame(
      head(
        '02 / 02',
        '첫 연구 장비를 고르세요',
        '전투는 자동으로 진행됩니다. 같은 무기를 강화하고 두 개를 조합하세요.',
      ) +
        `<div class="grid three">${starters.map((i) => btn('starter', `${gun(i, 70)}<small>기본 무기 · Lv.${chosen.includes(6) ? 2 : 1}</small><strong>${weapons[i][0]}</strong><p>${weapons[i][1]}</p><b>장착하기 ▶</b>`, i, 'card')).join('')}</div>`,
      'wide',
    )
  )
}
function statTip(r: Run, i: number) {
  const v = r.stats[i]
  return (
    (r.round > 40 ? '[효과 100% 계승] ' : '') +
    [
      '공격력 +' + 10 * v + '% · 공격 속도 +' + 5 * v + '%',
      '사거리 +' + 16 * v + ' · 범위 +' + 9 * v + '% · 심사 실드 피해 +' + 25 * v + '%',
      '방어 +' + 6 * v + '% · 체력 +' + 24 * v + ' · 초당 회복 +' + (0.36 * v).toFixed(2),
      '쿨타임 −' +
        (v * (r.rules.includes(1) ? 3.6 : 4)).toFixed(1) +
        '% · 감속 +' +
        6 * v +
        '% · 총 할인 ' +
        Math.round(discount(r) * 100) +
        '%',
      '경험치 +' + 5 * v + '% · 수입 +' + 6 * v + '% · 행운 +' + v,
    ][i]
  )
}
function hud(r: Run) {
  const prof = r.round > 40,
    idx = bossIndex(r.round),
    journal = reviewsAt(r.round)
  return `<div class="hud">
 <div class="top">
 <div class="round"><b>ROUND</b><strong>${String(r.round).padStart(2, '0')}<small>${r.endless ? ' / ∞' : ' / 60'}</small></strong></div>
 <div class="vitals"><div><span id="hpText"></span><span id="xpText"></span></div><div id="life"><i></i></div><div id="xpTrack"></div></div>
 <div class="funds"><div id="gold"></div><div id="papers"></div></div>
 <div class="controls">${[1, 2, 3].map((i) => btn('speed', i + '×', i, selected(speed === i))).join('')}${btn('pause', 'Ⅱ', 0, '', false, '일시정지 (Space)')}${btn('settings', '설정')}</div></div>
 <div class="field"><canvas id="arena" width="960" height="600"></canvas>
 <div class="waveTitle"><b>${idx >= 0 ? 'BOSS &nbsp; ' + bosses[idx][0] : journal.length ? '투고 심사 &nbsp; ' + (r.round >= 57 ? 'CNS 합동 리비전' : journals[journal[0]].name) : r.elite ? '고급 전투' : '일반 전투'}</b><div id="progress"></div></div>
 <div class="arenaFoot"><span id="count"></span>${btn('range', '사거리 ' + (prefs.range ? 'ON' : 'OFF'))}</div></div>
 <aside><div class="who">${img(character(r.female, job(r.round)), 66)}<div><b>${jobs[job(r.round)]}</b><strong>${esc(r.name)}</strong></div></div>
 <div class="stats">${stats.map((s, i) => `<div class="stat ${prof ? 'prof' : ''}" style="--t:${s[3]}" title="${statTip(r, i)}">${ico(i, s[3], 24)}<div>${s[+prof]}${prof ? `<small>구 · ${s[0]}</small>` : ''}</div><em>${r.stats[i]}</em></div>`).join('')}</div>
 <div class="slots">${Array.from({ length: 6 }, (_, i) => {
   const w = r.weapons[i]
   return w
     ? `<div class="slot ${recipes.some((parts, j) => parts.includes(w.id) && canFuse(r, j)) ? 'ready' : ''}" title="${weapons[w.id][0]} · ${weapons[w.id][1]}" id="slot${w.id}">${gun(w.id, 30)}<small>${w.level === cap(w.id) ? '★' : 'Lv.' + w.level}</small></div>`
     : '<div class="slot empty">+</div>'
 }).join('')}</div><div id="dps"></div>
 <div class="sideBtns">${btn('fusion', recipes.some((_, i) => canFuse(r, i)) ? '조합 가능!' : '무기 조합', 0, recipes.some((_, i) => canFuse(r, i)) ? 'ready' : '')}${btn('guide', '도감')}</div>
 ${btn('heal', '긴급 회복', 0, 'heal')}</aside></div>`
}
function sync() {
  const r = game
  if (!r || !b || !el('arena')) return
  const hp = maxHP(r),
    q = Math.min(1, r.hp / hp)
  el('hpText').textContent = 'HP ' + Math.ceil(r.hp) + ' / ' + hp
  el('life').firstElementChild!.setAttribute('style', 'width:' + 100 * q + '%')
  el('papers').textContent = '출판 논문 ' + r.papers + '편  |  누적 IF ' + (r.if10 / 10).toFixed(1)
  const healBtn = root.querySelector<HTMLButtonElement>('[data-act=heal]')!
  healBtn.disabled = r.gold < healCost(r) || r.hp >= hp
  healBtn.textContent = '긴급 회복  +40%   ' + healCost(r) + ' G'
  healBtn.classList.toggle('ready', !healBtn.disabled)
  el('count').textContent =
    `처치 ${r.kills}  ·  ${Math.floor(b.elapsed)}초  ·  ${difficulties[r.difficulty]}${r.round === 60 ? '  ·  수입 차단' : ''}`
  el('progress').style.width = 100 * (b.boss ? b.boss.hp / b.boss.max : b.sent / b.count) + '%'
  for (const w of r.weapons) el('slot' + w.id)?.classList.toggle('locked', b.seals[w.id] > b.ticks)
  feedback?.frame()
}
function offerHtml(r: Run, o: Offer, i: number, store = false) {
  const id = o.id,
    isGun = o.kind === 'weapon',
    stat = o.kind === 'stat'
  const [name, tip] = isGun
    ? weapons[id]
    : stat
      ? [stats[id][+(r.round > 40)], stats[id][4]]
      : o.kind === 'perk'
        ? perks[id]
        : o.kind === 'life'
          ? ['초월 · 생명', '최대 체력 +15%']
          : id
            ? ['커피 브레이크', '즉시 체력 40% 회복']
            : ['초월 · 화력', '모든 피해 +12%']
  const level = isGun
    ? weapon(r, id)?.level
    : stat
      ? r.stats[id]
      : o.kind === 'perk'
        ? r.perks[id]
        : undefined
  const price = offerCost(r, o),
    costly = store && (price > r.gold || !valid(r, o))
  return btn(
    store ? 'buy' : 'pick',
    `<small>${isGun ? (id >= 12 ? '전설' : id >= 6 ? '조합 무기' : '기본 무기') : stat ? '능력치' : o.kind === 'perk' ? '특성' : '초월'} ${level ? 'Lv.' + level + ' → ' + (level + 1) : '+'}</small>
 ${isGun ? gun(id, store ? 36 : 60) : ico(stat ? id : 9, stat ? stats[id][3] : '#ffcc69', store ? 36 : 60)}<strong>${name}</strong><p>${tip}</p><b class="delta">${changeText(r, o)}</b>${store ? money(price) : ''}`,
    i,
    'card',
    costly,
  )
}
function reBtn(r: Run) {
  return btn(
    'reroll',
    '다시 뽑기  ' + money(rerollCost(r)),
    0,
    r.gold >= rerollCost(r) ? 'ready' : '',
    r.gold < rerollCost(r),
  )
}
function shop(r: Run) {
  return frame(
    head('LAB STORE   /   ' + r.round + 'R', '연구 장비 상점　' + money(r.gold)) +
      `<div class="three grid shoprow">${market.map((id) => btn('relic', `${ico(id + 1, relics[id].rarity === 'legendary' ? '#ffce6b' : '#9fe2ff', 32)}<strong>${relics[id].name}</strong><p>${relics[id].effect}</p>${money(relicCost(r, id))}`, id, 'card', r.gold < relicCost(r, id), relics[id].flavor)).join('') || '<p>유물 재고 소진</p>'}</div>
 <div class="three grid shoprow">${offers.map((o, i) => offerHtml(r, o, i, true)).join('')}</div>` +
      foot(
        reBtn(r) +
          btn('fusion', '조합 · 망각', 0, recipes.some((_, i) => canFuse(r, i)) ? 'ready' : '') +
          btn('go', r.round === 1 ? '1R 전투 시작 ▶' : '상점 나가기 ▶', 0, 'primary'),
      ),
    'wide shop',
  )
}
function recipeList(r?: Run) {
  return `<div class="recipes">${recipes
    .map((parts, id) => {
      if (!parts.length) return ''
      const ok = r && canFuse(r, id)
      return `<div class="recipe ${id >= 12 ? 'legend' : ''}" title="${weapons[id][1]}">${gun(id)}<div><strong>${weapons[id][0]}</strong><small>${parts.map((i) => weapons[i][0] + (r ? ' ' + (weapon(r, i)?.level ?? 0) + '/5' : '')).join(' + ')}</small></div>${r ? btn('fuse', weapon(r, id) ? '보유' : '조합', id, ok ? 'ready' : '', !ok) : ''}</div>`
    })
    .join('')}</div>`
}
function guide() {
  const panels = [
    () => `<div class="intro"><h3>모두 학부연구생으로 시작합니다.</h3><p>경험치를 모아 레벨을 올리면 무기와 능력치를 강화할 수 있습니다. 10R 보스를 이기면 11R부터 석사과정이 됩니다. 이후에도 보스전을 통과할 때마다 직급과 외형이 자동으로 바뀝니다.</p>
  <h3>다음 연구를 선택하세요.</h3><p>일반 전투는 기본 보상을 줍니다. 고급 전투는 정예가 더 많이 나오며 연구비 1.6배와 추가 증강 1회를 줍니다. 이벤트를 선택하면 두 가지 대응 중 하나를 고르고 결과를 확인한 뒤 일반 전투를 시작합니다.</p>
  <h3>60라운드 동안 중앙을 지키세요.</h3><p>사방에서 몰려오는 적을 자동으로 공격합니다. 처치하면 경험치와 연구비가 들어옵니다. 체력이 0이 되거나 120초 안에 웨이브를 정리하지 못하면 연구를 종료합니다.</p>
  <h3>장비 두 개를 Lv.5까지 키워 조합하세요.</h3><p>장비는 여섯 칸입니다. 상위 무기 두 개를 다시 Lv.5로 올리면 전설을 만들 수 있습니다. 소비한 재료는 다시 등장합니다. 45R부터 심사위원은 전설 이외의 공격에 점점 강해집니다.</p>
  <h3>다음 심사를 준비하세요.</h3><p>매 1·6으로 끝나는 라운드와 54·59R에는 상점이 열립니다. 외곽의 보너스 결정을 부수려면 사거리를 올리세요. 긴급 회복은 사용할수록 비싸집니다. 60R에는 수입이 끊깁니다.</p>
  <p class="good">Space 일시정지　 H 회복　 1 · 2 · 3 배속　 Esc 창 닫기</p></div>`,
    () => recipeList() + `<p>조합은 무료입니다. 무기 망각은 상점에서만 가능합니다.</p>`,
    () => `<p>영어·라이팅, 완벽한 리버틀 템플릿, 단독 1저자 확약서와 리버틀 반격포가 심사 실드에 추가 피해를 줍니다.</p>
   <div class="grid two">${journals.map((j, i) => `<div class="entry">${img(enemySprite(i + 50, 0), 54)}<div><b style="color:${j.color}">${j.round}R　${j.badge}</b><strong>${j.name}</strong><small>${j.tip}</small></div></div>`).join('')}
   <div class="entry"><div><b>57~59R　CNS 러시</b><strong>Cell → Science + Nature → 세 저널 합동</strong><small>각 저널을 처치하면 한 편씩 게재됩니다.</small></div></div></div>
   <p>IF는 연출용 게임 수치입니다. 범위는 중간값 25.0과 45.0, 90+는 90.0입니다. 편집 심사는 논문 수에서 제외하며 Transfer는 분열체를 모두 처치하면 +15.0입니다.</p>`,
    () =>
      `<div class="grid two">${bosses.map((e, i) => `<div class="entry">${img(enemySprite(40 + i, 0), 56)}<div><b>${bossRounds[i]}R · ${jobs[i]}</b><strong>${e[0]}</strong><small>${e[1]}</small></div></div>`).join('')}</div>`,
    () =>
      `<div class="grid two">${enemies.map((e, i) => `<div class="entry">${img(enemySprite(i, 0), 52)}<div><b>${e.from}~${e.to}R · ${e.name}</b><small>${e.mechanic}</small><p>${e.flavor}</p></div></div>`).join('')}</div>`,
    () =>
      `<div class="grid two">${relics.map((e, i) => `<div class="entry">${ico(i + 1, '#ffcb64', 44)}<div><b>${e.name}${game?.relics.includes(i) ? ' · 보유' : ''}</b><small>${e.effect}</small><p>${e.flavor}</p></div></div>`).join('')}</div>`,
  ]
  return frame(
    close() +
      head('FIELD GUIDE', '연구 도감') +
      `<div class="row tabs">${['게임 방법', '무기 조합', '저널 심사', '보스', '일반 · 정예', '유물'].map((s, i) => btn('tab', s, i, selected(tab === i))).join('')}</div><div class="scroll">${panels[tab]()}</div>`,
    'wide book',
  )
}
function settings() {
  const toggle = (id: string, name: string, on: boolean) =>
    `<label>${name}<input id="${id}" type="checkbox" ${on ? 'checked' : ''}></label>`
  return frame(
    close() +
      head('OPTIONS', '환경 설정') +
      `<div class="settings">
 <label>전체 음량<input type="range" id="volume" min="0" max="1" step=".01" value="${prefs.volume}"></label>
 ${toggle('mute', '음소거', prefs.mute)}${toggle('music', '배경 음악', prefs.music)}
 ${toggle('numbers', '피해량 표시', prefs.numbers)}${toggle('reduced', '화면 흔들림 줄이기', prefs.reduced)}
 ${toggle('autoUpdate', '자동 업데이트', updates.enabled)}
 <small>새 버전은 타이틀로 돌아오면 적용합니다. 끄면 자동 확인이 중단됩니다. 직접 새로 열면 서버의 최신 버전이 열립니다.</small>
 <div class="row"><span id="updateStatus"></span>${btn('check', '지금 확인·적용')}</div><small>빌드 ${__BUILD__}</small></div>`,
    'narrow',
  )
}
function metaShop() {
  return frame(
    close() +
      head(
        'REPUTATION',
        '학계 명성　' + meta.fame + ' P',
        '연구를 마치면 도달 라운드에 따라 명성을 얻습니다. 해금은 다음 회차부터 적용됩니다.',
      ) +
      `<div class="grid two">${metaItems
        .map((id, i) => {
          const own = meta.unlocks.includes(id)
          return btn(
            'unlock',
            `<small>${i < 2 ? '연구실 추가' : i < 4 ? '유물 추가' : '시작 선택지'}</small><strong>${i < 2 ? rules[id].name : i < 4 ? relics[id].name : '연구실 다시 뽑기 +1 (' + (i - 3) + ')'}</strong><b>${own ? '해금 완료' : metaCost[i] + ' P'}</b>`,
            i,
            'entry',
            own || meta.fame < metaCost[i],
          )
        })
        .join('')}</div>`,
    'wide',
  )
}
function path(r: Run) {
  const j = reviewsAt(r.round),
    boss = bossIndex(r.round)
  const label =
    boss >= 0
      ? bosses[boss][0]
      : j.length
        ? r.round >= 57
          ? 'CNS 합동 심사'
          : journals[j[0]].name
        : '다음 연구를 선택하세요'
  const intro =
    boss >= 0
      ? bosses[boss][1]
      : j.length
        ? j.map((i) => journals[i].tip).join(' · ')
        : '전투를 마치면 다음 라운드로 이동합니다.'
  return frame(
    head((boss >= 0 ? 'BOSS' : j.length ? 'JOURNAL' : 'ROUND') + '  /  ' + r.round + 'R', label, intro) +
      (boss >= 0
        ? `<div class="center">${img(enemySprite(40 + boss, 0), 142)}<p>“${esc(bossIntros[boss].replace('{name}', r.name))}”</p>${boss >= 4 ? '<small>일반·상위 무기 내성 증가 · 전설 무기로 관통하세요.</small>' : ''}</div>`
        : `<div class="grid three">${['일반 전투', '고급 전투', '이벤트'].map((name, i) => btn('path', `${ico([0, 8, 1][i], ['#77edcb', '#ff8b79', '#d9a8ff'][i], 54)}<strong>${name}</strong><p>${['안정적인 웨이브<br>기본 보상', '정예 증가<br>연구비 1.6배 · 추가 증강 1회', '선택에 따른 보상과 위험<br>결과 확인 후 일반 전투'][i]}</p>`, i, 'card')).join('')}</div>`) +
      foot(
        btn('fusion', '무기 조합', 0, recipes.some((_, i) => canFuse(r, i)) ? 'ready' : '') +
          (boss >= 0 ? btn('fight', '심사 시작 ▶', 0, 'primary') : ''),
      ),
    'wide',
  )
}
function effectText(r: Run, e: Effect) {
  // Preview the same guaranteed effects, without rolling a random relic.
  const preview = { ...r, stats: [...r.stats] }
  eventEffect(preview, { ...e, rare: undefined })
  return Object.entries(e)
    .map(([k, v]) => {
      const stat = statKeys.indexOf(k as (typeof statKeys)[number])
      if (stat >= 0) v = preview.stats[stat] - r.stats[stat]
      if (k === 'gold' && v > 0) v = preview.gold - r.gold
      if (k === 'hp') {
        const delta = Math.ceil(preview.hp) - Math.ceil(r.hp) - (maxHP(preview) - maxHP(r))
        if (!delta) return v > 0 ? 'HP 가득 참' : 'HP 1 유지'
        v = delta
      }
      const amount = (v > 0 ? '+' : '') + v
      if (stat >= 0) return stats[stat][+(r.round > 40)] + ' ' + amount
      return (
        {
          hp: 'HP ' + amount,
          gold: amount + 'G',
          rare: '희귀 유물 ' + v + '%',
          haste: '적 이속 ' + amount + '%',
          review: '리뷰어 방어 관통 ' + amount + '%p',
          promotion: '승진 ' + amount + 'G',
          extra: enemies[v]?.name + ' 2기 추가',
        } as Record<string, string>
      )[k]
    })
    .join(' · ')
}
function eventPage(r: Run) {
  const event = events[eventId]
  return frame(
    head('이벤트  /  ' + r.round + 'R', event.title, event.situation) +
      (result
        ? `<blockquote>${result}</blockquote>` + foot(btn('next', '전투 시작 ▶', 0, 'primary'))
        : `<div class="grid two">${event.choices.map((c, i) => btn('choice', `<strong>${c.label}</strong><p>${effectText(r, c.effect)}</p>`, i, 'card', r.gold + (c.effect.gold ?? 0) < 0)).join('')}</div>`) +
      `<p>보유 연구비　${money(r.gold)}　·　HP ${Math.ceil(r.hp)} / ${maxHP(r)}</p>`,
    'wide',
  )
}
function promotion(r: Run) {
  const i = job(r.round)
  return frame(
    head('PROMOTION   /   ' + r.round + 'R', jobs[i] + ' ' + esc(r.name), promotionLines[i]) +
      `<div class="center">${img(character(r.female, i), i === 4 ? 108 : 190)}</div>` +
      (i === 4
        ? `<div class="flipList">${stats.map((s, j) => `<div class="flip" style="--t:${s[3]};--delay:${0.28 * j}s"><div class="oldStat">${s[0]} · Lv.${r.stats[j]}</div>${ico(j, s[3], 32)}<div><small>${s[0]} →</small> <b>${s[1]} · Lv.${r.stats[j]}</b></div><span>${s[2]}</span></div>`).join('')}</div>`
        : '') +
      foot(btn('promote', i === 4 ? '능력치 100% 계승 · 연구실 개설 ▶' : '다음 연구 ▶', 0, 'primary')),
    'wide promotion',
  )
}
function drawModal() {
  const r = game
  let html = ''
  if (overlay === 'guide') html = guide()
  if (overlay === 'settings') html = settings()
  if (overlay === 'meta') html = metaShop()
  if (overlay === 'replace')
    html = frame(
      head(
        'NEW GAME',
        '이전 연구 기록이 있습니다.',
        '새 연구의 첫 전투를 시작하면 이전 회차의 이어하기 기록을 교체합니다.',
      ) + foot(btn('close', '돌아가기') + btn('new', '새 연구 시작', 0, 'primary')),
    )
  if (r) {
    if (overlay === 'pause')
      html = frame(
        head('PAUSED', '잠시 휴식', '타이틀로 나가면 현재 라운드 시작 시점부터 이어할 수 있습니다.') +
          `<div class="stack">${btn('close', '전투 재개', 0, 'primary')}${btn('home', '저장 기록을 남기고 타이틀로')}</div>`,
        'narrow',
      )
    if (overlay === 'fusion')
      html = frame(
        close() +
          head(
            'FUSION',
            '무기 조합',
            '두 재료가 Lv.5에 도달하면 무료로 조합합니다. 조합 시 두 재료를 소모합니다.',
          ) +
          recipeList(r) +
          (screen === 'shop'
            ? `<div class="row forget">${r.weapons.map((w) => btn('forget', '망각 · ' + weapons[w.id][0], w.id, '', r.weapons.length < 2)).join('')}</div>`
            : '') +
          `<small>조합 후 빈 슬롯에 재료를 다시 얻을 수 있습니다.</small>`,
        'wide',
      )
    if (overlay === 'level')
      html = frame(
        head(
          'LEVEL UP!   /   Lv.' + r.level,
          '연구 성과를 선택하세요',
          r.pending > 1 ? '남은 선택 ' + r.pending + '회' : '',
        ) +
          `<div class="grid three">${offers.map((o, i) => offerHtml(r, o, i)).join('')}</div>` +
          foot(money(r.gold) + reBtn(r)),
        'wide',
      )
  }
  modal.innerHTML = html
  modal.hidden = !html
  root.inert = !!html
  if (overlay === 'settings') refreshSettings()
}
function render() {
  canvas.hidden = screen === 'battle'
  stage.dataset.screen = screen
  const r = game
  let html = ''
  if (screen === 'title') html = title()
  if (screen === 'create') html = creation()
  if (screen === 'setup') html = setup()
  if (screen === 'starter') html = starter()
  if (r) {
    const bar = `<div class="mini">${jobs[job(r.round)]}　${esc(r.name)}　·　Lv.${r.level}</div>${tools()}`
    if (screen === 'shop') html = bar + shop(r)
    if (screen === 'path') html = bar + path(r)
    if (screen === 'event') html = bar + eventPage(r)
    if (screen === 'promotion') html = promotion(r)
    if (screen === 'battle') html = hud(r)
    if (screen === 'phone')
      html = frame(
        head(
          '10월 초　·　스웨덴에서 걸려 온 전화',
          '+46  8  •••  ••••',
          '“' + esc(r.name) + ' 교수님, 이번에는 정말 스팸이 아닙니다.”',
        ) + foot(btn('answer', '국제전화 받기', 0, 'primary')),
        'narrow phone',
      )
    if (screen === 'award')
      html = frame(
        `<div id="award"></div>` +
          foot(
            btn('png', '결과 카드 저장 · PNG', 0, 'primary') +
              btn('home', '새 회차 도전') +
              btn('endless', '무한 모드 계속하기'),
          ),
        'certificate',
      )
    if (screen === 'lost')
      html = frame(
        head(
          'RESEARCH ENDED　/　' + r.round + 'R',
          r.endless ? '보너스 연구 종료' : '이번 연구는 여기까지',
          '“심사 결과를 알려 드립니다. 다음 공고에 다시 지원해 주세요.”',
        ) +
          `<div class="center">${img(character(r.female, job(r.round), 0, 'hit'), 140)}<p>${esc(r.name)} · Lv.${r.level}　/　${r.kills} 처치　/　논문 ${r.papers}편　/　IF ${(r.if10 / 10).toFixed(1)}</p><b>학계 명성 +${points} P</b></div>` +
          foot(btn('home', '타이틀') + btn('start', '다시 도전', 0, 'primary')),
      )
  }
  root.innerHTML = html
  if (screen === 'award' && card) el('award').append(card)
  if (screen === 'battle' && view) {
    const c = (el('arena') as HTMLCanvasElement).getContext('2d')!
    view.draw(c, 0)
    sync()
  }
  drawModal()
}
function newShop() {
  const r = game!
  market = stock(r)
  offers = roll(r)
  switchTo('shop')
}
function stamp(text: string) {
  const node = el('stamp')
  if (performance.now() - lastStamp > 1700) node.replaceChildren()
  const row = document.createElement('div')
  row.textContent = text
  node.append(row)
  while (node.childElementCount > 3) node.firstElementChild!.remove()
  lastStamp = performance.now()
  setTimeout(() => row.remove(), 2400)
}
function combat() {
  const r = game!
  save('run', r)
  acc = settle = 0
  b = new Battle(r)
  feedback = new Feedback(b)
  view = new Arena(b, (kind, n) => feedback?.absorb(kind, n), stamp)
  view.showRange = prefs.range
  view.reduced = prefs.reduced
  view.numbers = prefs.numbers
  switchTo('battle')
}
function route() {
  const r = game!
  if (r.round === 1 || bossIndex(r.round - 1) >= 0) combat()
  else switchTo('path')
}
function prepare() {
  const r = game!
  if (shopOpen(r.round)) newShop()
  else route()
}
function finish(win: boolean) {
  const r = game!
  points = qaMode ? 0 : reward(r, meta, win)
  save('run', null)
  save('meta', meta)
  if (win) {
    audio.sound('phone')
    switchTo('phone')
  } else switchTo('lost')
}
function afterWave() {
  const r = game!
  if (b!.lost) {
    finish(false)
    return
  }
  if (r.round === 60) {
    finish(true)
    return
  }
  const promotion = bossIndex(r.round) >= 0 && r.round < 60
  advance(r)
  b = view = feedback = null
  if (promotion) {
    audio.sound('award')
    switchTo('promotion')
  } else if (r.pending) {
    switchTo('path')
    levelUp()
  } else prepare()
}
function levelUp() {
  offers = roll(game!)
  audio.sound('level')
  stage.animate([{ boxShadow: 'inset 0 0 120px #ffce56' }, { boxShadow: 'none' }], 500)
  pop('level')
}
function act(a: string, i = 0) {
  const r = game!
  if (a === 'home') {
    switchTo('title')
    return
  }
  if (a === 'start' && screen === 'title' && checkpoint()) {
    pop('replace')
    return
  }
  if (a === 'start' || a === 'new') {
    game = null
    switchTo('create')
    return
  }
  if (a === 'continue') {
    game = checkpoint()
    if (game) combat()
    return
  }
  if (a === 'female') {
    form.female = !!i
    render()
    return
  }
  if (a === 'difficulty') {
    form.difficulty = i
    render()
    return
  }
  if (a === 'setup') {
    deal()
    redraws = 1 + meta.unlocks.filter((i) => i >= 20).length
    switchTo('setup')
    return
  }
  if (a === 'backLabs') {
    switchTo('setup')
    return
  }
  if (a === 'redraw' && redraws > 0) {
    redraws--
    deal()
    render()
    return
  }
  if (a === 'lab') {
    if (chosen.includes(i)) chosen.splice(chosen.indexOf(i), 1)
    else if (chosen.length < 2) chosen.push(i)
    else {
      chosen.shift()
      chosen.push(i)
    }
    render()
    return
  }
  if (a === 'confirmLabs') {
    switchTo('starter')
    return
  }
  if (a === 'starter') {
    game = newRun(crypto.getRandomValues(new Uint32Array(1))[0], form.difficulty, [...chosen], i)
    game.name = form.name.trim().slice(0, 10) || '김연구'
    game.female = form.female
    game.unlocks = meta.unlocks.slice()
    newShop()
    return
  }
  if (a === 'guide' || a === 'settings' || a === 'meta' || a === 'pause' || a === 'fusion') {
    tab = 0
    pop(a)
    return
  }
  if (a === 'close') {
    pop('')
    return
  }
  if (a === 'tab') {
    tab = i
    drawModal()
    return
  }
  if (a === 'sound') {
    prefs.mute = !prefs.mute
    commit()
    render()
    return
  }
  if (a === 'unlock') {
    if (meta.fame >= metaCost[i] && !meta.unlocks.includes(metaItems[i])) {
      meta.fame -= metaCost[i]
      meta.unlocks.push(metaItems[i])
      save('meta', meta)
      audio.sound('level')
      render()
    }
    return
  }
  if (a === 'check') {
    void updates.check(true)
    return
  }
  if (!game) return
  switch (a) {
    case 'go':
      route()
      break
    case 'fight':
    case 'next':
      combat()
      break
    case 'path':
      if (i === 2) {
        const eligible = events
          .map((e, id) => (e.phase === (r.round > 40 ? 'prof' : 'student') ? id : -1))
          .filter(
            (id) => id >= 0 && (id !== 6 || (r.round >= 21 && r.round <= 30)) && (id !== 7 || r.round <= 45),
          )
        eventId = pick(r, eligible)
        result = ''
        switchTo('event')
      } else {
        r.elite = i === 1
        combat()
      }
      break
    case 'choice': {
      const c = events[eventId].choices[i]
      eventEffect(r, c.effect)
      result = c.outcome
      render()
      break
    }
    case 'relic':
      if (buyRelic(r, i)) {
        market = market.filter((x) => x !== i)
        audio.sound('fusion')
        render()
      }
      break
    case 'buy':
      if (buyOffer(r, offers[i])) {
        offers.splice(i, 1)
        audio.sound('level')
        render()
      }
      break
    case 'reroll':
      if (reroll(r)) {
        if (overlay === 'level') {
          offers = roll(r)
          drawModal()
        } else newShop()
      }
      break
    case 'forget':
      if (r.weapons.length > 1) {
        r.weapons = r.weapons.filter((w) => w.id !== i)
        offers = roll(r)
        render()
      }
      break
    case 'fuse':
      if (fuse(r, i)) {
        feedback?.upgrade()
        audio.sound('fusion')
        if (screen === 'shop')
          offers = offers.filter((o) => o.kind !== 'weapon' || o.id < 6 || weapon(r, o.id))
        notice(weapons[i][0] + ' 조합 완료!')
        render()
      }
      break
    case 'pick': {
      const o = offers[i]
      feedback?.upgrade()
      if (!take(r, o)) return
      if (o.kind === 'stat' && o.id === 2) view?.fx('shield', 90, 0, 1)
      if (r.pending) levelUp()
      else if (!b) {
        pop('')
        prepare()
      } else {
        overlay = ''
        render()
      }
      break
    }
    case 'promote':
      prepare()
      break
    case 'speed':
      speed = i
      root
        .querySelectorAll<HTMLElement>('[data-act=speed]')
        .forEach((e) => e.classList.toggle('selected', Number(e.dataset.id) === i))
      break
    case 'range':
      prefs.range = !prefs.range
      view!.showRange = prefs.range
      commit()
      render()
      break
    case 'heal':
      if (b && !b.lost && heal(r)) {
        view?.fx('shield', 90, 0, 1)
        audio.sound('level')
        sync()
      }
      break
    case 'answer':
      card = certificate(r)
      audio.sound('award')
      switchTo('award')
      break
    case 'png': {
      const link = document.createElement('a')
      link.href = card!.toDataURL('image/png')
      link.download = 'Nobel-' + r.name.replace(/[^a-zA-Z가-힣0-9]/g, '') + '.png'
      link.click()
      break
    }
    case 'endless':
      r.endless = true
      advance(r)
      prepare()
      break
  }
}
document.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-act]')
  if (!target || target.disabled) return
  audio.start()
  audio.sound('button')
  act(target.dataset.act!, Number(target.dataset.id))
})
document.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement
  if (t.id === 'name') {
    form.name = t.value
    return
  }
  if (t.id === 'autoUpdate') {
    updates.setEnabled(t.checked)
    return
  }
  if (t.id === 'volume') prefs.volume = Number(t.value)
  if (t.id === 'mute' || t.id === 'music' || t.id === 'numbers' || t.id === 'reduced') prefs[t.id] = t.checked
  if (view) {
    view.reduced = prefs.reduced
    view.numbers = prefs.numbers
  }
  commit()
  const sound = root.querySelector('[data-act=sound]')
  if (sound) sound.textContent = prefs.mute ? '음소거' : '소리 켬'
})
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.repeat) return
  if (e.key === 'Escape' && overlay && overlay !== 'level') {
    pop('')
    return
  }
  if (screen !== 'battle') return
  if (e.code === 'Space') {
    e.preventDefault()
    if (!overlay || overlay === 'pause') pop(overlay ? '' : 'pause')
  }
  if (overlay) return
  if (e.key.toLowerCase() === 'h') act('heal')
  if (['1', '2', '3'].includes(e.key)) act('speed', +e.key)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'battle' && !overlay) pop('pause')
})
let renderMs = 0
function tick(t: number) {
  const startMs = performance.now()
  const dt = Math.min(0.1, Math.max(0, (t - prev) / 1000))
  prev = t
  audio.combat = screen === 'battle' && !overlay
  if (screen !== 'battle') {
    titleScene(ctx, t)
    if (screen === 'create') {
      const c = (el('portrait') as HTMLCanvasElement).getContext('2d')!
      c.imageSmoothingEnabled = false
      c.clearRect(0, 0, 256, 256)
      c.drawImage(character(form.female, job(1), Math.floor(t / 260) % 6), 0, 0, 256, 256)
    }
  } else if (view && b && game && !frozen && (!overlay || overlay === 'level')) {
    const r = game
    if (!overlay) {
      if (!b.lost && !b.won && !r.pending) {
        if (view.freeze <= 0 || prefs.reduced) acc += dt * 30 * speed
        while (acc >= 1 && !b.won && !b.lost && !r.pending) {
          acc--
          if (qaMode === 'stress') {
            if (b.units.length < 500) b.spawn(34, 200)
            for (const u of b.units) {
              u.hp = u.max
              u.contact = Infinity
            }
            r.hp = maxHP(r)
            r.pending = 0
            b.sent = b.count
          }
          b.step()
          if (qaMode) r.pending = 0
        }
      }
      if (r.pending || b.won || b.lost) settle += dt
      else settle = 0
    }
    view.draw((el('arena') as HTMLCanvasElement).getContext('2d')!, dt)
    sync()
    if (!overlay && settle > 0.68) {
      settle = 0
      if (b.lost) finish(false)
      else if (r.pending) levelUp()
      else if (b.won) afterWave()
    }
  }
  renderMs = performance.now() - startMs
  requestAnimationFrame(tick)
}
function resize() {
  stage.style.setProperty('--scale', String(Math.min(innerWidth / 1280, innerHeight / 720)))
}
window.addEventListener('resize', resize)
resize()
render()
requestAnimationFrame(tick)

// Test scenes exist only on the local preview when specifically enabled.
if (['localhost', '127.0.0.1'].includes(location.hostname) && location.search.includes('qa=1')) {
  Object.assign(window, {
    qa: (scene: string) => {
      if (scene === 'state')
        return {
          screen,
          overlay,
          renderMs,
          round: game?.round,
          hp: game?.hp,
          units: b?.units.length,
          papers: game?.papers,
          if10: game?.if10,
          ticks: b?.ticks,
        }
      if (scene === 'freeze' || scene === 'unfreeze') {
        frozen = scene === 'freeze'
        return
      }
      frozen = false
      if (scene === 'win' && b?.boss) {
        Object.assign(b.boss, { hp: 1, shield: 0, dist: 150, guard: 0, age: 310, pulse: 100000 })
        return
      }
      if (scene === 'orb' || scene === 'shield' || scene === 'stamp') {
        if (!b || !view) return
        const u = b.units.find((u) => u.kind === 61)!
        if (scene === 'shield') {
          u.shield = 0
          u.hp *= 0.6
          view.fx('break', u.x, u.y)
          view.fx('crit', u.x, u.y, 1044, '10')
        }
        if (scene === 'orb') {
          game!.gold += 35
          game!.xp += 15
          view.fx('drop', -120, 44, 15, '35')
        }
        if (scene === 'stamp') Reflect.get(b, 'kill').call(b, u)
        return
      }
      const prior = game
      qaMode = scene
      speed = 1
      const r = newRun(39245, 0, [3, 4], 0)
      game = r
      r.name = prior?.name ?? '김연구'
      r.female = prior?.female ?? true
      r.round =
        scene === 'promotion'
          ? 41
          : scene === 'shop'
            ? 16
            : scene === 'event'
              ? 14
              : scene === 'boss55'
                ? 55
                : scene === 'boss60'
                  ? 60
                  : 52
      r.stats = [4, 4, 4, 3, 3]
      r.level = 77
      r.gold = 2500
      r.hp = maxHP(r)
      r.weapons = [
        { id: 12, level: 8 },
        { id: 10, level: 4 },
        { id: 13, level: 6 },
      ]
      if (scene === 'promotion') {
        switchTo('promotion')
        return
      }
      if (scene === 'path59') {
        r.round = 59
        route()
        return
      }
      if (scene === 'event') {
        eventId = 0
        result = ''
        switchTo('event')
        return
      }
      if (scene === 'shop') {
        r.weapons = [
          { id: 0, level: 5 },
          { id: 1, level: 5 },
        ]
        newShop()
        return
      }
      if (scene === 'boss60') {
        r.kills = 1834
        r.elapsed = 1096
        r.relics = [4, 5, 9]
        r.accepted = Array.from({ length: 59 }, (_, i) => reviewsAt(i + 1))
          .flat()
          .filter((id) => id !== 7)
        r.papers = r.accepted.length
        r.if10 = r.accepted.reduce((sum, id) => sum + journals[id].score10, 0)
      }
      if (scene === 'lv1' || scene === 'lv5' || scene === 'legend')
        r.weapons = [
          { id: scene === 'legend' ? 12 : 0, level: scene === 'lv1' ? 1 : scene === 'lv5' ? 5 : 10 },
        ]
      if (scene === 'stress') r.weapons.push({ id: 7, level: 5 })
      combat()
      const battle = b!
      if (scene === 'journal') {
        r.weapons = [{ id: 4, level: 2 }]
        const u = battle.units.find((u) => u.kind === 61)!
        u.dist = 170
        u.speed = 0
        u.hp = u.max = 500000
        u.shield = 150000
        render()
      }
      if (['stress', 'lv1', 'lv5', 'legend'].includes(scene)) {
        battle.units = []
        battle.sent = battle.count
        const count = scene === 'stress' ? 500 : 18
        for (let i = 0; i < count; i++) {
          const u = battle.spawn(i % 4 === 0 ? 2 : 34, 100 + ((i * 59) % 146), i * 2.399)
          u.max = u.hp = 500000
          u.speed = 0
          if (scene !== 'stress') {
            u.shield = 0
            u.guard = 0
          }
        }
        battle.step()
        render()
      }
    },
  })
}
