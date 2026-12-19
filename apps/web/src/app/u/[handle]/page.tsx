import type { Metadata } from 'next';
import { ProfileView } from '@/components/ProfileView';
import { getProfileOr404 } from '@/lib/server-fetch';

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProfileOr404((await params).handle);
  return { title: `${p.displayName} (@${p.handle})`, description: p.bio ?? undefined };
}

export default async function ProfilePage({ params }: Props) {
  const profile = await getProfileOr404((await params).handle);
  return <ProfileView key={profile.handle} profile={profile} />;
}
