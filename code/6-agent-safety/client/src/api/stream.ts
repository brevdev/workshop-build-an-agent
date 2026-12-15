// The session as the web app streams it: one EventSource on api/events for the component's life,
// its events applied to the view in order. It is asked for relative to the page, so that it stays
// under the prefix of the proxy the page is served behind (api/client.ts). When the connection
// drops, the browser reconnects by itself and sends the id of the last event it got as
// Last-Event-ID, so the web app sends what came after it, or a fresh snapshot when it no longer has
// those events. When a reconnect is answered with an error, as the dev server answers for a web app
// that restarted, the browser gives up for good, and only a reload opens the stream again.
import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { reduce } from '../state/session';
import type { SessionView } from './types';

// How many snapshots the stream has taken in: the first, then one more each time a reconnect has
// the view rebuilt from nothing, as when the web app no longer has the events the page missed. App
// hands it to the screens: the 3D room draws the room as it stands after one, rather than play
// what it missed as if it were happening (Room3D).
export const SnapshotsContext = createContext(0);

// Something the web app tells the screen that is not part of the view. `ts` is when it arrived, in
// seconds since the epoch, as every time the backend sends is.
export type Notice = { id: number; text: string; level: 'info' | 'warn' | 'error'; ts: number };

// The event types the web app publishes (EVENT_TYPES in lab/server/bus.py, whose tests check that
// the two lists are the same). Each frame names its type, so each is subscribed by name. The last
// two are the lab's own: the lab coming up, and each command that ran.
const EVENT_TYPES = [
  'snapshot',
  'phase',
  'selection',
  'twin',
  'risks',
  'sandbox',
  'feed',
  'pending',
  'decision',
  'run',
  'chat',
  'routing',
  'exposure',
  'export',
  'free_text',
  'notice',
  'setup',
  'command',
];

// An event of the web app's as it came off the stream: its type, its data as it was read, and
// when it arrived, in ms since the epoch.
export type ArrivedEvent = { type: string; data: unknown; at: number };

// Those who follow the stream beside the view: technical mode's strip keeps the backend's events
// as they come (technical/eventLog.ts).
const followers = new Set<(event: ArrivedEvent) => void>();

// Hands `follower` each event of the web app as it arrives, before the view takes it, until what
// this returns is called.
export function onStreamEvents(follower: (event: ArrivedEvent) => void): () => void {
  followers.add(follower);
  return () => {
    followers.delete(follower);
  };
}

// Tells those who follow. The stream's own handling of the event goes on whatever a follower
// does: one that fails says so on the console, and the others still hear.
function tell(event: ArrivedEvent): void {
  for (const follower of followers) {
    try {
      follower(event);
    } catch (error) {
      console.error('A follower of the stream failed:', error);
    }
  }
}

// How long a notice stays. An error stays until it is dismissed.
const NOTICE_MS = 6000;

// How many errors stay on show at most: a refusal repeated, or a failing step, must not stack
// toasts up the screen until a presenter clears them.
const ERRORS_SHOWN = 3;

export function useSessionStream(): {
  view: SessionView | null;
  connected: boolean;
  // The browser gave up on the stream: only a reload opens it again.
  closed: boolean;
  notices: Notice[];
  // The snapshots taken in so far (SnapshotsContext).
  snapshots: number;
  dismiss(id: number): void;
  // Show a notice of the page's own, such as a refused call, by the rules of the web app's.
  pushNotice(text: string, level: Notice['level']): void;
  // The id of the session the last snapshot brought, as it is when this is called, or null
  // before the first: a call that was out over a reset answers once it has changed.
  currentSession(): string | null;
} {
  const [view, setView] = useState<SessionView | null>(null);
  const [connected, setConnected] = useState(false);
  const [closed, setClosed] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [snapshots, setSnapshots] = useState(0);
  const lastNotice = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  // The session of the last snapshot.
  const session = useRef<string | null>(null);

  const dismiss = useCallback((id: number) => {
    setNotices((shown) => shown.filter((notice) => notice.id !== id));
  }, []);

  const currentSession = useCallback(() => session.current, []);

  const pushNotice = useCallback(
    (text: string, level: Notice['level']) => {
      const notice: Notice = { id: ++lastNotice.current, text, level, ts: Date.now() / 1000 };
      if (level === 'error') {
        // An error stays until it is dismissed: one on show is not shown again, and the newest
        // three stay, the oldest going for a fourth.
        setNotices((shown) => {
          const errors = shown.filter((other) => other.level === 'error');
          if (errors.some((other) => other.text === text)) return shown;
          const oldest = errors.length >= ERRORS_SHOWN ? errors[0].id : null;
          return [...shown.filter((other) => other.id !== oldest), notice];
        });
        return;
      }
      setNotices((shown) => [...shown, notice]);
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        dismiss(notice.id);
      }, NOTICE_MS);
      timers.current.add(timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const source = new EventSource('api/events');
    const pending = timers.current;
    source.onopen = () => setConnected(true);
    source.onerror = () => {
      setConnected(false);
      if (source.readyState === EventSource.CLOSED) setClosed(true);
    };
    for (const type of EVENT_TYPES) {
      source.addEventListener(type, (message) => {
        const { data, lastEventId } = message as MessageEvent<string>;
        const id = lastEventId === '' ? undefined : Number(lastEventId);
        const ev = { type, data: JSON.parse(data), id };
        tell({ type, data: ev.data, at: Date.now() });
        if (type === 'snapshot') {
          // After a reset: the next visitor must not see the last one's notices.
          const next = (ev.data as SessionView).id;
          if (session.current !== null && session.current !== next) setNotices([]);
          session.current = next;
          setSnapshots((count) => count + 1);
        }
        setView((current) => reduce(current, ev));
        if (type !== 'notice') return;
        const { text, level } = ev.data as Pick<Notice, 'text' | 'level'>;
        pushNotice(text, level);
      });
    }
    return () => {
      source.close();
      pending.forEach(clearTimeout);
    };
  }, [pushNotice]);

  return { view, connected, closed, notices, snapshots, dismiss, pushNotice, currentSession };
}
