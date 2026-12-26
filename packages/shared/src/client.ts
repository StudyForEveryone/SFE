import type { AuthResult, TokenPair } from './schemas/auth.js';
import type { CommentDto } from './schemas/comment.js';
import type { CreateCommentInput } from './schemas/comment.js';
import type {
  BattleTopicDto,
  BattleWinnerDto,
  CreateBattleEntryInput,
  CreateBattleTopicInput,
  CurrentBattleDto,
} from './schemas/battle.js';
import type { Page } from './schemas/common.js';
import type { NotificationsDto, UnreadCountDto } from './schemas/notification.js';
import type { CreatePostInput, FeedQuery, PostDto } from './schemas/post.js';
import type { AdminStatsDto, AdminUserDto, AdminUserSort } from './schemas/admin.js';
import type { TrendingSource, TrendingVideosDto } from './schemas/trending.js';
import type { Me, ProfileDto, UpdateMeInput } from './schemas/user.js';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken: () => string | null;
  /** 401 시 호출. true를 반환하면(토큰 갱신 성공) 요청을 1회 재시도한다. */
  onUnauthorized?: () => Promise<boolean>;
  fetch?: typeof fetch;
}

type Query = Record<string, string | number | undefined>;

function qs(query?: Query): string {
  if (!query) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function createApiClient(opts: ApiClientOptions) {
  const doFetch = opts.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<T>(method: string, path: string, body?: unknown, retried = false): Promise<T> {
    const headers = new Headers();
    const token = opts.getAccessToken();
    if (token) headers.set('authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('content-type', 'application/json');
    const res = await doFetch(`${opts.baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401 && !retried && opts.onUnauthorized && (await opts.onUnauthorized())) {
      return request<T>(method, path, body, true);
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = (data as { error?: { code?: string; message?: string } } | null)?.error;
      throw new ApiClientError(res.status, err?.code ?? 'UNKNOWN', err?.message ?? res.statusText);
    }
    return data as T;
  }

  const enc = encodeURIComponent;

  return {
    devLogin: (handle: string) => request<AuthResult>('POST', '/auth/dev-login', { handle }),
    googleLogin: (idToken: string) => request<AuthResult>('POST', '/auth/google', { idToken }),
    refresh: (refreshToken: string) => request<TokenPair>('POST', '/auth/refresh', { refreshToken }),
    logout: (refreshToken: string) => request<void>('POST', '/auth/logout', { refreshToken }),
    getMe: () => request<Me>('GET', '/me'),
    updateMe: (input: UpdateMeInput) => request<Me>('PATCH', '/me', input),
    getAdminStats: () => request<AdminStatsDto>('GET', '/admin/stats'),
    getAdminUsers: (q: { sort?: AdminUserSort; q?: string; cursor?: string } = {}) =>
      request<Page<AdminUserDto>>('GET', `/admin/users${qs({ sort: q.sort, q: q.q, cursor: q.cursor })}`),
    getFeed: (q: FeedQuery) =>
      request<Page<PostDto>>('GET', `/posts${qs({ cursor: q.cursor, limit: q.limit as number | undefined })}`),
    createPost: (input: CreatePostInput) => request<PostDto>('POST', '/posts', input),
    getPost: (id: string) => request<PostDto>('GET', `/posts/${enc(id)}`),
    deletePost: (id: string) => request<void>('DELETE', `/posts/${enc(id)}`),
    getComments: (postId: string, cursor?: string) =>
      request<Page<CommentDto>>('GET', `/posts/${enc(postId)}/comments${qs({ cursor })}`),
    createComment: (postId: string, input: CreateCommentInput) =>
      request<CommentDto>('POST', `/posts/${enc(postId)}/comments`, input),
    deleteComment: (id: string) => request<void>('DELETE', `/comments/${enc(id)}`),
    like: (postId: string) => request<void>('PUT', `/posts/${enc(postId)}/like`),
    unlike: (postId: string) => request<void>('DELETE', `/posts/${enc(postId)}/like`),
    bookmark: (postId: string) => request<void>('PUT', `/posts/${enc(postId)}/bookmark`),
    unbookmark: (postId: string) => request<void>('DELETE', `/posts/${enc(postId)}/bookmark`),
    getBookmarks: (cursor?: string) => request<Page<PostDto>>('GET', `/me/bookmarks${qs({ cursor })}`),
    getProfile: (handle: string) => request<ProfileDto>('GET', `/users/${enc(handle)}`),
    getUserPosts: (handle: string, cursor?: string) =>
      request<Page<PostDto>>('GET', `/users/${enc(handle)}/posts${qs({ cursor })}`),
    getTrendingVideos: (source?: TrendingSource) =>
      request<TrendingVideosDto>('GET', `/trending/videos${qs({ source })}`),
    getTrendingPosts: () => request<PostDto[]>('GET', '/trending/posts'),
    hideTrendingVideo: (youtubeId: string) => request<void>('PUT', `/trending/videos/${enc(youtubeId)}/hidden`),
    unhideTrendingVideo: (youtubeId: string) => request<void>('DELETE', `/trending/videos/${enc(youtubeId)}/hidden`),
    getNotifications: () => request<NotificationsDto>('GET', '/notifications'),
    getUnreadNotificationCount: () => request<UnreadCountDto>('GET', '/notifications/unread-count'),
    markNotificationsRead: (before: string) => request<void>('POST', '/notifications/read', { before }),
    getCurrentBattle: () => request<CurrentBattleDto>('GET', '/battles/current'),
    createBattleEntry: (input: CreateBattleEntryInput) => request<PostDto>('POST', '/battles/current/entries', input),
    getBattleWinners: () => request<BattleWinnerDto[]>('GET', '/battles/winners'),
    getBattleTopics: () => request<BattleTopicDto[]>('GET', '/battles/topics'),
    createBattleTopic: (input: CreateBattleTopicInput) => request<BattleTopicDto>('POST', '/battles/topics', input),
    deleteBattleTopic: (id: string) => request<void>('DELETE', `/battles/topics/${enc(id)}`),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
