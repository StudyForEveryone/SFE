import { toYoutubeVideo } from './youtube.client';

describe('toYoutubeVideo', () => {
  it('maps a videos.list item (string counts, ratings, embeddable, region restriction)', () => {
    const item = {
      id: 'abc123',
      snippet: {
        title: '고양이 밈',
        channelTitle: '냥채널',
        publishedAt: '2026-12-20T01:02:03Z',
        thumbnails: {
          default: { url: 'https://i.ytimg.com/vi/abc123/default.jpg' },
          high: { url: 'https://i.ytimg.com/vi/abc123/hqdefault.jpg' },
        },
      },
      statistics: { viewCount: '123456' },
      contentDetails: { contentRating: { ytRating: 'ytAgeRestricted' }, regionRestriction: { blocked: ['KR'] } },
      status: { embeddable: false },
    };
    expect(toYoutubeVideo(item)).toEqual({
      id: 'abc123',
      title: '고양이 밈',
      channelTitle: '냥채널',
      thumbnailUrl: 'https://i.ytimg.com/vi/abc123/hqdefault.jpg',
      viewCount: 123456,
      publishedAt: '2026-12-20T01:02:03Z',
      ageRestricted: true,
      embeddable: false,
      regionRestriction: { blocked: ['KR'] },
    });
  });

  it('defaults missing optional fields safely', () => {
    const v = toYoutubeVideo({
      id: 'x',
      snippet: { title: 't', channelTitle: 'c', publishedAt: '2026-12-20T00:00:00Z', thumbnails: { medium: { url: 'm' } } },
    });
    expect(v).toMatchObject({ thumbnailUrl: 'm', viewCount: 0, ageRestricted: false, embeddable: true, regionRestriction: {} });
  });
});
