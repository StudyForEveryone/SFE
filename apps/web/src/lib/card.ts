/** 스티커 카드: 둥근 모서리 + 잉크 테두리 + 한쪽으로 밀린 그림자. */
export const card = 'rounded-[20px] border-2 border-ink bg-paper shadow-sticker';

/**
 * 누를 수 있는 카드: 마우스를 올리면 살짝 떠오르며 그림자가 길어지고, 누르면 눌린다.
 * 움직임 줄이기 설정이면 이동 없이 그림자만 바뀐다.
 */
export const cardInteractive =
  'cursor-pointer transition-[translate,box-shadow] duration-150 ease-out hover:shadow-sticker-hover active:shadow-sticker-press motion-safe:hover:-translate-x-0.5 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-x-0.5 motion-safe:active:translate-y-0.5';

/** 카드 목록: 그림자가 겹치지 않게 간격을 넉넉히. */
export const cardList = 'flex flex-col gap-4 px-3 py-4 sm:px-4';
