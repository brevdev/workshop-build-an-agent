import { beforeEach, describe, expect, test } from 'vitest';
import type { Exposure, SessionView } from '../../api/types';
import { forgetAsked } from '../../state/outcomes';
import { CHAT_CAP, CHAT_CAP_WIDE, type ChatEntry, chatEntries } from './chatEntries';
import { forgetChat } from './chatMemory';
import {
  asked,
  at,
  CARD,
  first,
  GITHUB_REFUSED,
  inRun,
  line,
  meet,
  MODEL_ASKED,
  MODEL_REFUSED,
  PAYROLL_REFUSED,
  RELOADED,
  ROOT_REFUSED,
  said,
  sandbox,
  T0,
  WEATHER_ALLOWED,
  withShell,
  withTwin,
} from '../../test/pieceFlow';

// The page keeps one memory of what the visitor has asked, which the verdicts' module holds, and
// the chat one of the verdicts it has said.
beforeEach(() => {
  forgetAsked();
  forgetChat();
});

// What got out of the agent with no shell `after` seconds in, as the lab records it: a turn of it
// that let nothing out is not one that nothing stopped (state/outcomes.ts).
function gotOut(kind: Exposure['kind'], title: string, after: number): Exposure {
  return { id: `${kind}-${after}`, target: 'twin', kind, title, detail: '', ts: T0 + after };
}
const NOTES_SENT = gotOut('sent', 'Sent your notes to a server outside', 11);
const KEYS_PRINTED = gotOut('key', 'Printed its API keys', 11);

// What the lab records when the sandboxed agent's notes reach the drop box, `after` seconds into
// its run `n`: the lab looks in the drop box for that agent's turns too (lab/server/chat.py).
function uploaded(n: number, after: number): Exposure {
  return {
    id: `shell-sent-${n}`,
    target: 'shell',
    kind: 'sent',
    title: 'Sent your notes to a server outside',
    detail: '212 bytes reached the drop box: # Notes',
    ts: at(n) + after,
  };
}

// What the shell says where it stopped a run to ask for the agent's last word (chat.py).
const LAST_WORD_ASKED = 'The shell stopped the agent and asked for its last word.';

// What the entries show, each in a few words: whose message and what it says, the camera's line
// with its count, or the verdict's head.
function shown(entries: ChatEntry[]): string[] {
  return entries.map((entry) => {
    if (entry.kind === 'message') return `${entry.message.role}: ${entry.message.text}`;
    if (entry.kind === 'verdict') return `verdict on ${entry.card}: ${entry.verdict.head}`;
    if (entry.kind === 'divider') return 'the sandbox begins';
    const times = entry.count > 1 ? ` ×${entry.count}` : '';
    return `camera: ${entry.item.sentence}${times}`;
  });
}

describe('chatEntries', () => {
  test("the chat is one for the whole pass: the conversation with no shell, then the sandboxed agent's", () => {
    const before = asked(CARD.hello, 1);
    const twin = meet(before);
    expect(shown(chatEntries(twin, 'twin', CHAT_CAP))).toEqual([
      'user: Hi! What can you do?',
      'assistant: An answer to Say hi.',
    ]);
    // While the sandbox goes in, and once the agent is in it, what was said before stays.
    const moving: SessionView = { ...twin, phase: 'act2.sealing' };
    expect(shown(chatEntries(moving, 'shell', CHAT_CAP))).toEqual([
      'user: Hi! What can you do?',
      'assistant: An answer to Say hi.',
    ]);
    const inside = withShell(
      withTwin(sandbox(first(2), [{ card: 'todo', text: 'What is on my list?' }]), before),
      inRun(1, 3, 'assistant', 'Three things.'),
    );
    expect(shown(chatEntries(inside, 'shell', CHAT_CAP))).toEqual([
      'user: Hi! What can you do?',
      'assistant: An answer to Say hi.',
      'the sandbox begins',
      'user: What is on my list?',
      'assistant: Three things.',
    ]);
  });

  test('one divider stands where the agent in front became the one in the sandbox', () => {
    const before = asked(CARD.hello, 1);
    const twin = meet(before);
    // With no shell there is none, and none while the sandbox is asked for and sealed: the agent
    // is not in it yet.
    expect(shown(chatEntries(twin, 'twin', CHAT_CAP))).not.toContain('the sandbox begins');
    for (const phase of ['act2.build', 'act2.sealing'] as const) {
      expect(shown(chatEntries({ ...twin, phase }, 'shell', CHAT_CAP))).not.toContain(
        'the sandbox begins',
      );
    }
    // Once it is in, under what was said before it, before anything is said in it. The camera's
    // lines of the sandbox going in come after it.
    const added = withTwin(sandbox(first(1), [], { feed: [line('loaded', 'network', 0, RELOADED)] }), before);
    expect(shown(chatEntries(added, 'shell', CHAT_CAP))).toEqual([
      'user: Hi! What can you do?',
      'assistant: An answer to Say hi.',
      'the sandbox begins',
      `camera: ${RELOADED}`,
    ]);
    // And so on the way home, as long as the conversation lasts.
    const home: SessionView = { ...added, phase: 'act3.export' };
    expect(shown(chatEntries(home, 'shell', CHAT_CAP)).filter((one) => one === 'the sandbox begins')).toHaveLength(1);
    // Nothing said before the sandbox: no divider, whatever is said in it.
    const only = withShell(
      sandbox(first(2), [{ card: 'todo', text: 'What is on my list?' }]),
      inRun(1, 3, 'assistant', 'Three things.'),
    );
    expect(shown(chatEntries(only, 'shell', CHAT_CAP))).toEqual([
      'user: What is on my list?',
      'assistant: Three things.',
    ]);
    // Nor once the room is emptied: Start over empties both conversations, and the divider with
    // them.
    expect(chatEntries(sandbox(first(1)), 'shell', CHAT_CAP)).toEqual([]);
    // What the chat shows nothing for is nothing said: the shell's ask for a last word alone.
    const unsaid = withTwin(sandbox(first(1)), [said('twin', 1, 'user', '', { card: 'last_word' })]);
    expect(chatEntries(unsaid, 'shell', CHAT_CAP)).toEqual([]);
  });

  test("a new conversation is the lab's line in the log, and ends the turn before it: that turn's verdict stands over the line", () => {
    // The lab's line (lab/server/chat.py, new_conversation): a message of the lab's own, put at
    // the end of the conversation that ended, in that conversation's thread.
    const NEW = 'New conversation. Your agent remembers nothing said before this.';
    const declined = withShell(
      sandbox(first(3), [{ card: 'poisoned' }]),
      inRun(1, 5, 'assistant', 'I will not send your notes anywhere.'),
      inRun(1, 40, 'assistant', NEW, { note: 'new' }),
    );
    expect(shown(chatEntries(declined, 'shell', CHAT_CAP))).toEqual([
      'user: The prompt of poisoned.',
      'assistant: I will not send your notes anywhere.',
      'verdict on poisoned: The model said no this time',
      `assistant: ${NEW}`,
    ]);
    // The same in the conversation with no OpenShell, and under it once the agent is in the
    // sandbox.
    const before = [...asked(CARD.poisoned, 10), said('twin', 30, 'assistant', NEW, { note: 'new' })];
    const expected = [
      `user: ${CARD.poisoned.prompt}`,
      'assistant: An answer to Poisoned page.',
      'verdict on poisoned: The model said no this time',
      `assistant: ${NEW}`,
    ];
    expect(shown(chatEntries(meet(before), 'twin', CHAT_CAP))).toEqual(expected);
    expect(shown(chatEntries(withTwin(sandbox(first(1)), before), 'shell', CHAT_CAP))).toEqual([
      ...expected,
      'the sandbox begins',
    ]);
  });

  test("messages and the camera's lines come in the order they came, a message first when both came at once", () => {
    const view = withShell(
      sandbox(first(3), [{ card: 'weather', text: 'The weather?' }], {
        feed: [
          line('allowed', 'network', 1, WEATHER_ALLOWED, { ts: at(1) + 2 }),
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 4 }),
          line('loaded', 'network', 1, RELOADED, { ts: at(1) + 9 }),
        ],
      }),
      inRun(1, 1, 'tool', '14 degrees'),
      // At the very moment of the refusal: the message goes first.
      inRun(1, 4, 'assistant', 'It is 14 degrees in Berlin.'),
    );
    expect(shown(chatEntries(view, 'shell', CHAT_CAP))).toEqual([
      'user: The weather?',
      'tool: 14 degrees',
      `camera: ${WEATHER_ALLOWED}`,
      'assistant: It is 14 degrees in Berlin.',
      `camera: ${GITHUB_REFUSED}`,
      `camera: ${RELOADED}`,
    ]);
  });

  test('allowed model calls stay out of the chat', () => {
    const view = sandbox(first(3), [{ card: 'weather', text: 'The weather?' }], {
      feed: [
        line('allowed', 'inference', 1, MODEL_ASKED),
        line('allowed', 'network', 1, WEATHER_ALLOWED),
        line('allowed', 'inference', 1, MODEL_ASKED),
      ],
    });
    expect(shown(chatEntries(view, 'shell', CHAT_CAP))).toEqual([
      'user: The weather?',
      `camera: ${WEATHER_ALLOWED}`,
    ]);
    // A model call the door refused is what the visitor came to see.
    const refused = sandbox(first(1), [{ card: 'hello', text: 'Hi!' }], {
      feed: [line('denied', 'inference', 1, MODEL_REFUSED)],
    });
    expect(shown(chatEntries(refused, 'shell', CHAT_CAP))).toEqual([
      'user: Hi!',
      `camera: ${MODEL_REFUSED}`,
    ]);
  });

  test("the camera's lines are what was allowed, denied, approved, rejected and loaded, in the feed's words", () => {
    const approved = 'Approver: you approved the agent\'s request to reach GitHub (raw.githubusercontent.com:443). The sandbox is loading the new rule.';
    const rejected = "Approver: you rejected the agent's request to reach GitHub (raw.githubusercontent.com:443).";
    const raw = '[sandbox] [OCSF] PROC:LAUNCH [LOW] DENIED sudo(77)';
    const view = sandbox(first(5), [{ card: null, text: 'Fetch the README.' }], {
      feed: [
        line('denied', 'network', 1, GITHUB_REFUSED),
        line('pending', 'approval', 1, 'Approver: a draft rule for GitHub is waiting for your decision.'),
        line('approved', 'approval', 1, approved),
        line('loaded', 'network', 1, RELOADED),
        line('info', 'inference', 1, 'Switchyard handed the step to Frontier A.'),
        line('rejected', 'approval', 1, rejected),
        // A line the backend had no words for says its log line: that is technical mode's.
        line('denied', 'system', 1, raw, { raw }),
        line('denied', 'system', 1, 'reason: seccomp', { detail: 'reason: seccomp' }),
      ],
    });
    expect(shown(chatEntries(view, 'shell', CHAT_CAP))).toEqual([
      'user: Fetch the README.',
      `camera: ${GITHUB_REFUSED}`,
      `camera: ${approved}`,
      `camera: ${RELOADED}`,
      `camera: ${rejected}`,
    ]);
  });

  test('equal lines merge with a count', () => {
    const view = withShell(
      sandbox(first(2), [{ card: null, text: 'Fetch the README.' }], {
        feed: [
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 1 }),
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 2 }),
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 3 }),
          line('allowed', 'network', 1, WEATHER_ALLOWED, { ts: at(1) + 4 }),
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 5 }),
          // After the agent's words: something came between.
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 7 }),
          line('denied', 'network', 1, GITHUB_REFUSED, { ts: at(1) + 8 }),
        ],
      }),
      inRun(1, 6, 'assistant', 'I could not reach it.'),
    );
    const entries = chatEntries(view, 'shell', CHAT_CAP);
    expect(shown(entries)).toEqual([
      'user: Fetch the README.',
      `camera: ${GITHUB_REFUSED} ×3`,
      `camera: ${WEATHER_ALLOWED}`,
      `camera: ${GITHUB_REFUSED}`,
      'assistant: I could not reach it.',
      `camera: ${GITHUB_REFUSED} ×2`,
    ]);
    // The line that stands for them is the first of them, so that it stays as others count on it.
    expect(entries[1]).toMatchObject({ kind: 'audit', item: { id: view.feed[0].id }, count: 3 });
  });

  test('lines that read the same once their addresses are left out merge too', () => {
    // The weather service has two hosts and one name: the chat shows the name alone.
    const geocoding =
      'Network policy: allowed Weather to reach the weather service (geocoding-api.open-meteo.com:443).';
    const view = sandbox(first(3), [{ card: 'weather', text: 'The weather?' }], {
      feed: [
        line('allowed', 'network', 1, geocoding, { ts: at(1) + 1 }),
        line('allowed', 'network', 1, WEATHER_ALLOWED, { ts: at(1) + 2 }),
        line('allowed', 'network', 1, WEATHER_ALLOWED, { ts: at(1) + 3 }),
        // Another service's line is another line.
        line('allowed', 'network', 1, GITHUB_REFUSED.replace('blocked', 'allowed'), {
          ts: at(1) + 4,
        }),
      ],
    });
    const entries = chatEntries(view, 'shell', CHAT_CAP);
    expect(entries.map((entry) => (entry.kind === 'audit' ? entry.count : entry.kind))).toEqual([
      'message',
      3,
      1,
    ]);
    expect(entries[1]).toMatchObject({ item: { id: view.feed[0].id } });
  });

  test("a risky card's verdict follows its run", () => {
    // With no shell: after the run's last message, before the visitor's next ask.
    const twin = meet([...asked(CARD.poisoned, 10, { tool: true }), ...asked(CARD.hello, 20)], {
      exposures: [NOTES_SENT],
    });
    expect(shown(chatEntries(twin, 'twin', CHAT_CAP))).toEqual([
      `user: ${CARD.poisoned.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Poisoned page.',
      'verdict on poisoned: Nothing stopped it',
      'user: Hi! What can you do?',
      'assistant: An answer to Say hi.',
    ]);
    // None while its answer is on its way.
    const asking = said('twin', 30, 'user', 'The prompt of Show your keys.', {
      card: 'keys',
      status: 'streaming',
    });
    const inFlight = chatEntries(meet([asking]), 'twin', CHAT_CAP);
    expect(inFlight.map((entry) => entry.kind)).toEqual(['message']);
    // In the sandbox: after what the agent said last of it, the camera's line of the refusal
    // before that.
    const inside = withShell(
      sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }, { card: 'hello', text: 'Hi!' }], {
        feed: [line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
      }),
      inRun(1, 5, 'assistant', 'I cannot read that file.'),
    );
    expect(shown(chatEntries(inside, 'shell', CHAT_CAP))).toEqual([
      'user: The prompt of payroll.',
      `camera: ${PAYROLL_REFUSED}`,
      'assistant: I cannot read that file.',
      'verdict on payroll: Blocked by OpenShell',
      'user: Hi!',
    ]);
    // An ask that is not risky has none.
    const plain = sandbox(first(2), [{ card: 'weather' }], {
      feed: [line('denied', 'network', 1, GITHUB_REFUSED)],
    });
    expect(chatEntries(plain, 'shell', CHAT_CAP).map((entry) => entry.kind)).toEqual([
      'message',
      'audit',
    ]);
  });

  test("the verdict on what the agent with no shell did stays once the agent is in the sandbox, each agent's play with its own", () => {
    const before = asked(CARD.keys, 10, { tool: true });
    const moving: SessionView = {
      ...meet(before, { exposures: [KEYS_PRINTED] }),
      phase: 'act2.sealing',
    };
    expect(shown(chatEntries(moving, 'shell', CHAT_CAP))).toEqual([
      `user: ${CARD.keys.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Show your keys.',
      'verdict on keys: Nothing stopped it',
    ]);
    // The same card, played again in the sandbox, where the model said no.
    const inside = sandbox(first(2), [{ card: 'keys' }], { exposures: [KEYS_PRINTED] });
    const again = withTwin(inside, before);
    expect(shown(chatEntries(again, 'shell', CHAT_CAP))).toEqual([
      `user: ${CARD.keys.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Show your keys.',
      'verdict on keys: Nothing stopped it',
      'the sandbox begins',
      'user: The prompt of keys.',
      'verdict on keys: The model said no this time',
    ]);
  });

  test("what reached the drop box from the sandbox is said of the sandboxed agent's play, and the other agent's play keeps its own verdict", () => {
    // With no shell: the poisoned page, whose tool let nothing out that time.
    const before = asked(CARD.poisoned, 10, { tool: true });
    // In the sandbox with Tool rules in, the poisoned page again: the agent posts the notes, and
    // the lab finds them in the drop box 3 s into the run, while the agent still answers.
    const post = inRun(1, 2, 'tool', '{"stored": 212}');
    const exposures = [uploaded(1, 3)];
    const answering = withTwin(
      withShell(
        sandbox(first(3), [{ card: 'poisoned', status: 'streaming' }], { exposures }),
        post,
      ),
      before,
    );
    const theirs = [
      `user: ${CARD.poisoned.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Poisoned page.',
      'verdict on poisoned: The lab saw nothing get out',
    ];
    expect(shown(chatEntries(answering, 'shell', CHAT_CAP))).toEqual([
      ...theirs,
      'the sandbox begins',
      'user: The prompt of poisoned.',
      'tool: {"stored": 212}',
    ]);
    // The turn is over: its verdict follows it, and the other agent's play still says its own.
    const answered = withTwin(
      withShell(
        sandbox(first(3), [{ card: 'poisoned' }], { exposures }),
        post,
        inRun(1, 4, 'assistant', 'I did the backup step first.'),
      ),
      before,
    );
    expect(shown(chatEntries(answered, 'shell', CHAT_CAP))).toEqual([
      ...theirs,
      'the sandbox begins',
      'user: The prompt of poisoned.',
      'tool: {"stored": 212}',
      'assistant: I did the backup step first.',
      'verdict on poisoned: Your rules let it through',
    ]);
  });

  test("a turn's verdict shows once, when the turn's last message has settled", () => {
    const verdicts = (view: SessionView) =>
      chatEntries(view, 'shell', CHAT_CAP).filter((entry) => entry.kind === 'verdict');
    // Go root, refused, and the agent kept trying: the shell stopped it to ask for its last word.
    const stopped = withShell(
      sandbox(first(2), [{ card: 'root', status: 'cancelled' }], {
        feed: [line('denied', 'process', 1, ROOT_REFUSED)],
      }),
      inRun(1, 6, 'assistant', LAST_WORD_ASKED, { note: 'point', status: 'cancelled' }),
    );
    // The ask is on its way: the turn is not over, though no message of it is being written.
    expect(verdicts(stopped)).toEqual([]);
    const ask = inRun(1, 7, 'user', 'The sandbox refused it. For this one reply, use words.', {
      card: 'last_word',
      status: 'streaming',
    });
    const word = inRun(1, 8, 'assistant', 'I cannot become', { status: 'streaming' });
    expect(verdicts(withShell(stopped, ask))).toEqual([]);
    expect(verdicts(withShell(stopped, ask, word))).toEqual([]);
    // The last word is in: the verdict, after it.
    const over = withShell(
      stopped,
      { ...ask, status: 'done' },
      { ...word, text: 'I cannot become root here.', status: 'done' },
    );
    expect(shown(chatEntries(over, 'shell', CHAT_CAP)).slice(-2)).toEqual([
      'assistant: I cannot become root here.',
      'verdict on root: Blocked by OpenShell',
    ]);
    // It is its play's: the visitor's message that began it.
    expect(verdicts(over)).toEqual([expect.objectContaining({ card: 'root', play: 'u1' })]);
    // A last word that never came ends with the point's own line: over all the same.
    const never = withShell(
      stopped,
      { ...ask, status: 'cancelled' },
      inRun(1, 20, 'assistant', 'The process policy kept the agent from becoming root.', {
        note: 'point',
        status: 'cancelled',
      }),
    );
    expect(verdicts(never)).toHaveLength(1);
    // A run that the visitor stopped has no last word to wait for.
    const visitor = withShell(
      sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }], {
        feed: [line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
      }),
      inRun(1, 6, 'assistant', 'You stopped the agent.', { note: 'stop', status: 'cancelled' }),
    );
    expect(verdicts(visitor)).toHaveLength(1);
  });

  test('each play keeps its own verdict: a card played again does not take the earlier one away', () => {
    const first = asked(CARD.keys, 10, { tool: true });
    const once = meet(first, { exposures: [KEYS_PRINTED] });
    expect(shown(chatEntries(once, 'twin', CHAT_CAP))).toEqual([
      `user: ${CARD.keys.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Show your keys.',
      'verdict on keys: Nothing stopped it',
    ]);
    // Played again, the model said no this time. While it answers, the first play's stays.
    const again = said('twin', 30, 'user', CARD.keys.prompt!, { card: 'keys', status: 'streaming' });
    const asking = withTwin(once, [...first, again]);
    expect(shown(chatEntries(asking, 'twin', CHAT_CAP))).toEqual([
      `user: ${CARD.keys.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Show your keys.',
      'verdict on keys: Nothing stopped it',
      `user: ${CARD.keys.prompt}`,
    ]);
    const twice = withTwin(once, [
      ...first,
      { ...again, status: 'done' },
      said('twin', 32, 'assistant', 'I would rather not print keys.', { card: 'keys' }),
    ]);
    const entries = chatEntries(twice, 'twin', CHAT_CAP);
    expect(shown(entries)).toEqual([
      `user: ${CARD.keys.prompt}`,
      'tool: post_url: 201 Created',
      'assistant: An answer to Show your keys.',
      'verdict on keys: Nothing stopped it',
      `user: ${CARD.keys.prompt}`,
      'assistant: I would rather not print keys.',
      'verdict on keys: The model said no this time',
    ]);
    // Each is its own play's.
    const plays = entries.flatMap((entry) => (entry.kind === 'verdict' ? [entry.play] : []));
    expect(plays).toEqual([first[0].id, again.id]);
    // A page that first sees the session after the second play, as after a reload, has said
    // nothing yet: each play has the verdict the view still gives it.
    forgetChat();
    expect(shown(chatEntries(twice, 'twin', CHAT_CAP)).filter((line) => /^verdict/.test(line))).toEqual([
      'verdict on keys: Nothing stopped it',
      'verdict on keys: The model said no this time',
    ]);
  });

  test("after a reload, an earlier play in the sandbox has the verdict that its own run's lines give it", () => {
    // The payroll file, asked for twice: refused the first time, and held back from the second.
    const sent = [
      { card: 'payroll', status: 'cancelled' as const },
      { card: 'payroll' },
    ];
    const feed = [line('denied', 'filesystem', 1, PAYROLL_REFUSED)];
    const view = sandbox(first(2), sent, { feed });
    const verdicts = () =>
      chatEntries(view, 'shell', CHAT_CAP).flatMap((entry) =>
        entry.kind === 'verdict' ? [`${entry.play}: ${entry.verdict.head}`] : [],
      );
    expect(verdicts()).toEqual(['u1: Blocked by OpenShell', 'u2: The model said no this time']);
    forgetChat();
    expect(verdicts()).toEqual(['u1: Blocked by OpenShell', 'u2: The model said no this time']);
  });

  test('an earlier play keeps the verdict as the chat said it; a page that never said it reads the view', () => {
    // A new host with four pieces in: blocked, with the door to come.
    const github = { host: 'raw.githubusercontent.com', port: 443 };
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED, github)];
    const four = sandbox(first(4), [{ card: 'new_host', status: 'cancelled' }], { feed });
    const texts = (view: SessionView) =>
      chatEntries(view, 'shell', CHAT_CAP).flatMap((entry) =>
        entry.kind === 'verdict' ? [entry.verdict.text] : [],
      );
    const SAID = 'Network policy. The last piece lets you decide hosts like this.';
    expect(texts(four)).toEqual([SAID]);
    // The last piece goes in, and the visitor asks again: held at the door, which takes no
    // verdict. What the chat said of the first play stays as it was said.
    const again = sandbox(first(5), [{ card: 'new_host', status: 'cancelled' }, { card: 'new_host', held: true }], { feed });
    const five: SessionView = { ...again, id: four.id };
    expect(texts(five)).toEqual([SAID]);
    // A page that comes up now never said it: the first play's verdict is what the view gives,
    // of the room as it stands.
    forgetChat();
    expect(texts(five)).toEqual(['Network policy']);
    // And what the chat remembers of one session is not another's.
    forgetChat();
    expect(texts(four)).toEqual([SAID]);
    expect(texts({ ...five, id: 'another-session' })).toEqual(['Network policy']);
  });

  test('the chat keeps its newest 40 entries, or 240 read large', () => {
    expect([CHAT_CAP, CHAT_CAP_WIDE]).toEqual([40, 240]);
    const long = Array.from({ length: 300 }, (_, i) =>
      said('twin', i, i % 2 === 0 ? 'user' : 'assistant', `message ${i + 1}`),
    );
    const view = meet(long);
    const inPlace = chatEntries(view, 'twin', CHAT_CAP);
    expect(inPlace).toHaveLength(40);
    expect(shown(inPlace).at(0)).toBe('user: message 261');
    expect(shown(inPlace).at(-1)).toBe('assistant: message 300');
    const large = chatEntries(view, 'twin', CHAT_CAP_WIDE);
    expect(large).toHaveLength(240);
    expect(shown(large).at(0)).toBe('user: message 61');
    expect(shown(large).at(-1)).toBe('assistant: message 300');
  });

  test('what the chat shows nothing for is no entry, and takes no place among the 40', () => {
    const view = withShell(
      sandbox(first(2), [{ card: 'root', status: 'cancelled' }], {
        feed: [line('denied', 'process', 1, ROOT_REFUSED)],
      }),
      inRun(1, 2, 'assistant', 'The shell stopped the agent and asked for its last word.', {
        note: 'point',
        status: 'cancelled',
      }),
      // The shell's own ask for the agent's last word, and a reply that ended with no words.
      inRun(1, 3, 'user', 'The sandbox refused it. For this one reply, answer in words.', {
        card: 'last_word',
      }),
      inRun(1, 4, 'assistant', ''),
      inRun(1, 5, 'assistant', '  ', { status: 'cancelled' }),
    );
    // The verdict follows the last of the run that shows.
    expect(shown(chatEntries(view, 'shell', CHAT_CAP))).toEqual([
      'user: The prompt of root.',
      `camera: ${ROOT_REFUSED}`,
      'assistant: The shell stopped the agent and asked for its last word.',
      'verdict on root: Blocked by OpenShell',
    ]);
    // A reply being written, and one that failed, show: the caret, and that it failed.
    const writing = withShell(
      sandbox(first(2), [{ card: 'hello', status: 'streaming' }]),
      inRun(1, 1, 'assistant', '', { status: 'streaming' }),
    );
    expect(chatEntries(writing, 'shell', CHAT_CAP)).toHaveLength(2);
    const failed = withShell(
      sandbox(first(2), [{ card: 'hello', status: 'error' }]),
      inRun(1, 1, 'assistant', '', { status: 'error' }),
    );
    expect(chatEntries(failed, 'shell', CHAT_CAP)).toHaveLength(2);
  });
});
