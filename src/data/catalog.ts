export const jobs = [
  '학부연구생',
  '석사과정',
  '박사과정',
  '포닥',
  '조교수',
  '부교수',
  '정교수',
  '세계적 석학',
]
export const bossRounds = [10, 20, 30, 40, 45, 50, 55, 60]
export const bosses = [
  ['대학원 면접 & 랩 컨택', '압박 질문으로 최대 체력 비례 피해 · 돌진'],
  ['석사 논문 디펜스', '심사위원 3인이 무기 2종을 4초 봉인'],
  ['박사 디펜스 · 1년만 더', '졸업 유예로 잠시 무적 · 체력 재생'],
  ['CNS 리뷰어 #2 (Major Revision)', '자연 회복 금지 · 추가 실험 소환 · 방어 관통'],
  ['재임용 & 연구비 정산 감사', '연구비 환수 · 최고 레벨 무기 봉인'],
  ['테뉴어 최종 심사위원회', '계열별 내성 교대 · 평판 장판으로 방어 감소'],
  ['HFSP 나카소네상', '정설 타파 · 주력 무기의 피해를 절반으로 감소'],
  ['스톡홀름 노벨위원회', '수입 전면 차단 · 무기 봉인 · 15년 전 데이터 검증'],
]
export const difficulties = ['보통', '어려움', '불가능']
export const stats = [
  ['실험 테크닉', '연구 지휘력', '이제 피펫 대신 학생을 잡습니다.', '#ff917e', '공격력 +10% · 공속 +5%'],
  [
    '영어·라이팅',
    '과제 수주·피칭력',
    '논문 쓰던 손으로 정부 과제 제안서를 씁니다.',
    '#72cfff',
    '사거리 +16 · 광역 +9% · 심사 실드 피해 +25%',
  ],
  [
    '멘탈·카페인',
    '혈압 관리·관록',
    '혼나던 멘탈이 학생을 참아내는 혈압으로 승화했습니다.',
    '#6ae4b3',
    '체력 +24 · 방어 +6% · 초당 회복 +0.36',
  ],
  [
    '교우관계',
    '학계 정치력·인맥',
    '동기 단톡방이 학회 심사위원 라인업이 되었습니다.',
    '#cda2ff',
    '쿨타임 −4% · 감속 +6% · 할인 +4%',
  ],
  [
    '연구비·성과운',
    '펀딩·인복',
    '내 인건비 걱정에서 랩실 월급날 걱정으로 진화했습니다.',
    '#ffcf61',
    '경험치 +5% · 수입 +6% · 행운 +1',
  ],
]
export const weapons = [
  ['선행연구 인용', '충격파로 주위 적을 밀어냅니다.', '#58daf8'],
  ['선배의 족보', '냉기 파동으로 40~65% 감속합니다.', '#92a9ff'],
  ['자동화 파이프라인', '위협적인 적을 쫓는 다연장 유도탄을 쏩니다.', '#ff9074'],
  ['카페인 연쇄 수혈', '전류가 여러 적 사이로 튕깁니다.', '#ffe579'],
  ['파이펫 고속 분주', '한 줄로 꿰뚫는 고속 관통탄을 쏩니다.', '#83e4a7'],
  ['클린벤치 방어막', '근접 지속 피해를 주고 방어를 약화합니다.', '#f4a6ce'],
  ['논리 철벽 방어', '광역 폭발로 0.8초 동안 적을 얼립니다.', '#8af8ff'],
  ['밤샘 오버클럭', '추적 플라스마가 연쇄 폭발합니다.', '#ffa5cf'],
  ['초고속 대량 스크리닝', '보스를 우선하는 다중 관통 빔을 쏩니다.', '#76f3af'],
  ['멸균 멸종 프로토콜', '멸균 파동으로 회복을 차단하고 태웁니다.', '#ffc56a'],
  ['리버틀 반격포', '감속 대상 방어 무시 확정 치명타 · 심사 실드 3배', '#ea9bff'],
  ['초저온 시료 폭풍', '회전 전기장으로 지속 감전시킵니다.', '#8cbdff'],
  ['CNS 네이처급 페이퍼', '전장 충격파 · 감속된 적에게 연쇄 피해 2배', '#ffe585'],
  ['원천특허 기술이전', '보스·정예 집중 공격 · 처치 연구비 추가', '#ffd071'],
  ['프런티어 패러다임 시프트', '전장 전체를 공격하고 체력 15% 이하를 처형합니다.', '#ffb469'],
]
export const recipes: number[][] = [
  [],
  [],
  [],
  [],
  [],
  [],
  [0, 1],
  [2, 3],
  [4, 2],
  [5, 0],
  [1, 4],
  [5, 3],
  [6, 7],
  [8, 10],
  [9, 11],
]
export const perks = [
  ['정밀 측정', '치명타 확률 +5%'],
  ['논문 디펜스', '보스·심사 피해 +10%'],
  ['야식 공동구매', '처치 시 체력 +0.14'],
]
export const starters = [0, 2, 3]
export const journalTags = ['journal', 'reviewer'] as const
function journal(
  round: number,
  name: string,
  score: number,
  color: string,
  tip: string,
  badge = 'IF ' + score.toFixed(1),
) {
  return { round, name, score10: Math.round(score * 10), color, tip, badge, tags: journalTags }
}
export const journals = [
  journal(7, 'KCI 국내학술지 수정', 1.2, '#a2b1ca', '한영 서식 오타 탄막으로 공격 속도 감소'),
  journal(14, 'MDPI 5일 컷', 3.8, '#ff974a', '초고속 돌진 · 5초가 지나면 마감 초과 피해'),
  journal(18, 'PLOS ONE / SciRep', 3.9, '#f78c40', '통계 검정 보완 · 4초마다 실드 보충'),
  journal(24, 'PNAS / Cell Reports', 9.5, '#c78bff', '체력 66%와 33%에서 실드와 질문 탄막'),
  journal(28, 'Nature Communications', 15, '#ba8eff', '게재료를 매초 차감 · 승인 경험치 2배'),
  journal(
    34,
    'Science Advances / Nature Methods',
    25,
    '#a372ee',
    '자동화 계열 무기 하나의 대기 시간 +35%',
    'IF 14~36',
  ),
  journal(38, 'Nature Medicine / Biotech', 45, '#ae73ed', '4초마다 대조군 추가 실험 2기 소환', 'IF 35~55'),
  journal(42, 'Nature Desk Reject', 0, '#f05570', '즉각 돌진 · 편집 심사 통과 보상만 지급', 'Editor'),
  journal(
    43,
    'Nature Transfer 제안',
    15,
    '#ef5471',
    '자매지 두 편으로 분열 · 모두 처리하면 한 편 게재',
    'Transfer',
  ),
  journal(47, 'Cell Revision', 45.5, '#27d7a1', '높은 체력 · 보충 그림 15기의 호위'),
  journal(48, 'Science Revision', 44.7, '#5787ff', '첫 5초 사거리 −20% · 고속 방어 관통'),
  journal(52, 'Nature Revision', 50.5, '#fd455f', '방어 40% 관통 · 실드 재생과 주력 무기 3초 봉인'),
  journal(53, 'NEJM / Lancet 검증단', 90, '#ffcf56', '높은 상태 저항 · 재분석 요구로 피해 반사', 'IF 90+'),
]
export function reviewsAt(round: number) {
  if (round === 57) return [9]
  if (round === 58) return [10, 11]
  if (round === 59) return [9, 10, 11]
  const i = journals.findIndex((j) => j.round === round)
  return i < 0 ? [] : [i]
}
export function job(round: number) {
  const i = bossRounds.findIndex((n) => round <= n)
  return i < 0 ? 7 : i
}
