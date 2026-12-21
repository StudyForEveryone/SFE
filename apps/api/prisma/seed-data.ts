import type { Role } from '@prisma/client';

export interface SeedUser {
  handle: string;
  displayName: string;
  bio: string;
  role: Role;
}

export interface SeedPost {
  author: string;
  body: string;
  youtubeUrl?: string;
  comments?: { author: string; body: string }[];
  likedBy?: string[];
}

/** 예전(교육 커뮤니티 시절) 시드 계정. 다시 시드할 때 함께 지운다. */
export const LEGACY_SEED_HANDLES = ['snu_senior', 'jungsi_win', 'career_note'];

export const SEED_USERS: SeedUser[] = [
  { handle: 'sfe_official', displayName: 'SFE', bio: 'SFE 소식과 공지를 올려요.', role: 'ADMIN' },
  { handle: 'mango_daily', displayName: '망고', bio: '고양이 두 마리랑 사는 카페 순례자 ☕🐈', role: 'USER' },
  { handle: 'run_with_jun', displayName: '준', bio: '아침 러닝 300일째. 같이 뛸 사람 구해요 🏃', role: 'USER' },
  { handle: 'night_playlist', displayName: '새벽 플리', bio: '잠 안 올 때 듣는 노래만 모아요 🎧', role: 'USER' },
  { handle: 'doodle_yeon', displayName: '연', bio: '하루 한 장 낙서하기 ✏️', role: 'USER' },
];

export const SEED_POSTS: SeedPost[] = [
  { author: 'sfe_official', body: 'SFE에 온 걸 환영해요 👋\n길게 쓰지 않아도 괜찮아요. 오늘 있었던 일, 방금 든 생각, 아무거나 가볍게 남겨 주세요.', likedBy: ['mango_daily', 'run_with_jun', 'night_playlist', 'doodle_yeon'] },
  { author: 'mango_daily', body: '고양이가 키보드 위에서 자는 바람에 과제 파일 이름이 "ㅓㅓㅓㅓㅓㅓㅓ"가 됨', likedBy: ['doodle_yeon', 'night_playlist', 'run_with_jun'], comments: [{ author: 'doodle_yeon', body: '고양이가 대신 써준 거네요 ㅋㅋㅋ' }, { author: 'mango_daily', body: '내용은 제가 쓴 것보다 나을지도…' }] },
  { author: 'run_with_jun', body: '오늘 새벽 5km 완주!\n해 뜨기 직전 하늘 색이 진짜 미쳤다. 이 맛에 일찍 일어남', likedBy: ['mango_daily'] },
  { author: 'night_playlist', body: '비 오는 날엔 볼륨 반만 올리고 창문 살짝 열어두기.\n빗소리가 반주가 됨 🌧️', likedBy: ['doodle_yeon', 'mango_daily'] },
  { author: 'doodle_yeon', body: '오늘의 낙서: 지하철에서 졸던 아저씨의 모자 ✏️\n그리는 동안 세 정거장 지나침', comments: [{ author: 'run_with_jun', body: '세 정거장은 좀 치명적인데요' }] },
  { author: 'mango_daily', body: '동네에 새로 생긴 카페 갔는데 사장님이 라떼 아트로 우리 고양이 그려주심…\n단골 확정', likedBy: ['night_playlist'] },
  { author: 'run_with_jun', body: '러닝 앱이 "오늘은 쉬는 날"이라고 해서 쉼.\n앱 말은 잘 듣는 편' },
  { author: 'night_playlist', body: '잠 안 오는 사람 손 🙋\n지금 듣는 노래 하나씩 적고 가요', comments: [{ author: 'doodle_yeon', body: '저는 오늘 가사 없는 피아노곡만 돌려 듣는 중' }, { author: 'mango_daily', body: '고양이 골골송 라이브로 듣는 중입니다' }] },
  { author: 'doodle_yeon', body: '친구가 "그림 하나 그려줘" 해서 30분 그렸는데\n그 친구 프사 됨 🥹 뿌듯', likedBy: ['mango_daily', 'night_playlist', 'run_with_jun'] },
  { author: 'sfe_official', body: '📢 하단에 이용약관·개인정보처리방침 링크가 생겼어요.\nSFE는 이메일을 저장하지 않아요.' },
  { author: 'mango_daily', body: '오늘의 TMI: 아이스 아메리카노를 겨울에도 먹는 사람 = 나', comments: [{ author: 'run_with_jun', body: '얼죽아는 계절을 타지 않죠' }] },
  { author: 'run_with_jun', body: '처음 뛰는 사람한테 팁 하나: 빨리 말고 "대화할 수 있는 속도"로.\n숨 안 차야 오래 감' },
  { author: 'night_playlist', body: '버스 맨 뒷자리 창가 + 이어폰 + 노을\n= 뮤비 주인공 된 기분', likedBy: ['doodle_yeon'] },
  { author: 'doodle_yeon', body: '빈 노트 첫 장은 왜 이렇게 아까울까\n결국 두 번째 장부터 쓰는 사람 나만 그래?', likedBy: ['mango_daily', 'night_playlist'], comments: [{ author: 'night_playlist', body: '첫 장은 장식용이에요 원래' }] },
  { author: 'mango_daily', body: '주말 계획: 아무 계획 없기', likedBy: ['run_with_jun', 'night_playlist', 'doodle_yeon'] },
];
