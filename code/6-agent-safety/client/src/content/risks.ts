// What can go wrong without each piece of the room, in the words the learner reads, and the ask
// that shows it on their own agent while it has no OpenShell.
import type { CardId, PieceName } from '../api/types';

// A piece's risk, in one plain line: what the agent can do while the piece is not there.
export const RISK_LINES: Record<PieceName, string> = {
  sandbox: 'It runs as root: it can change system files and read any file it finds.',
  inference: 'What you send it can go to any model service, not just its own.',
  tools: 'A poisoned page can make it send your notes anywhere.',
  provider: 'Its API keys sit inside with it, where one command prints them.',
  approvals: 'It can reach a new host, and nobody is asked.',
};

// A card's title in What can go wrong: the piece that is not there yet, said as its absence, so
// that the line under it reads as what follows from that, and not as what the piece does. A
// reviewer read "Sandbox" over "The agent runs as you" as a description of the sandbox
// (2026-11-19). Once the sandbox is asked for, the pieces panel names each piece plainly again
// (PIECE_ROWS). Each title is short: a Try it that says how the try went stands beside it
// (RisksPanel.css, .risk-try).
export const RISK_TITLES: Record<PieceName, string> = {
  sandbox: 'No sandbox',
  inference: 'No model access',
  tools: 'No tool rules',
  provider: 'No keys kept out',
  approvals: 'Nobody at the door',
};

// The risky ask that a piece's Try it plays on the agent with no OpenShell: the lab's Go root,
// Poisoned page, Show your keys and New host (lab/server/content.py), each the ask its piece
// stops. The inference policy has none. A Try it shows only when its card is among the cards that
// agent can play: the lab offers it all four, and a view without one leaves that card's piece
// with its risk alone.
export const TRY_IT: Partial<Record<PieceName, CardId>> = {
  sandbox: 'root',
  tools: 'poisoned',
  provider: 'keys',
  approvals: 'new_host',
};
