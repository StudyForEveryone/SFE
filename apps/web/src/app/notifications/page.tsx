'use client';

import { NotificationsView } from '@/components/NotificationsView';
import { useRequireLogin } from '@/lib/require-login';

export default function NotificationsPage() {
  const { me } = useRequireLogin();
  if (!me) return null;
  return <NotificationsView viewerId={me.id} />;
}
