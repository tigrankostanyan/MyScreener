import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders the message', () => {
    render(<EmptyState message="No data available" />);
    expect(screen.getByText('No data available')).toBeInTheDocument();
  });

  it('renders an optional title', () => {
    render(<EmptyState title="Empty" message="Nothing here" />);
    expect(screen.getByText('Empty')).toBeInTheDocument();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('renders without a title', () => {
    const { container } = render(<EmptyState message="Just a message" />);
    expect(container.querySelector('.font-bold')).toBeNull();
  });
});
