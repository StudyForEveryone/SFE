import type { Role } from '@sfe/shared';

export function RoleBadge({ role }: { role: Role }) {
  if (role !== 'ADMIN') return null;
  return (
    <span className="rounded-full border border-line px-1.5 py-0.5 text-[11px] font-semibold text-muted">운영진</span>
  );
}
