// 제공 JSON의 항목 순서를 유지한다. 전투와 도감은 같은 0 기반 인덱스를 쓴다.
// 이름·서사는 화면용으로 줄이고, 전투 계약은 수치와 키로 분리했다.
export interface EnemyInfo {
  id: string
  name: string
  elite: boolean
  from: number
  to: number
  mechanic: string
  flavor: string
}

export const enemies: EnemyInfo[] = [
  {
    id: 'es_01',
    name: '시약 오발주',
    elite: false,
    from: 1,
    to: 10,
    mechanic: '처치 시 연구비 차감과 공속 10% 감소',
    flavor: '25mL를 시켰다. 용달 기사님이 지게차 있냐고 물으신다.',
  },
  {
    id: 'es_02',
    name: '금요일 17:55 톡',
    elite: false,
    from: 1,
    to: 10,
    mechanic: '빠르게 돌진해 접촉 시 공격 지연',
    flavor: '“주말 잘 보내고! 월요일 아침에 볼 자료 하나만.” 첨부 파일 17개.',
  },
  {
    id: 'es_03',
    name: '장비 선점자',
    elite: false,
    from: 1,
    to: 10,
    mechanic: '첫 피격 시 일시 무적, 주변 적 둔화',
    flavor: '예약표에는 빈칸. 장비에는 포스트잇. ‘잠깐 밥 먹고 옵니다.’',
  },
  {
    id: 'es_04',
    name: '선배의 인수인계',
    elite: true,
    from: 1,
    to: 10,
    mechanic: '처치 시 잡일 2개로 분열',
    flavor: '“너도 한번 해 봐야지.” 영수증 뭉치와 신입생 두 명을 넘겨받았다.',
  },
  {
    id: 'es_05',
    name: '세포 컨탐',
    elite: false,
    from: 11,
    to: 20,
    mechanic: '주변 적 회복, 내 공격력 15% 감소',
    flavor: '배양한 적 없는 친구들이 내 세포보다 훨씬 건강하다.',
  },
  {
    id: 'es_06',
    name: 'GPU 뻗음',
    elite: false,
    from: 11,
    to: 20,
    mechanic: '자동화·오버클럭 중 한 무기 4초 봉인',
    flavor: '학습 99%. 남은 시간 1분. 메모리 부족. 마지막 저장 사흘 전.',
  },
  {
    id: 'es_07',
    name: '가설 불일치',
    elite: false,
    from: 11,
    to: 20,
    mechanic: '체력 절반 이하에서 후퇴하며 방어 강화',
    flavor: '결과가 가설과 다르다. 가설과 내 손 중 내 손이 먼저 심사를 받았다.',
  },
  {
    id: 'es_08',
    name: '과제 계획서',
    elite: true,
    from: 11,
    to: 20,
    mechanic: '보호막을 두르고 내 사거리 감소',
    flavor: '연구 목표 세 줄을 쓰고 표가 다음 쪽으로 안 넘어가게 두 시간을 썼다.',
  },
  {
    id: 'es_09',
    name: '리뷰어 2번',
    elite: true,
    from: 21,
    to: 30,
    mechanic: '방어 40% 관통, 주력 무기 3초 봉인',
    flavor: '“대조군 실험이 필요합니다.” 그림 1의 왼쪽 절반을 확대해 드렸다.',
  },
  {
    id: 'es_10',
    name: '공동 1저자 추가',
    elite: false,
    from: 21,
    to: 30,
    mechanic: '접촉 시 처치 보상 절반 강탈',
    flavor: '쉼표 셋을 고친 선배 이름 옆에 나와 똑같은 별표가 붙었다.',
  },
  {
    id: 'es_11',
    name: '냉동고 경보',
    elite: false,
    from: 21,
    to: 30,
    mechanic: '공속 둔화와 추가 체력 피해',
    flavor: '일요일 새벽 세 시. 영하 68도가 이렇게 더울 수 있다는 걸 처음 알았다.',
  },
  {
    id: 'es_12',
    name: '재현성 실패',
    elite: false,
    from: 21,
    to: 30,
    mechanic: '확률적으로 회피하고 분신 1개 생성',
    flavor: '어제의 나에게 코드를 받았다. 연락이 닿지 않는다.',
  },
  {
    id: 'es_13',
    name: '1년만 더',
    elite: true,
    from: 31,
    to: 40,
    mechanic: '전투 연장, 회복량 80% 감소',
    flavor: '“후속 과제만 마치고 가.” 과제명 끝에 ‘1단계’가 보인다.',
  },
  {
    id: 'es_14',
    name: '인건비 환수',
    elite: true,
    from: 31,
    to: 40,
    mechanic: '2초마다 연구비 흡수, 처치 시 절반 환급',
    flavor: '급여 입금 문자와 회비 요청 문자의 시간 차가 11초로 줄었다.',
  },
  {
    id: 'es_15',
    name: '리젝 후 어필',
    elite: false,
    from: 31,
    to: 40,
    mechanic: '35% 확률로 이동속도가 25% 빨라져 부활',
    flavor: '리뷰어 2번의 부당함을 호소했다. 더 꼼꼼한 3번을 보내 주셨다.',
  },
  {
    id: 'es_16',
    name: '해외 포닥 거절',
    elite: false,
    from: 31,
    to: 40,
    mechanic: '원거리에서 방어 약화',
    flavor: '“We were impressed…” 메일 미리보기 두 번째 줄에서 however를 찾았다.',
  },
  {
    id: 'ep_01',
    name: '칼퇴 유령',
    elite: false,
    from: 41,
    to: 45,
    mechanic: '전투 중반에 3초간 은신',
    flavor: '여섯 시 정각, 석사생이 떠난 자리에서 의자만 세 바퀴 더 돌았다.',
  },
  {
    id: 'ep_02',
    name: '무단 잠수생',
    elite: true,
    from: 41,
    to: 45,
    mechanic: '순간이동 후 접촉 시 연구비 강탈',
    flavor: '단톡방의 1은 안 사라진다. 공용 냉장고의 내 푸딩은 사라진다.',
  },
  {
    id: 'ep_03',
    name: '별점 1점 테러',
    elite: false,
    from: 41,
    to: 45,
    mechanic: '접근 시 내 사거리와 공속 20% 감소',
    flavor: '“장점은 창문이 크다.” 이번 학기 지원서를 기다리며 창밖을 본다.',
  },
  {
    id: 'ep_04',
    name: '시약 과소비',
    elite: false,
    from: 41,
    to: 45,
    mechanic: '연구비를 흡수해 최대 체력 증가',
    flavor: '항체 한 상자가 사라졌다. 대조군만 남았냐고 물었더니 반대라고 한다.',
  },
  {
    id: 'ep_05',
    name: '연구비 정산 감사',
    elite: true,
    from: 46,
    to: 50,
    mechanic: '연구비 수입과 최고 레벨 무기 위력 반감',
    flavor: '이 년 전 마신 커피 한 잔에 대한 소명서가 원두보다 무겁다.',
  },
  {
    id: 'ep_06',
    name: '강의평가 폭탄',
    elite: false,
    from: 46,
    to: 50,
    mechanic: '피해 반사, 접촉 시 자동 회복 방해',
    flavor: '“수업은 명강의였으나 아침 아홉 시여서 1점 드립니다.”',
  },
  {
    id: 'ep_07',
    name: 'GPU 채굴 의심',
    elite: false,
    from: 46,
    to: 50,
    mechanic: '첫 치명타 무효, 자동화 계열 공속 25% 감소',
    flavor: '전기사용량은 작년의 세 배. 올해 그래프 중 유일하게 우상향했다.',
  },
  {
    id: 'ep_08',
    name: '과제 선정 탈락',
    elite: true,
    from: 46,
    to: 50,
    mechanic: '리롤 비용 2배, 연구비 이자 중단',
    flavor: '창의성 우수. 실현 가능성 우수. 연구자 역량 우수. 미선정.',
  },
  {
    id: 'ep_09',
    name: '테뉴어 심사관',
    elite: true,
    from: 46,
    to: 50,
    mechanic: '방어 60% 관통, 주력 무기 피해 반감',
    flavor: '정량 지표를 채웠다. 위원장이 “이제 정성적으로 봅시다”라며 웃었다.',
  },
  {
    id: 'ep_10',
    name: '저자 분쟁 소송',
    elite: true,
    from: 46,
    to: 50,
    mechanic: '적 2명과 피해를 나누며 연구비 흡수',
    flavor: '논문 저자 순서를 정하려고 모였다. 회의록 저자 순서부터 틀어졌다.',
  },
  {
    id: 'ep_11',
    name: '초저온 정전',
    elite: false,
    from: 51,
    to: 55,
    mechanic: '5초간 사거리 30% 감소, 체력 손실',
    flavor: '‘주말 단전 공지’는 주말 내내 전원이 꺼진 교내 게시판에 있었다.',
  },
  {
    id: 'ep_12',
    name: '외부 감사단',
    elite: true,
    from: 51,
    to: 55,
    mechanic: '상태 이상 면역, 유물 1개 10초 봉인',
    flavor: '실험노트의 검은색 잉크가 중간부터 진해진 경위를 소명하란다.',
  },
  {
    id: 'ep_13',
    name: '해외 경쟁랩 스쿱',
    elite: false,
    from: 51,
    to: 55,
    mechanic: '발표 직전에 초고속 돌진',
    flavor: '제목이 우리 논문과 똑같다. 투고 날짜는 어제다. 우리 쪽이 오늘이다.',
  },
  {
    id: 'ep_14',
    name: 'PubPeer 이미지 제보',
    elite: false,
    from: 51,
    to: 55,
    mechanic: '치명타 확률과 공속 감소',
    flavor: '그림 4 오른쪽 위 점에 빨간 네모가 쳐졌다. 공동저자 열일곱 명이 접속했다.',
  },
  {
    id: 'ep_15',
    name: '공동수상 지분전',
    elite: true,
    from: 56,
    to: 60,
    mechanic: '처치 시 수상 후보 3명으로 분열',
    flavor: '기여자 넷이 기념사진을 찍었다. 액자에 들어갈 자리는 셋이다.',
  },
  {
    id: 'ep_16',
    name: '15년 전 데이터 재현성 검증',
    elite: true,
    from: 56,
    to: 60,
    mechanic: '매우 높은 체력으로 전진',
    flavor: '원본은 있다. 그걸 읽을 외장 드라이브를 박물관에서 빌려야 한다.',
  },
  {
    id: 'ep_17',
    name: '스웨덴 스팸 전화',
    elite: false,
    from: 56,
    to: 60,
    mechanic: '사거리 감소, 공격 대기시간 증가',
    flavor: '국제전화라 떨리는 손으로 받았다. 해외 결제가 승인되었다고 한다.',
  },
  {
    id: 'ep_18',
    name: '학계 주류 정설 카르텔',
    elite: true,
    from: 51,
    to: 55,
    mechanic: '무기 1종에 적응해 피해 감소',
    flavor: '정설을 뒤집은 원고를 제출했다. 심사위원 전원이 그 정설의 저자다.',
  },
]

// 앞 여섯 연구실과 열두 유물은 원본 순서다. 각 배열 끝 두 개는 명성으로 해금한다.
export interface LabRule {
  name: string
  buff: string
  debuff: string
  flavor: string
}

export const rules: LabRule[] = [
  {
    name: '신생 열정랩',
    buff: '테크닉 +2 · 경험치 +20%',
    debuff: '시작 연구비 −30% · 할인 없음',
    flavor: '첫 랩미팅 안건은 랩미팅을 할 책상 구매다.',
  },
  {
    name: '초대형 공장랩',
    buff: '시작 +120G · 이자 15% (최대 25G)',
    debuff: '체력 −15 · 교우관계 쿨감 효과 −10%',
    flavor: '입학한 지 1년 반 만에 교수님이 내 이름을 맞혔다.',
  },
  {
    name: '워라밸 방목랩',
    buff: '매 라운드 체력 +5 · 방어 +15%',
    debuff: '경험치 −15% · 테크닉 가격 +10%',
    flavor: '교수님이 내 연구에 간섭하지 않는다. 지난주에 나한테 입학하냐고 물으셨다.',
  },
  {
    name: '웻랩 바이오 명가',
    buff: '웻랩 무기 피해 +20% · 샘플 추가 획득',
    debuff: '매 라운드 시약비 15G',
    flavor: '10마이크로리터는 손목이 기억한다. 비 오는 날엔 특히 그렇다.',
  },
  {
    name: '드라이랩 GPU 부자',
    buff: '광역 범위 +15% · 공속 +12%',
    debuff: '정전·서버 피해 +25%',
    flavor: '서버가 알아서 일한다. 나는 서버가 일하는지 밤새 확인한다.',
  },
  {
    name: '정치·인맥 중심랩',
    buff: '상점 20% 할인 · 감속 효과 +20%',
    debuff: '기본 공격력 −10% · 리뷰어 증가',
    flavor: '첫 학회에서 내 포스터보다 만찬 좌석 배치도를 더 오래 봤다.',
  },
  {
    name: '대물림 장비실',
    buff: '첫 무기 레벨 +1',
    debuff: '체력 −15',
    flavor: '졸업생이 장비와 함께 400쪽짜리 스캔본을 남겼다. 홀수 쪽만 있다.',
  },
  {
    name: '산학 밀착랩',
    buff: '매 라운드 연구비 +10G',
    debuff: '적 이동속도 +5%',
    flavor: '입금일이 당겨졌다. 실적 보고일은 더 많이 당겨졌다.',
  },
]

export interface Relic {
  name: string
  effect: string
  rarity: 'common' | 'rare' | 'legendary'
  flavor: string
}

export const relics: Relic[] = [
  {
    name: '무한 리필 아이스 아메리카노',
    rarity: 'common',
    effect: '공속 +10% · 최대 체력 +10',
    flavor: '학생증 바코드보다 카페 쿠폰 바코드가 더 닳았다.',
  },
  {
    name: '보정된 마이크로파이펫',
    rarity: 'common',
    effect: '단일 치명타 확률 +12%p · 테크닉 +1',
    flavor: '측정값이 일치했다. 지난 2년간 손을 의심받은 나도 사과받고 싶다.',
  },
  {
    name: '노이즈 캔슬링 헤드폰',
    rarity: 'common',
    effect: '받는 피해 −10% · 탄막 회피 8%',
    flavor: '등 뒤에서 어깨를 두드리는 지도교수님은 차단하지 못한다.',
  },
  {
    name: 'Ctrl+S 자동 저장 스크립트',
    rarity: 'common',
    effect: '라운드마다 첫 무기 봉인 방지',
    flavor: '날아간 초고 36쪽이 남긴 조건반사.',
  },
  {
    name: '영수증 정리 파일철',
    rarity: 'common',
    effect: '처치 연구비 +12% · 정산 감사 피해 −25%',
    flavor: '감열지보다 내 졸업이 늦을 줄 알고 복사해 뒀다.',
  },
  {
    name: '완벽한 리버틀 템플릿',
    rarity: 'rare',
    effect: '리뷰어·정예 피해 +25% · 영어 +2',
    flavor: '“귀중한 지적에 감사드립니다.” 마침표를 찍고 복도에 두 바퀴 다녀왔다.',
  },
  {
    name: '비상용 드라이아이스 박스',
    rarity: 'rare',
    effect: '냉동고·정전 적 속도 −40% · 피해 1회 방지',
    flavor: '주말 당직표에 사람 이름 대신 드라이아이스 잔량을 적기 시작했다.',
  },
  {
    name: '개인용 SSH 터널링 키',
    rarity: 'rare',
    effect: '사거리 +15% · 은신한 적 탐지',
    flavor: '집에서도 접속된다. 집에서도 접속하라고 한다.',
  },
  {
    name: '단독 1저자 확약서',
    rarity: 'rare',
    effect: '정예·보스 처치 보상 강탈 방지',
    flavor: '“말로 했잖아.” 맞다. 그래서 바로 회의록을 돌렸다.',
  },
  {
    name: '테뉴어 통과 도장',
    rarity: 'legendary',
    effect: '임용 후 공격·방어 +30% · 체력 40%로 1회 부활',
    flavor: '이제 하고 싶은 연구를 마음껏 할 수 있다. 위원회 일곱 개가 끝나면.',
  },
  {
    name: '네이처 자매지 게재 승인',
    rarity: 'legendary',
    effect: '경험치 +40% · 상점 20% 할인 · 성과운 +3',
    flavor: '열여섯 달 동안 기다린 메일이 스팸함에서 닷새를 더 보냈다.',
  },
  {
    name: '든든한 1년차 수제자',
    rarity: 'legendary',
    effect: '수제자 자동 공격 · 공속과 쿨타임 18% 개선',
    flavor: '내가 보낸 매뉴얼에 색인을 달아서 돌려줬다. 다음 달부터 이 친구한테 배운다.',
  },
  {
    name: '교내 카페 교직원 카드',
    rarity: 'rare',
    effect: '긴급 회복 비용 25% 할인',
    flavor: '“선생님, 늘 드시던 대로 네 샷이요?”',
  },
  {
    name: '심사위원 예상 질문집',
    rarity: 'legendary',
    effect: '보스에게 주는 피해 +25%',
    flavor: '표지에는 3판이라 적혀 있다. 초판의 오타까지 그대로다. 질문도 그대로다.',
  },
]

// 체력과 능력치, 연구비와 성과운을 분리한다. % 값은 정수 단위다.
// extra는 enemies의 0 기반 인덱스로, 다음 전투에 해당 적을 둘 더 보낸다.
export type Effect = Partial<
  Record<
    | 'tech'
    | 'english'
    | 'mental'
    | 'network'
    | 'funding'
    | 'hp'
    | 'gold'
    | 'haste'
    | 'rare'
    | 'extra'
    | 'review'
    | 'promotion',
    number
  >
>

type EventChoice = { label: string; outcome: string; effect: Effect }
export interface EventCard {
  title: string
  phase: 'student' | 'prof'
  situation: string
  choices: [EventChoice, EventChoice]
}

export const events: EventCard[] = [
  {
    title: '금요일 저녁의 급한 부탁',
    phase: 'student',
    situation:
      '17시 55분, 가방을 챙기는데 톡이 왔다. “월요일 발표 자료 좀 다듬어 줄래?” 첫 장을 열었더니 제목만 있다.',
    choices: [
      {
        label: '주말에 슬라이드를 완성한다',
        effect: { tech: 2, english: 1, hp: -15 },
        outcome: '월요일 아침 9시 2분. “주말에 생각해 봤는데 방향을 좀 바꾸자.”',
      },
      {
        label: '월요일에 확인한다고 답한다',
        effect: { hp: 10, network: -1 },
        outcome: '주말은 지켰다. 월요일 면담 일시가 오전 7시 30분으로 바뀌었다.',
      },
    ],
  },
  {
    title: '공동 1저자 제안',
    phase: 'student',
    situation:
      '졸업을 앞둔 선배를 공동 1저자로 넣자는 제안이 왔다. 내 이름이 먼저 올라가는 건 보장해 준다고 한다.',
    choices: [
      {
        label: '순서를 확정하고 수락한다',
        effect: { network: 2, gold: 50, tech: -1 },
        outcome: '오늘부터 내 논문을 소개할 때마다 “별표는 동등 기여입니다” 한 문장이 더 든다.',
      },
      {
        label: '기여 기록을 들고 면담한다',
        effect: { tech: 2, hp: 5, network: -2 },
        outcome: '단독 1저자가 됐다. 단톡방의 점심 주문에서도 단독이 됐다.',
      },
    ],
  },
  {
    title: '의문의 공동계좌 안내',
    phase: 'student',
    situation: '오리엔테이션 마지막 장에 회비 계좌가 떴다. 장비 수리비와 회식비를 신입생 월급에서 걷는단다.',
    choices: [
      {
        label: '일단 내고 증빙을 모은다',
        effect: { gold: -80, network: 1, rare: 20 },
        outcome: '통장은 가벼워지고 날짜별 캡처 폴더는 묵직해졌다.',
      },
      {
        label: '회비 근거를 서면으로 요청한다',
        effect: { gold: 60, hp: 5, network: -2, haste: 10 },
        outcome: '회비 안내 글이 사라졌다. 신입생 업무표에 내 이름이 세 번 올라갔다.',
      },
    ],
  },
  {
    title: '새벽 두 시의 인큐베이터',
    phase: 'student',
    situation:
      '마감 하루 전, 플레이트 여섯 개 중 두 개가 탁해졌다. 당장 보고할 결과도 필요하고 깨끗한 데이터도 필요하다.',
    choices: [
      {
        label: '모두 폐기하고 처음부터 다시 한다',
        effect: { tech: 2, hp: -10, gold: -40 },
        outcome: '일출을 보며 오염원을 찾았다. 손에서는 금요일까지 소독약 냄새가 났다.',
      },
      {
        label: '남은 네 개를 예비 결과로 보고한다',
        effect: { gold: 70, extra: 4 },
        outcome: '발표는 끝났다. 남은 플레이트 안에서 뒤풀이가 시작됐다.',
      },
    ],
  },
  {
    title: '학부연구생 멘토링',
    phase: 'student',
    situation: '내 옆자리에 신입이 앉았다. “선배님, 이 매뉴얼은 왜 3페이지부터 시작해요?”',
    choices: [
      {
        label: '빠진 두 쪽을 함께 써 본다',
        effect: { network: 2, gold: 40, tech: -1 },
        outcome: '신입이 진학을 결심했다. 드디어 매뉴얼 첫 장에 내 이름이 들어갔다.',
      },
      {
        label: 'PDF를 보내고 내 실험에 집중한다',
        effect: { tech: 2, network: -1, hp: -10 },
        outcome: '두 시간 뒤 메시지가 왔다. “선배님, 버퍼에서 술 냄새가 나요.”',
      },
    ],
  },
  {
    title: '오픈소스 코드의 배신',
    phase: 'student',
    situation:
      '마감 사흘 전, 비교 실험 코드가 멈췄다. 마지막 답변이 7년 전인 이슈에 어제 “저도요”가 하나 더 달렸다.',
    choices: [
      {
        label: '옛 실행 환경을 복원한다',
        effect: { tech: 2, english: 1, hp: -10 },
        outcome: '새벽 네 시에 돌아갔다. 이제 지구에서 두 번째로 이 코드가 돌아가는 컴퓨터다.',
      },
      {
        label: '비교군을 바꾸고 한계를 밝힌다',
        effect: { english: 2, hp: 5, review: 10 },
        outcome: '한계 문단만 여덟 줄이다. 리뷰어 2번이 노란색으로 전부 칠했다.',
      },
    ],
  },
  {
    title: '디펜스 직전의 1년만 더',
    phase: 'student',
    situation: '졸업 서류를 내러 갔더니 후속 과제 일정표가 먼저 펼쳐졌다. 내 이름은 내년 12월까지 적혀 있다.',
    choices: [
      {
        label: '서류 제출 일정을 확정한다',
        effect: { hp: 15, promotion: 120, network: -2 },
        outcome: '세 번째 면담에서 드디어 서명을 받았다. 펜을 내가 가져간 게 통했다.',
      },
      {
        label: '인건비와 추천서를 조건으로 남는다',
        effect: { gold: 150, tech: 2, hp: -15 },
        outcome: '월급이 올랐다. 책상에 붙인 졸업 디데이도 세 자릿수로 돌아왔다.',
      },
    ],
  },
  {
    title: '신임교수의 첫 면담',
    phase: 'prof',
    situation:
      '첫 지원자가 주 40시간, 주말 연락 금지, 2년 졸업 계획을 제시했다. 내가 학생 때 적어 둔 소원 목록과 같다.',
    choices: [
      {
        label: '연차별 목표를 함께 정한다',
        effect: { network: 2, hp: 10, tech: -1 },
        outcome: '지원자가 늘었다. 금요일 저녁의 나는 월요일 예약 발송 버튼과 친해졌다.',
      },
      {
        label: '기존 연구 일정을 고수한다',
        effect: { tech: 2, network: -1, extra: 18 },
        outcome: '계획표대로 내가 출근하고 내가 실험하고 내가 불을 껐다. 후기가 두 개 달렸다.',
      },
    ],
  },
  {
    title: '익명 연구실 후기',
    phase: 'prof',
    situation:
      '“신생랩 비추. 커피는 교수님 것만 있어요.” 이름은 가렸지만 사진 속 머그잔에 내 얼굴이 인쇄돼 있다.',
    choices: [
      {
        label: '공용 커피머신을 들인다',
        effect: { gold: -100, hp: 10, network: 2 },
        outcome: '다음 학기 후기 첫 문장이 바뀌었다. “요즘 라테도 돼요.”',
      },
      {
        label: '익명으로 장문의 해명을 쓴다',
        effect: { hp: -15, extra: 18 },
        outcome: '“교수님, 마지막에 자동 서명 붙었어요.” 답글이 추천 1위에 올랐다.',
      },
    ],
  },
  {
    title: '사흘째 연락 없는 석사생',
    phase: 'prof',
    situation:
      '내일 중간 발표를 맡은 학생이 사흘째 연락이 없다. 공유 폴더에는 발표 파일 대신 바탕화면 바로가기만 하나 있다.',
    choices: [
      {
        label: '안부를 묻고 직접 발표를 준비한다',
        effect: { english: 2, hp: -25 },
        outcome: '발표는 끝냈다. 일주일 뒤 학생에게서 면담 신청이 왔다. 제목은 ‘앞으로의 진로’다.',
      },
      {
        label: '포닥에게 발표를 재배정한다',
        effect: { tech: 2, gold: -60, network: -2 },
        outcome: '포닥이 발표를 잘 마쳤다. 발표 직후 영문 추천서 양식을 보내 왔다.',
      },
    ],
  },
  {
    title: '대형 공동과제 제안',
    phase: 'prof',
    situation: '컨소시엄에 들어오라는 연락을 받았다. 내 연구비도 늘지만 월례 회의가 매주 열린다고 한다.',
    choices: [
      {
        label: '연구비를 확보하고 합류한다',
        effect: { gold: 250, network: 2, hp: -15 },
        outcome: '통장에 숨통이 트였다. 첫 회의 안건은 다음 회의를 언제 할지였다.',
      },
      {
        label: '내 논문에 집중한다',
        effect: { tech: 2, english: 2, gold: -50 },
        outcome: '논문 초고가 나왔다. 시약 구매 결재창 앞에서 과제 제안 메일을 다시 열어 봤다.',
      },
    ],
  },
  {
    title: '성적 이의신청',
    phase: 'prof',
    situation:
      '“대학원 진학에 지장이 있어 B+를 A0로 올려 주세요.” 첨부된 지원 희망 연구실 목록에 우리 랩이 있다.',
    choices: [
      {
        label: '채점 기준표를 공개한다',
        effect: { hp: 10, extra: 21 },
        outcome: '양심은 지켰다. 강의평가 주관식 두 칸이 글자 수 제한까지 꽉 찼다.',
      },
      {
        label: '전원에게 추가 과제를 열어 준다',
        effect: { network: 1, tech: -1, hp: -5 },
        outcome: '화해의 대가로 내 주말에 PDF 48개가 들어왔다.',
      },
    ],
  },
  {
    title: '학회 포스터 수하물',
    phase: 'student',
    situation: '공항에서 포스터 통이 안 나온다. 내일 발표장 옆 인쇄소는 급행료를 받는다고 한다.',
    choices: [
      {
        label: '현지에서 다시 인쇄한다',
        effect: { gold: -60, english: 2 },
        outcome: '포스터를 붙이고 보니 양쪽 여백까지 유창한 현지어로 출력됐다.',
      },
      {
        label: '숙소에서 A4로 나눠 붙인다',
        effect: { tech: 1, network: 1, hp: -12 },
        outcome: '세 나라 대학원생이 테이프를 빌려줬다. 국제 공동연구의 첫 성과다.',
      },
    ],
  },
  {
    title: '파일명 끝의 진짜최종',
    phase: 'student',
    situation: '공동저자 네 명이 수정본을 동시에 보냈다. 모두 파일명에 ‘이걸로제출’을 붙였다.',
    choices: [
      {
        label: '수정 이력부터 한 줄씩 대조한다',
        effect: { tech: 1, english: 1, hp: -10 },
        outcome: '네 파일에서 살아남은 문장은 연구비 사사 한 줄이었다.',
      },
      {
        label: '공유 문서에서 다 같이 고친다',
        effect: { network: 2, haste: 8 },
        outcome: '커서 네 개가 한 문장에 모였다. 동사가 다섯 번 바뀌고 사라졌다.',
      },
    ],
  },
  {
    title: '영문 교정 견적서',
    phase: 'student',
    situation: '교정료가 단어당 과금이다. 본문에서 very를 모두 찾아 보니 한 끼 값이 나온다.',
    choices: [
      {
        label: '군더더기를 직접 지운다',
        effect: { english: 2, gold: 25, hp: -8 },
        outcome: '논문이 두 쪽 짧아졌다. 교수님이 힘을 실어야 한다며 very를 하나 넣었다.',
      },
      {
        label: '동료와 초록을 바꿔 읽는다',
        effect: { network: 2, mental: 1, gold: -30 },
        outcome: '커피 두 잔으로 서로의 오타를 열세 개씩 찾았다. 결론은 둘 다 처음 읽었다.',
      },
    ],
  },
  {
    title: '세계 석학 초청 강연',
    phase: 'prof',
    situation: '화상 강연 초대장에 시간대가 빠졌다. 주최 측의 오후 세 시가 우리 연구실 새벽 세 시다.',
    choices: [
      {
        label: '실시간 질의응답까지 맡는다',
        effect: { network: 2, funding: 1, hp: -18 },
        outcome: '질문자가 반가워서 화면을 키웠다. 옆 연구실 교수님이다.',
      },
      {
        label: '녹화 강연과 자막을 보낸다',
        effect: { english: 2, gold: -45 },
        outcome: '자동 자막이 내 이름을 신종 단백질로 번역했다. 벌써 인용 문의가 왔다.',
      },
    ],
  },
  {
    title: '학회장 명찰의 작은 글씨',
    phase: 'prof',
    situation: '기조 강연자인 줄 알았는데 좌장도 나다. 첫 발표자가 15분 늦는다는 연락이 왔다.',
    choices: [
      {
        label: '내 발표를 두 배로 늘린다',
        effect: { english: 2, tech: 1, hp: -15 },
        outcome: '학생 때 아까워서 못 버린 보충 슬라이드 43장이 드디어 빛을 봤다.',
      },
      {
        label: '커피 휴식을 앞당긴다',
        effect: { gold: -55, hp: 15, network: 1 },
        outcome: '박수가 나왔다. 이번 학회에서 가장 큰 박수였다.',
      },
    ],
  },
  {
    title: '은퇴한 서버와의 재회',
    phase: 'prof',
    situation: '오래전 논문의 원본 데이터 요청이 왔다. 파일 이름은 졸업생이 기르던 고양이 이름이었다고 한다.',
    choices: [
      {
        label: '졸업생 동문회를 긴급 소집한다',
        effect: { network: 2, tech: 1, gold: -80 },
        outcome: '고양이 이름은 나비였다. 파일은 nabi_final2_real.zip이었다.',
      },
      {
        label: '직접 백업 목록을 뒤진다',
        effect: { mental: 1, tech: 1, hp: -15 },
        outcome: '파일을 발견했다. 압축 암호 힌트는 ‘우리 집 둘째 고양이’다.',
      },
    ],
  },
]

// 전투 말풍선은 한 번에 읽히게 짧게, 승진 대사는 새 직급의 첫 장면으로 작성했다.
export const combatStudent: string[] = [
  '조금만이 몇 쪽이지?',
  '일단 저장. 한 번 더 저장.',
  '내 샘플 누가 옮겼어?',
  '웬일로 오차가 없지?',
  '아, 빈 파일 읽었다.',
  '내 이름 옆 별표 어디 갔지?',
  '영하 80도도 출근을 부른다.',
  '예약표에 내 이름이 없어!',
  '에러는 없는데 결과도 없네.',
  '중간 발표만 세 번째다.',
  '이번엔 대조군이 이겼다.',
  '카페인도 연구비 되나요?',
  '최종본만 한 폴더야.',
  '금요일엔 톡을 열지 말자.',
  '열람 1. 답장 0.',
  '첫차도 막차도 같은 기사님.',
  '검토 중이 벌써 한 학기다.',
  '왜 나만 감사의 글에 있지?',
  '주말이 몇 시간 남았더라?',
  '저자 순서부터 저장해 두자.',
]

export const combatProf: string[] = [
  '회의 날짜 잡는 회의라니.',
  '내 사인 도장 누가 봤나?',
  '이번 달 월급부터 맞추자.',
  '왜 내 과제만 미선정이지?',
  '답장했는데 나한테 보냈네.',
  '강의실이 또 바뀌었나?',
  '출석부에 내 이름이 왜?',
  '실적 한 줄에 별첨 여덟 개.',
  '내 강의평가는 내가 안 본다.',
  '올해도 신진은 아니라네.',
  '이 그래프 만든 학생 졸업했지?',
  '아차, 아직 마이크 켜져 있다.',
  '나도 저 말 듣기 싫었는데.',
  '세금계산서 날짜가 하루 늦어!',
  '학회 갈 땐 영수증 두 장씩.',
  '연구는 방학에 하기로 했지.',
  '논문 한 편, 계정은 다섯 개.',
  '학생한테 예약 발송. 월요일.',
  '상도 세금계산서 끊어야 하나?',
  '국제전화 차단부터 풀자.',
]

// 10, 20, 30, 40, 45, 50, 55, 60라운드 순. 이름은 화면에 넣을 때 치환한다.
export const bossIntros: string[] = [
  '{name} 학생, 마지막 질문입니다. 졸업하고 싶은 시점이 벌써 정해져 있나요?',
  '{name} 학생, 이 그래프의 별표는 통계적 유의성인가요, 간절함인가요?',
  '{name} 박사, 졸업장에 잉크도 안 말랐는데 딱 1년만 더 있지?',
  '{name} 님, 사소한 수정입니다. 새 실험 열두 개만 추가해 주세요.',
  '{name} 교수님, 2년 전 커피 4,500원 건입니다. 참석자 전원 서명은요?',
  '{name} 교수님, 세계 최초라는 건 알겠는데 왜 아직 아무도 인용하지 않았죠?',
  '{name} 교수님, 정설을 뒤집으셨군요. 그 정설을 세운 분들을 심사에 모셨습니다.',
  '{name} 교수님, 스톡홀름입니다. 15년 전 그림 2의 원본을 열어 주시겠어요?',
]

export const promotionLines: string[] = [
  '학부연구생이 됐다. 출입증보다 빨리 단톡방 초대가 왔다.',
  '석사과정에 합격했다. 가운은 새것이고 의자는 선배가 물려줬다.',
  '박사과정 첫날, 신입이 나한테 졸업하는 법을 물었다.',
  '포닥이 됐다. 명찰은 영어로 바뀌고 마감은 두 시간대에서 온다.',
  '조교수 임용장을 받았다. 첫 결재 서류가 내 책상 구매 요청서다.',
  '부교수가 됐다. 이제 내 과제 탈락 사유를 쓴 분과 같은 위원회에 앉는다.',
  '정교수 명패가 왔다. 문 앞에 붙이고 첫 회의에 가느라 못 보고 나왔다.',
  '세계적 석학이 됐다. 초청 강연 약력에 드디어 내 사진이 제대로 실렸다.',
]
