import type { Category, Role } from '@prisma/client';

export interface SeedUser {
  handle: string;
  displayName: string;
  bio: string;
  role: Role;
}

export interface SeedPost {
  author: string;
  category: Category;
  body: string;
  youtubeUrl?: string;
  comments?: { author: string; body: string }[];
  likedBy?: string[];
}

export const SEED_USERS: SeedUser[] = [
  { handle: 'sfe_official', displayName: 'SFE 운영진', bio: '공개된 입시·공부 정보를 짧게 정리해 올려요.', role: 'ADMIN' },
  { handle: 'snu_senior', displayName: '공대 2학년 선배', bio: '일반고 내신 2점대에서 수시로 합격. 경험담 위주로 써요.', role: 'USER' },
  { handle: 'jungsi_win', displayName: '정시러 선배', bio: '재수로 정시 합격. 수능 공부법 공유합니다.', role: 'USER' },
  { handle: 'career_note', displayName: '진로노트', bio: '학과·직업 탐색 이야기를 나눠요.', role: 'USER' },
];

// 날짜·수치는 해마다 달라질 수 있어 "보통", "경" 등으로 일반화했다. 정확한 일정은 각 기관 공지를 확인.
export const SEED_POSTS: SeedPost[] = [
  { author: 'sfe_official', category: 'ADMISSION', body: '📌 입시 1년 흐름 한 장 요약\n3월 학평 → 6월 모평 → 9월 모평 + 수시 원서 → 11월 수능 → 12월~1월 정시 원서.\n지금 내가 어디쯤인지부터 확인해 보세요.', likedBy: ['snu_senior', 'jungsi_win'] },
  { author: 'sfe_official', category: 'ADMISSION', body: '수시는 최대 6장, 정시는 가·나·다군 각 1장씩 최대 3장.\n둘 다 쓸 수 있지만, 수시에 합격하면 (등록 여부와 상관없이) 정시 지원은 못 해요.', comments: [{ author: 'jungsi_win', body: '이거 모르고 수시 상향만 6장 쓰는 친구들 많았어요 ㅠ' }] },
  { author: 'sfe_official', category: 'ADMISSION', body: '6월·9월 모의평가는 수능 출제기관이 직접 내는 시험이라 "올해 수능 난이도 힌트"로 많이 봐요.\n점수보다 틀린 유형 정리가 더 중요!' },
  { author: 'sfe_official', category: 'ADMISSION', body: '수시 원서 접수는 보통 9월 중순.\n여름방학 끝나기 전에 ① 학생부 최종 점검 ② 지원 후보 대학 리스트 ③ 자소서/면접 필요 여부를 정리해 두세요.' },
  { author: 'sfe_official', category: 'ADMISSION', body: '"수능 최저학력기준" = 수시 합격하려면 수능에서 최소 이 등급은 받아야 한다는 조건.\n최저를 못 맞춰 떨어지는 경우가 꽤 많아요. 지원 전에 꼭 확인!' },
  { author: 'sfe_official', category: 'STUDY', body: '공부 시작이 막막할 때: 오늘 할 일을 "30분 단위 3개"로만 적어보세요.\n계획이 작을수록 실행률이 올라가요.', likedBy: ['career_note'] },
  { author: 'sfe_official', category: 'STUDY', body: '오답노트 꿀팁\n문제를 다시 베끼지 말고 "왜 틀렸는지 한 줄 + 다음엔 어떻게 볼지 한 줄"만.\n쓰는 시간보다 다시 보는 시간이 중요해요.' },
  { author: 'sfe_official', category: 'STUDY', body: 'EBS 무료 강의는 수능 연계 교재와 함께 보면 효율이 좋아요.\n인강은 1.2~1.5배속 + 멈추고 직접 풀어보기가 핵심.' },
  { author: 'sfe_official', category: 'CAREER', body: '학과 고를 때 "그 과에서 1학년 때 뭘 배우는지" 커리큘럼을 꼭 찾아보세요.\n과 이름만 보고 갔다가 생각과 달라서 반수하는 경우가 많아요.' },
  { author: 'sfe_official', category: 'CAREER', body: '커리어넷·워크넷 같은 공공 진로 사이트에 무료 적성검사가 있어요.\n결과를 정답으로 보기보단, 관심 분야를 좁히는 출발점으로 써보세요.' },
  { author: 'snu_senior', category: 'ADMISSION', body: '일반고 내신 2점대 수시 후기\n결국 학생부는 "한 가지 관심사를 3년 동안 어떻게 키웠는지"가 보이면 돼요. 활동 개수보다 연결고리!', likedBy: ['career_note', 'jungsi_win'], comments: [{ author: 'career_note', body: '연결고리 진짜 공감합니다' }] },
  { author: 'snu_senior', category: 'STUDY', body: '6모 국어 3등급 → 수능 1등급, 바꾼 건 딱 하나.\n지문 읽고 바로 문제 X, 문단마다 핵심 한 단어씩 메모하고 풀기. 처음엔 느린데 한 달이면 빨라져요.', likedBy: ['sfe_official', 'jungsi_win', 'career_note'] },
  { author: 'snu_senior', category: 'STUDY', body: '내신 기간엔 교과서+학교 프린트가 1순위. 시중 문제집은 그다음.\n선생님이 수업 때 "이거 중요해" 한 건 무조건 나와요.' },
  { author: 'snu_senior', category: 'CAREER', body: '공대 와서 느낀 점: 수학(특히 미적분)을 고등학교 때 제대로 해둔 게 제일 도움 됐어요.\n코딩은 대학 와서 시작해도 충분!' },
  { author: 'snu_senior', category: 'ADMISSION', body: '면접 준비는 내 학생부를 남이 읽는다고 생각하고 "이건 왜 했어요?" 질문을 스스로 30개 만들어 보기.\n답을 외우지 말고 키워드만.' },
  { author: 'jungsi_win', category: 'STUDY', body: '재수하면서 깨달은 것: 수학은 "새 문제 많이"보다 "틀린 문제 3번 다시"가 점수를 올려요.', likedBy: ['snu_senior'] },
  { author: 'jungsi_win', category: 'STUDY', body: '영어 절대평가라 방심하기 쉬운데, 2등급과 1등급은 대학 선택지가 꽤 달라져요.\n하루 지문 3개라도 매일!' },
  { author: 'jungsi_win', category: 'ADMISSION', body: '정시는 "백분위 / 표준점수 / 반영 비율" 대학마다 계산법이 달라요.\n같은 점수여도 어디선 유리하고 어디선 불리할 수 있음.', comments: [{ author: 'sfe_official', body: '대학별 환산 방식은 각 대학 모집요강에서 확인할 수 있어요!' }] },
  { author: 'jungsi_win', category: 'STUDY', body: '수능 한 달 전부터는 실제 시험 시간표대로 하루 생활해보기.\n아침 8시 40분 국어에 머리가 깨어 있게 기상 시간 맞추는 게 진짜 중요해요.' },
  { author: 'jungsi_win', category: 'CAREER', body: '재수 고민 중이라면: "왜 실패했는지"를 구체적으로 적을 수 있으면 해볼 만하고, 막연하면 한 번 더 생각해 보세요.\n1년은 생각보다 길어요.' },
  { author: 'career_note', category: 'CAREER', body: '진로를 아직 못 정해도 괜찮아요.\n대신 "싫은 것"부터 지워보세요. 사람 많이 만나는 일, 앉아서 하는 일, 숫자 다루는 일… 하나씩 지우면 남는 게 보여요.', likedBy: ['snu_senior', 'sfe_official'] },
  { author: 'career_note', category: 'CAREER', body: '관심 직업이 생기면 그 일을 하는 사람의 하루 브이로그를 찾아보세요.\n멋있어 보이는 순간 말고 "지루한 시간"이 견딜 만한지가 핵심.' },
  { author: 'career_note', category: 'CAREER', body: '문과 → 개발자, 이과 → 기획자. 생각보다 많아요.\n고등학교 계열이 평생 진로를 정하지 않아요.' },
  { author: 'career_note', category: 'STUDY', body: '폰 때문에 집중 안 될 때: 공부할 땐 폰을 "다른 방"에.\n같은 책상 위에 뒤집어 두는 것만으로도 집중력이 떨어진다는 얘기가 있어요.' },
  { author: 'career_note', category: 'ADMISSION', body: '학교 진로 선생님 상담 적극 활용하세요! 무료인데 생각보다 정보 많이 갖고 계세요.\n학원 컨설팅 전에 먼저 가보기.', comments: [{ author: 'snu_senior', body: '저도 진로쌤 덕분에 원서 방향 잡았어요' }] },
];
