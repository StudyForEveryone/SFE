import { excerpt } from './notifications.service';

describe('excerpt', () => {
  it('keeps only the first line, trimmed', () => expect(excerpt('  첫 줄  \n둘째 줄')).toBe('첫 줄'));
  it('cuts long lines at 60 characters with an ellipsis', () => expect(excerpt('가'.repeat(70))).toBe(`${'가'.repeat(60)}…`));
});
