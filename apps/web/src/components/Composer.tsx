'use client';

import { CreatePostInput, POST_MAX } from '@sfe/shared';
import { useState, type FormEvent } from 'react';

export function Composer({ onSubmit }: { onSubmit: (input: CreatePostInput) => Promise<void> | void }) {
  const [body, setBody] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const length = body.length;
  const over = body.trim().length > POST_MAX;
  const canSubmit = body.trim().length > 0 && !over && !busy;

  async function handle(e: FormEvent) {
    e.preventDefault();
    const parsed = CreatePostInput.safeParse({
      body,
      youtubeUrl: youtubeUrl.trim() || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '입력을 확인해 주세요');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSubmit(parsed.data);
    } catch {
      setError('올리지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handle} className="space-y-4 p-4">
      <div>
        <textarea
          aria-label="본문"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="지금 무슨 생각을 하고 있나요?"
          rows={7}
          className="w-full resize-none rounded-2xl border-2 border-ink bg-paper p-4 text-[15px] leading-relaxed outline-none focus:shadow-sticker"
        />
        <p className={`mt-1 text-right text-xs ${length > POST_MAX ? 'font-semibold text-danger' : 'text-muted'}`}>
          {length} / {POST_MAX}
        </p>
      </div>

      <div>
        <label htmlFor="yt" className="mb-1 block text-sm font-medium">
          유튜브 링크 (선택)
        </label>
        <input
          id="yt"
          type="text"
          inputMode="url"
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
          placeholder="https://youtu.be/..."
          className="w-full rounded-xl border-2 border-ink bg-paper px-4 py-2.5 text-sm outline-none focus:shadow-sticker"
        />
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-full bg-ink py-3 text-sm font-extrabold text-paper hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? '올리는 중…' : '올리기'}
      </button>
    </form>
  );
}
