'use client';

import { CATEGORY_LABEL, CreatePostInput, POST_MAX, type Category } from '@sfe/shared';
import { useState, type FormEvent } from 'react';

export function Composer({ onSubmit }: { onSubmit: (input: CreatePostInput) => Promise<void> | void }) {
  const [category, setCategory] = useState<Category | null>(null);
  const [body, setBody] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const length = body.length;
  const over = body.trim().length > POST_MAX;
  const canSubmit = !!category && body.trim().length > 0 && !over && !busy;

  async function handle(e: FormEvent) {
    e.preventDefault();
    const parsed = CreatePostInput.safeParse({
      category,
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
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">어떤 이야기인가요?</legend>
        <div className="flex gap-2">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
            <label
              key={c}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
                category === c ? 'border-brand-500 bg-brand-50 font-semibold text-brand-600' : 'border-line text-muted'
              }`}
            >
              <input
                type="radio"
                name="category"
                value={c}
                checked={category === c}
                onChange={() => setCategory(c)}
                className="sr-only"
              />
              {CATEGORY_LABEL[c]}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <textarea
          aria-label="본문"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="몇 초 만에 읽히는 짧은 꿀팁이나 경험담을 나눠주세요"
          rows={7}
          className="w-full resize-none rounded-2xl border border-line p-4 text-[15px] leading-relaxed outline-none focus:border-brand-500"
        />
        <p className={`mt-1 text-right text-xs ${length > POST_MAX ? 'font-semibold text-rose-500' : 'text-muted'}`}>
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
          className="w-full rounded-xl border border-line px-4 py-2.5 text-sm outline-none focus:border-brand-500"
        />
      </div>

      {error && <p className="text-sm text-rose-500">{error}</p>}

      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? '올리는 중…' : '올리기'}
      </button>
    </form>
  );
}
