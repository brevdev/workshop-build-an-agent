import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { FakeBanner } from './FakeBanner';

describe('FakeBanner', () => {
  test('on the fake backend, says so with nothing to close it', () => {
    render(<FakeBanner fake />);
    expect(screen.getByText('FAKE BACKEND · nothing on this screen is real')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('on the real backend, is not there', () => {
    const { container } = render(<FakeBanner fake={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
