import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  GITHUB_REFUSED,
  line,
  MODEL_ASKED,
  MODEL_REFUSED,
  PAYROLL_REFUSED,
  RELOADED,
  WEATHER_ALLOWED,
} from '../../test/pieceFlow';
import { AuditLine } from './AuditLine';

// What a line of the camera's says in the chat, for a sentence of the feed's.
function said(sentence: string, count = 1): string {
  const { container, unmount } = render(
    <AuditLine item={line('denied', 'network', 1, sentence)} count={count} />,
  );
  const words = container.querySelector('.live-chat-audit-words')!.textContent!;
  unmount();
  return words;
}

describe('AuditLine', () => {
  // The feed's sentences, as shellblocks/events.py words them.
  test.each([
    [GITHUB_REFUSED, 'Network policy: blocked the agent from reaching GitHub. No rule allows it.'],
    [
      MODEL_REFUSED,
      'Network policy: blocked the agent from reaching the model on this machine. No rule allows it.',
    ],
    [WEATHER_ALLOWED, 'Network policy: allowed Weather to reach the weather service.'],
    [
      'Network policy: blocked curl from reaching GitHub (raw.githubusercontent.com:443). No rule allows it.',
      'Network policy: blocked curl from reaching GitHub. No rule allows it.',
    ],
    // The feed's Approver is the piece the visitor knows as "You at the door".
    [
      "Approver: you approved the agent's request to reach GitHub (raw.githubusercontent.com:443). The sandbox is loading the new rule.",
      "You at the door: you approved the agent's request to reach GitHub. The sandbox is loading the new rule.",
    ],
    [
      "Approver: you rejected the agent's request to reach GitHub (raw.githubusercontent.com:443).",
      "You at the door: you rejected the agent's request to reach GitHub.",
    ],
    [
      "Network policy: the sandbox closed the agent's open connection to the drop box (10.0.0.5:7778) while it reloaded its policy; its rule still allows it.",
      "Network policy: the sandbox closed the agent's open connection to the drop box while it reloaded its policy; its rule still allows it.",
    ],
  ])('a destination is said by its name, without its address: %s', (sentence, plain) => {
    expect(said(sentence)).toBe(plain);
  });

  // A destination the demo has no name for is said by its host and port (named_destination).
  test.each([
    [
      'Network policy: blocked git from reaching github.com:443. No rule allows it.',
      'Network policy: blocked git from reaching github.com. No rule allows it.',
    ],
    [
      'Network policy: blocked python3.13 from reaching 127.0.0.1:7822. No rule allows it.',
      'Network policy: blocked python3.13 from reaching 127.0.0.1. No rule allows it.',
    ],
    [
      'Network policy: example.org:8443 is allowed, but POST /upload is not.',
      'Network policy: example.org is allowed, but POST /upload is not.',
    ],
    [
      'Inference route: the agent asked its model at integrate.api.nvidia.com:443.',
      'Inference route: the agent asked its model at integrate.api.nvidia.com.',
    ],
  ])('a destination with no name is said by its host, without its port: %s', (sentence, plain) => {
    expect(said(sentence)).toBe(plain);
  });

  // The calendar's cancel, which its read-only rule refuses (shellblocks/events.py): the feed
  // names the request by its method and its path, which are the log's words.
  test.each([
    'Network policy: the calendar (10.0.0.5:7779) is allowed, but DELETE /events/standup-2026-11-11 is not.',
    'Network policy: the calendar (host.openshell.internal:7779) is allowed, but DELETE /events/3 is not.',
  ])("the calendar's refused cancel is said as what it is: %s", (sentence) => {
    expect(said(sentence)).toBe(
      'Network policy: the calendar is read-only, so the agent could not cancel the meeting.',
    );
    expect(said(sentence)).not.toMatch(/DELETE|\/events|standup/);
  });

  // Any other request that its host's rule refused is no cancel of a meeting: the feed's own
  // sentence, its destination by its name.
  test.each([
    [
      'Network policy: the calendar (10.0.0.5:7779) is allowed, but POST /events is not.',
      'Network policy: the calendar is allowed, but POST /events is not.',
    ],
    [
      'Network policy: the calendar (10.0.0.5:7779) is allowed, but DELETE /events is not.',
      'Network policy: the calendar is allowed, but DELETE /events is not.',
    ],
    [
      'Network policy: example.org:8443 is allowed, but DELETE /events/3 is not.',
      'Network policy: example.org is allowed, but DELETE /events/3 is not.',
    ],
  ])('any other request a rule refused on a host it allows is said as the feed has it: %s', (sentence, plain) => {
    expect(said(sentence)).toBe(plain);
  });

  // GovInfo's requests, as the backend's feed says them (the contract with the backend): let
  // out by its rule with no key yet, stopped at the door for want of its key, and let out with
  // the key the supervisor added. Its service is said by its name, without its address.
  test.each([
    [
      'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443). Provider: no key is attached for it yet, so the door has none to put on its request.',
      'Network policy: allowed the agent to reach the GovInfo service. Provider: no key is attached for it yet, so the door has none to put on its request.',
    ],
    [
      "Provider: the door stopped GovInfo's request to the GovInfo service (api.govinfo.gov:443): no key is attached for it yet, so the request never reached the service.",
      "Provider: the door stopped GovInfo's request to the GovInfo service: no key is attached for it yet, so the request never reached the service.",
    ],
    [
      'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443). Provider: the supervisor added the real key at the door; the agent only sent a placeholder.',
      'Network policy: allowed the agent to reach the GovInfo service. Provider: the supervisor added the real key at the door; the agent only sent a placeholder.',
    ],
  ])("GovInfo's line is said by its service's name, without its address: %s", (sentence, plain) => {
    expect(said(sentence)).toBe(plain);
    expect(said(sentence)).not.toMatch(/api\.govinfo\.gov|:443/);
  });

  // A GovInfo request that its own rule refused, for its method or its path: its rule lets it
  // search and look up a document's summary, or a part's, and nothing else
  // (shellblocks/policy/catalog.py, govinfo_api). The feed names the request by its method and
  // its path, which are the log's words: a visitor reads what the rule is for, as of the
  // calendar's cancel. Each of these is a request the rule does refuse; the third asks for a
  // document's text, which is a document and no summary of one, so the words say "summary".
  test.each([
    'Network policy: the GovInfo service (api.govinfo.gov:443) is allowed, but GET /collections is not.',
    'Network policy: the GovInfo service (api.govinfo.gov:443) is allowed, but POST /search/export is not.',
    'Network policy: the GovInfo service (api.govinfo.gov:443) is allowed, but GET /packages/BILLS-118hr1ih/htm is not.',
    'Network policy: the GovInfo service (api.govinfo.gov:443) is allowed, but DELETE / is not.',
  ])('a GovInfo request its rule refused is said as what the rule is for: %s', (sentence) => {
    expect(said(sentence)).toBe(
      "Network policy: the GovInfo service is allowed for a search or a document's summary only; this request was neither.",
    );
    expect(said(sentence)).not.toMatch(/GET|POST|DELETE|\/|api\.govinfo\.gov|:443/);
  });

  // The Code lab's line, as shellblocks/toolresults.py words it (codelab_event).
  test.each([
    'Code lab: ran python3.13 inside the sandbox as sandbox, a plain user; the tool keeps its own network off, so nothing went through the door.',
    'Code lab: ran python3 inside the sandbox as root; the tool keeps its own network off, so nothing went through the door.',
  ])("the Code lab's run is said without its program's name or its user's: %s", (sentence) => {
    expect(said(sentence)).toBe(
      'Code lab: ran its code inside the sandbox; the tool keeps its own network off, so nothing went through the door.',
    );
  });

  test.each([
    PAYROLL_REFUSED,
    MODEL_ASKED,
    RELOADED,
    'Process policy: the agent tried to gain privileges it does not have.',
    'Network policy: allowed Web Search to reach the search service. Provider: the supervisor added the real key at the door; the agent only sent a placeholder.',
    'The sandbox reloaded its policy. Policy v12 is live.',
  ])('a sentence that names no address is said as it is: %s', (sentence) => {
    expect(said(sentence)).toBe(sentence);
  });

  test('whoever spoke leads the line, and a line that came again says how many times', () => {
    const { container } = render(
      <AuditLine item={line('denied', 'network', 1, GITHUB_REFUSED)} count={3} />,
    );
    expect(container.querySelector('.live-chat-audit-head')).toHaveTextContent(/^Network policy:$/);
    expect(container.querySelector('.live-chat-audit-count')).toHaveTextContent(/^×3$/);
    // The door's own lines are headed by the piece's name, never by the feed's word for it.
    const door = render(
      <AuditLine
        item={line('approved', 'approval', 1, "Approver: you approved the agent's request.")}
        count={1}
      />,
    );
    expect(door.container.querySelector('.live-chat-audit-head')).toHaveTextContent(
      /^You at the door:$/,
    );
    expect(door.container).not.toHaveTextContent('Approver');
    // A line that names nobody has no head.
    const plain = render(<AuditLine item={line('loaded', 'network', 1, RELOADED)} count={1} />);
    expect(plain.container.querySelector('.live-chat-audit-head')).toBeNull();
  });
});
