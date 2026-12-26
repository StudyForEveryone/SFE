'use client';

import { AdminView } from '@/components/AdminView';
import { useRequireLogin } from '@/lib/require-login';

export default function AdminPage() {
  useRequireLogin();
  return <AdminView />;
}
