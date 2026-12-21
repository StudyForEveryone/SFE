import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrendingTeaser } from './TrendingTeaser';

describe('TrendingTeaser', () => {
  it('sends people from the home feed to the trending tab', () => {
    render(<TrendingTeaser />);
    expect(screen.getByRole('link', { name: /지금 뜨는 밈/ })).toHaveAttribute('href', '/trending');
  });
});
