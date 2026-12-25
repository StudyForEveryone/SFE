import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="px-6 py-20 text-center">
      <p className="text-4xl">🫥</p>
      <h1 className="mt-3 text-2xl font-black tracking-tight">찾을 수 없는 페이지예요</h1>
      <p className="mt-1 text-sm text-muted">삭제됐거나 주소가 잘못됐을 수 있어요.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper hover:opacity-85">
        홈으로
      </Link>
    </div>
  );
}
