'use client';

import Link from 'next/link';
import type { ProfileDto } from '@sfe/shared';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { postKeys } from '@/lib/post-cache';
import { Avatar } from './Avatar';
import { Crown } from './Crown';
import { Feed } from './Feed';
import { RoleBadge } from './RoleBadge';
import { field } from '@/lib/card';

export function ProfileView({ profile }: { profile: ProfileDto }) {
  const { me, ready, logout } = useAuth();
  const router = useRouter();
  const isMe = me?.handle === profile.handle;
  const [editing, setEditing] = useState(false);
  // 내 프로필이면 방금 수정한 내용을 바로 보여준다.
  const shown = isMe && me ? { ...profile, displayName: me.displayName, bio: me.bio } : profile;

  return (
    <>
      <section className="border-b border-line p-5">
        <div className="flex items-start gap-4">
          <Avatar handle={shown.handle} name={shown.displayName} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-2xl font-black tracking-tight">{shown.displayName}</h1>
              <Crown crowned={profile.crowned} />
              <RoleBadge role={shown.role} />
            </div>
            <p className="text-sm text-muted">@{shown.handle}</p>
            <p className="mt-1 text-sm text-muted">글 {shown.postCount}개</p>
          </div>
        </div>
        {shown.bio && <p className="mt-3 whitespace-pre-wrap text-[15px]">{shown.bio}</p>}
        {isMe && !editing && (
          <div className="mt-4 flex gap-2">
            <button onClick={() => setEditing(true)} className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold hover:bg-surface">
              프로필 수정
            </button>
            <button
              onClick={async () => {
                await logout();
                router.replace('/');
              }}
              className="rounded-full px-4 py-1.5 text-sm text-muted hover:bg-surface"
            >
              로그아웃
            </button>
            {me?.role === 'ADMIN' && (
              <Link href="/admin" className="ml-auto rounded-full bg-surface px-4 py-1.5 text-sm font-semibold hover:bg-line md:hidden">
                운영 페이지
              </Link>
            )}
          </div>
        )}
        {isMe && editing && me && <EditProfileForm initial={me} onDone={() => setEditing(false)} />}
      </section>
      <Feed
        queryKey={postKeys.user(profile.handle, me?.id ?? 'anon')}
        fetchPage={(cursor) => api.getUserPosts(profile.handle, cursor)}
        enabled={ready}
        empty="아직 쓴 글이 없어요."
      />
    </>
  );
}

function EditProfileForm({ initial, onDone }: { initial: { displayName: string; bio: string | null }; onDone: () => void }) {
  const { updateMe } = useAuth();
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [bio, setBio] = useState(initial.bio ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) return setError('이름을 입력해 주세요');
    try {
      await updateMe({ displayName: displayName.trim(), bio: bio.trim() });
      onDone();
    } catch {
      setError('저장하지 못했어요');
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <input
        aria-label="이름"
        value={displayName}
        maxLength={30}
        onChange={(e) => setDisplayName(e.target.value)}
        className={`w-full px-3 py-2 text-sm ${field}`}
      />
      <textarea
        aria-label="소개"
        value={bio}
        maxLength={160}
        rows={3}
        onChange={(e) => setBio(e.target.value)}
        placeholder="나를 한 줄로 소개해 주세요"
        className={`w-full resize-none px-3 py-2 text-sm ${field}`}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="rounded-full bg-ink px-4 py-1.5 text-sm font-extrabold text-paper hover:opacity-85">
          저장
        </button>
        <button type="button" onClick={onDone} className="rounded-full px-4 py-1.5 text-sm text-muted hover:bg-surface">
          취소
        </button>
      </div>
    </form>
  );
}
