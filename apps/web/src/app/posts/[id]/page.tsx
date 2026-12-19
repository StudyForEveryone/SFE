import type { Metadata } from 'next';
import { PostDetail } from '@/components/PostDetail';
import { getPostOr404 } from '@/lib/server-fetch';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPostOr404((await params).id);
  const title = post.body.replace(/\s+/g, ' ').slice(0, 40);
  const description = post.body.replace(/\s+/g, ' ').slice(0, 120);
  return {
    title,
    description,
    openGraph: { title, description, type: 'article', authors: [post.author.displayName] },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await getPostOr404((await params).id);
  return <PostDetail key={post.id} initialPost={post} />;
}
