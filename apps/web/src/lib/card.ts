/** 떠 있는 카드: 테두리 없이 크게 둥근 흰 판 + 아주 옅은 그림자. */
export const card = 'rounded-[24px] bg-paper shadow-card';

/**
 * 누를 수 있는 카드: 마우스를 올리면 살짝 떠오르며 그림자가 퍼지고, 누르면 아주 조금 작아진다.
 * 움직임 줄이기 설정이면 이동 없이 그림자만 바뀐다.
 */
export const cardInteractive =
  'cursor-pointer transition-[translate,scale,box-shadow] duration-200 ease-out hover:shadow-card-hover motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.99]';

/** 카드 목록 */
export const cardList = 'flex flex-col gap-3 px-3 py-4 sm:px-4';

/** 입력칸: 옅은 테두리, 누르면 코랄 빛 테두리. */
export const field =
  'rounded-2xl border border-line bg-paper outline-none transition placeholder:text-muted focus:border-accent/50 focus:ring-4 focus:ring-accent/10';

/** 배틀 표면: 피치→버터 그라데이션 */
export const battleSurface = 'bg-linear-135 from-pop-peach to-pop-yellow text-on-pop';
