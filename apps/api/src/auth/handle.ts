const MAX = 20;

function clean(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** 이메일 앞부분(없으면 이름)에서 handle 후보를 만든다. 항상 ^[a-zA-Z0-9_]{3,20}$ 를 만족. */
export function handleBase(email?: string, name?: string): string {
  const source = email ? email.split('@')[0] : (name ?? '');
  let base = clean(source).slice(0, MAX).replace(/_+$/g, '');
  if (base.length < 3) base = base ? `user_${base}` : 'user';
  return base.slice(0, MAX);
}

/** 중복 시 숫자를 붙인 후보 (20자 제한 유지). */
export function withSuffix(base: string, n: number): string {
  const suffix = String(n);
  return `${base.slice(0, MAX - suffix.length)}${suffix}`;
}
