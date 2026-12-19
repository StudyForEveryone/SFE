'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Composer } from '@/components/Composer';
import { api } from '@/lib/api';
import { useRequireLogin } from '@/lib/require-login';

export default function WritePage() {
  const { me } = useRequireLogin();
  const qc = useQueryClient();
  const router = useRouter();
  if (!me) return null;

  return (
    <>
      <h1 className="border-b border-line px-4 py-3 text-lg font-bold">글쓰기</h1>
      <Composer
        onSubmit={async (input) => {
          await api.createPost(input);
          await qc.invalidateQueries({ queryKey: ['posts'] });
          router.push(`/?c=${input.category}`);
          router.refresh();
        }}
      />
    </>
  );
}
