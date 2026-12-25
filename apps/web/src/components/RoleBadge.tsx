import type { Role } from '@sfe/shared';

export function RoleBadge({ role }: { role: Role }) {
  if (role !== 'ADMIN') return null;
  return (
    <span className="rounded-full border border-ink bg-pop-yellow px-1.5 py-0.5 text-[11px] font-extrabold text-on-pop">운영진</span>
  );
}
