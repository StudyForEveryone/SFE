import { youtubeId } from '@/lib/format';

/** autoplay: 사용자가 방금 눌러서 띄운 경우에만 (한 번 탭으로 재생). */
export function YoutubeEmbed({ url, autoplay = false }: { url: string; autoplay?: boolean }) {
  const id = youtubeId(url);
  if (!id) return null;
  return (
    <div className="mt-3 aspect-video overflow-hidden rounded-2xl border border-line bg-black">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}${autoplay ? '?autoplay=1' : ''}`}
        title="YouTube 영상"
        loading="lazy"
        allow={`${autoplay ? 'autoplay; ' : ''}accelerometer; encrypted-media; gyroscope; picture-in-picture`}
        allowFullScreen
      />
    </div>
  );
}
