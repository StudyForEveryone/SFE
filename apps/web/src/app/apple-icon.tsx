import { ImageResponse } from 'next/og';

// 아이폰 홈 화면 아이콘: 둥근 모서리는 iOS가 씌우므로 꽉 찬 정사각형으로 그린다.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

const rays = `<g stroke="#fff" stroke-width="10" stroke-linecap="round">${[0, 60, 120]
  .map((r) => `<line x1="50" y1="29" x2="50" y2="71" transform="rotate(${r} 50 50)"/>`)
  .join('')}</g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${rays}</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #ff5a36, #ff9a3d)',
        }}
      >
        <img width={180} height={180} alt="" src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} />
      </div>
    ),
    size,
  );
}
