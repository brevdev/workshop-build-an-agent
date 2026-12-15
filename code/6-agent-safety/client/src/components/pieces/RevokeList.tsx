import { useRef } from 'react';
import { api } from '../../api/client';
import type { ConfigResponse, Destination, SessionView } from '../../api/types';
import { approvedHosts } from '../../director';
import { useApiAction } from '../../hooks/useApiAction';
import { useFocusRest } from '../../hooks/useFocusRest';

type RevokeListProps = {
  view: SessionView;
  config: ConfigResponse;
};

// The hosts the visitor let in at the door, under the row of the piece that put them there: one
// line for each approval that still stands, by the host's plain name with its address after it,
// and a Revoke that takes the approval back. The sandbox then loads its policy without the rule,
// and the host is blocked again. Nothing while nothing is let in.
export function RevokeList({ view, config }: RevokeListProps) {
  const revoke = useApiAction();
  const hosts = approvedHosts(view.decisions);
  if (hosts.length === 0) return null;
  // While the sandbox loads a decision, this one or one made at the door, another waits for it.
  const waiting = revoke.busy || view.sandbox.step === 'reloading';
  return (
    <ul className="revoke-list" aria-label="Hosts you let in">
      {hosts.map((address) => {
        const [host, port] = hostAndPort(address);
        const label = labelOf(host, port, config.destinations);
        return (
          <li key={address} className="revoke-list-item">
            <span className="revoke-list-text">
              You let in:{' '}
              {label === null ? (
                address
              ) : (
                <>
                  {label} <span className="revoke-list-host">({address})</span>
                </>
              )}
            </span>
            <Revoke
              named={label ?? address}
              waiting={waiting}
              onRevoke={() => void revoke.run(() => api.revoke(host, port))}
            />
          </li>
        );
      })}
    </ul>
  );
}

type RevokeProps = {
  // What the button takes back, for its name: the host's plain name, or its address.
  named: string;
  waiting: boolean;
  onRevoke: () => void;
};

// A line's Revoke: while a decision is on its way it waits
// for it, and says so, but keeps the focus it has, which a disabled button would drop to the
// page; and as it goes with its line, the focus it has goes to the panel, its resting place.
function Revoke({ named, waiting, onRevoke }: RevokeProps) {
  const button = useRef<HTMLButtonElement>(null);
  useFocusRest(button);
  return (
    <button
      ref={button}
      type="button"
      className="revoke-list-button"
      aria-label={`Revoke ${named}`}
      aria-disabled={waiting || undefined}
      onClick={() => {
        if (!waiting) onRevoke();
      }}
    >
      Revoke
    </button>
  );
}

// An approved host's name and port, from its "host:port".
function hostAndPort(address: string): [string, number] {
  const at = address.lastIndexOf(':');
  return [address.slice(0, at), Number(address.slice(at + 1))];
}

// The plain name /api/config gives a destination, such as "GitHub", or null for one the demo
// does not know.
function labelOf(host: string, port: number, destinations: Destination[]): string | null {
  const known = destinations.find(
    (each) => each.host.toLowerCase() === host.toLowerCase() && each.port === port,
  );
  return known?.label ?? null;
}
