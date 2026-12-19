import 'server-only';
import { ApiClientError } from '@sfe/shared';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { serverApi } from './server-api';

/** 404면 Next의 notFound()로, 그 외 오류는 그대로 던진다. 같은 요청 안에서는 한 번만 부른다. */
async function or404<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof ApiClientError && e.status === 404) notFound();
    throw e;
  }
}

export const getPostOr404 = cache((id: string) => or404(serverApi.getPost(id)));
export const getProfileOr404 = cache((handle: string) => or404(serverApi.getProfile(handle)));
