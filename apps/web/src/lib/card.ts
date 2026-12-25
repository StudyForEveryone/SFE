/** 떠 있는 카드: 둥근 모서리 + 부드러운 그림자 (다크 모드에서는 얇은 테두리 빛). */
export const card = 'rounded-[20px] bg-paper shadow-card';

/** 누를 수 있는 카드: 마우스를 올리면 살짝 커지고 그림자가 깊어진다. 움직임 줄이기 설정이면 커지지 않는다. */
export const cardInteractive =
  'cursor-pointer transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:shadow-card-hover motion-safe:hover:scale-[1.012] motion-safe:active:scale-[0.995]';

/** 카드 목록: 카드 사이 간격. */
export const cardList = 'flex flex-col gap-3 px-3 py-3 sm:px-4';
