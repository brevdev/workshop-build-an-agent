import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { RealThing } from './RealThing';

// What lab/server/behind.py writes behind a piece once the page added it: whose code built it,
// the file it wrote (shortened here to one rule), and each command that ran, each part after a
// blank line. A command's printed lines would follow it, indented, and one that failed would end
// in its exit.
const BEHIND = [
  '# YOUR code (room.py, Exercise 3) built this piece.',
  '',
  '# room/3-policy-with-tools.yaml',
  '# Written by the lab from tools_policy(): your code in room.py.',
  'network_policies:',
  '  weather:',
  '    endpoints:',
  '    - host: api.open-meteo.com',
  '      port: 443',
  '',
  '$ openshell policy set my-agent --policy room/3-policy-with-tools.yaml --wait',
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
