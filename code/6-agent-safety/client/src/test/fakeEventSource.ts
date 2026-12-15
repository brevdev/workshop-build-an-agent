type Listener = (event: Event) => void;

// The browser's EventSource as far as the stream hook uses it, with the server's side in the test's
// hands. A named event reaches only the listeners added for its name, as in a browser. Install it
// with vi.stubGlobal('EventSource', FakeEventSource) after emptying `instances`.
export class FakeEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static instances: FakeEventSource[] = [];
  readonly url: string;
  readyState = FakeEventSource.CONNECTING;
  onopen: Listener | null = null;
  onerror: Listener | null = null;
  onmessage: Listener | null = null;
  // Whether the page closed it.
  closed = false;
  private listeners = new Map<string, Set<Listener>>();

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
    this.closed = true;
  }

  open() {
    this.readyState = FakeEventSource.OPEN;
    this.dispatch(new Event('open'), this.onopen);
  }

  // The connection dropped, and the browser will try again by itself.
  fail() {
    this.readyState = FakeEventSource.CONNECTING;
    this.dispatch(new Event('error'), this.onerror);
  }

  // The browser gave up: its reconnect was answered with an error, which ends a stream for good.
  giveUp() {
    this.readyState = FakeEventSource.CLOSED;
    this.dispatch(new Event('error'), this.onerror);
  }

  send(type: string, data: unknown, id: string) {
    this.dispatch(new MessageEvent(type, { data: JSON.stringify(data), lastEventId: id }), null);
  }

  private dispatch(event: Event, handler: Listener | null) {
    handler?.(event);
    this.listeners.get(event.type)?.forEach((listener) => listener(event));
  }
}

// The stream the page opened first.
export function stream(): FakeEventSource {
  return FakeEventSource.instances[0];
}
