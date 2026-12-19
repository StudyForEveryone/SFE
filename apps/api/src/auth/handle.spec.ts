import { handleBase, isReservedHandle, withSuffix } from './handle';

describe('handleBase', () => {
  it.each([
    ['minji.kim@gmail.com', 'minji_kim'],
    ['Minji.Kim+sfe@gmail.com', 'minji_kim_sfe'],
    ['김민지@naver.com', 'user'],
    ['ab@x.com', 'user_ab'],
    ['__x__@x.com', 'user_x'],
    [`${'a'.repeat(25)}@x.com`, 'a'.repeat(20)],
  ])('%s → %s', (email, expected) => {
    expect(handleBase(email)).toBe(expected);
  });

  it('falls back to the name when there is no email', () => {
    expect(handleBase(undefined, 'Jane Doe')).toBe('jane_doe');
  });

  it('always yields a valid handle', () => {
    for (const input of ['', '!!!', '가나다라마바사', 'a', 'x'.repeat(100)]) {
      expect(handleBase(input)).toMatch(/^[a-zA-Z0-9_]{3,20}$/);
    }
  });
});

describe('withSuffix', () => {
  it('appends a number and keeps the 20-char limit', () => {
    expect(withSuffix('minji_kim', 2)).toBe('minji_kim2');
    expect(withSuffix('a'.repeat(20), 12)).toBe(`${'a'.repeat(18)}12`);
  });
});

describe('reserved handles', () => {
  it.each(['admin@x.com', 'sfe@x.com', 'Official@x.com', 'support@x.com', 'sfe_official@x.com', 'root@x.com'])(
    '%s does not yield a reserved handle',
    (email) => {
      const h = handleBase(email);
      expect(isReservedHandle(h)).toBe(false);
      expect(h).toMatch(/^[a-zA-Z0-9_]{3,20}$/);
    },
  );
  it('flags reserved names case-insensitively', () => {
    expect(isReservedHandle('Admin')).toBe(true);
    expect(isReservedHandle('minji_kim')).toBe(false);
  });
});
