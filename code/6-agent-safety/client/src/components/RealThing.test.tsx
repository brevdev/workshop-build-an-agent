import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { RealThing } from './RealThing';

// What lab/server/behind.py writes behind a piece: whose code built it, the file it wrote, and
// each command that ran, with what it printed and its exit status.
const BEHIND = [
  '# YOUR code (room.py, Exercise 3) built this piece.',
  '# room/tools.yaml',
  'network_policies:',
  '  weather:',
  '    endpoints:',
  '      - host: api.open-meteo.com',
  '        port: 443',
  '$ openshell policy set my-agent --policy room/tools.yaml --wait',
  '    Policy v3 loaded.',
  '[exit 0]',
].join('\n');

describe('RealThing', () => {
  test('"The real thing behind it" opens on the text behind the piece, every line as the lab wrote it', async () => {
    render(<RealThing artifact={BEHIND} />);
    const fold = screen.getByText('The real thing behind it').closest('details')!;
    expect(fold).not.toHaveAttribute('open');
    await userEvent.click(screen.getByText('The real thing behind it'));
    expect(fold).toHaveAttribute('open');
    expect(fold.querySelector('pre')?.textContent).toBe(BEHIND);
  });

  test('nothing, while the lab has sent no text for the piece', () => {
    const { container } = render(<RealThing artifact="" />);
    expect(container).toBeEmptyDOMElement();
  });
});
