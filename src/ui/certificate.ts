import { difficulties, weapons } from '../data/catalog'
import { relics } from '../data/contentDb'
import { type Run } from '../engine/run'
import { surface, character, icon } from '../render/pixelSprites'

export function certificate(r: Run) {
  const g = surface(1600, 944)
  const gold = '#b28235',
    ink = '#292345'
  function rect(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function text(v: string, x: number, y: number, size: number, color = ink, w = 1360) {
    g.fillStyle = color
    g.textAlign = 'center'
    g.font = '700 ' + size + 'px Gal, monospace'
    g.fillText(v, x, y, w)
  }
  rect(0, 0, 1600, 944, '#fff0cf')
  for (const n of [8, 20, 32]) {
    g.lineWidth = n === 20 ? 9 : 3
    g.strokeStyle = gold
    g.strokeRect(n, n, 1600 - n * 2, 944 - n * 2)
  }
  for (const x of [42, 1460]) for (const y of [42, 800]) g.drawImage(icon(9, gold), x, y, 100, 100)
  text('G R A D   S T U D E N T   S U R V I V A L   /   S T O C K H O L M', 800, 103, 22, gold)
  text('노벨상 수상 인증서', 800, 198, 76)
  rect(180, 234, 1240, 4, gold)
  g.drawImage(character(r.female, 7, 1), 164, 236, 320, 320)
  text('세계적 석학  ·  ' + (r.female ? '여성' : '남성') + '  ·  ' + r.name, 956, 312, 46, ink, 900)
  const min = Math.floor(r.elapsed / 60),
    sec = Math.floor(r.elapsed % 60)
  text(
    difficulties[r.difficulty] +
      '   /   ' +
      min +
      '분 ' +
      sec +
      '초   /   Lv.' +
      r.level +
      '   /   ' +
      r.kills +
      ' 처치   /   최대 DPS ' +
      r.maxDPS,
    956,
    382,
    30,
  )
  text('출판 논문 ' + r.papers + '편   |   누적 IF ' + (r.if10 / 10).toFixed(1), 956, 480, 54, '#936323')
  rect(180, 553, 1240, 3, gold)
  const list = r.weapons.filter((w) => w.id >= 12).map((w) => weapons[w.id][0] + ' Lv.' + w.level)
  text('전설 무기    ' + (list.join('   ·   ') || '없음'), 800, 612, 29)
  const relic = r.relics.map((i) => relics[i].name)
  for (let i = 0; i < Math.max(relic.length, 1); i += 5)
    text(
      (i ? '' : '유물    ') + (relic.slice(i, i + 5).join(' · ') || '없음'),
      800,
      662 + (34 * i) / 5,
      24,
      ink,
      1320,
    )
  const line = r.relics.includes(11)
    ? '시상식에 온 수제자에게'
    : r.papers > 12
      ? '열두 번 넘게 원고를 돌려준 편집자에게'
      : '벽에 붙은 졸업 계획표에'
  const answer =
    r.heals > 3
      ? '이 영광과 마지막 커피 영수증을 바칩니다.'
      : list.length
        ? '오늘만큼은 추가 실험 없는 감사를 보냅니다.'
        : '이제야 최종_진짜최종 파일을 보냅니다.'
  text('“' + line + ' ' + answer + '”', 800, 826, 30, '#664338')
  text('대학원생 키우기   ★   60 / 60', 800, 891, 22, gold)
  return g.canvas
}
