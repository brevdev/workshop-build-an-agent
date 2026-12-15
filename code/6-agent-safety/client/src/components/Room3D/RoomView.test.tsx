import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { boothInput } from '../../director/booth';
import { config } from '../../test/fixtures';
import { sandbox } from '../../test/pieceFlow';
import { RoomView } from './RoomView';
import { WorldFactoryContext } from './worldFactory';

describe('RoomView', () => {
  // jsdom has no WebGL2: every screen's test sees the 2D room it draws today, and no scene's chunk
  // is asked for.
  test('in jsdom the 2D fallback draws', () => {
    const factory = vi.fn(() => Promise.reject(new Error('jsdom draws no 3D room')));
    render(
      <WorldFactoryContext value={factory}>
        <RoomView
          label="The room"
          input={boothInput({ view: sandbox(['sandbox']), config, mode: 'pieces' })}
          bubble={null}
          fallback={<p>The flat room</p>}
        />
      </WorldFactoryContext>,
    );
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(document.querySelector('canvas')).toBeNull();
    expect(screen.queryByRole('group', { name: 'The room' })).toBeNull();
    expect(factory).not.toHaveBeenCalled();
  });
});
