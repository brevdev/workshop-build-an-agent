// What can go wrong without each piece of the shell, in the words the visitor reads, and the ask
// that shows it on their own agent while it has no shell.
import type { CardId, PieceName } from '../api/types';

// A piece's risk, in one plain line: what the agent can do while the piece is not there.
export const RISK_LINES: Record<PieceName, string> = {
  sandbox: 'The agent runs as you: it can read, change or delete anything you can.',
  inference: 'Your prompts can reach any model service.',
  tools: 'A poisoned page can send your data anywhere.',
  provider: 'Real API keys sit inside with the agent.',
  approvals: 'It can reach a new host, and nobody is asked.',
};

// A card's title in What can go wrong: the piece that is not there yet, said as its absence, so
// that the line under it reads as what follows from that, and not as what the piece does. A
// reviewer read "Sandbox" over "The agent runs as you" as a description of the sandbox
// (2026-11-19). Once the sandbox is asked for, the pieces panel names each piece plainly again
// (PIECE_ROWS). The tools' title is short of its piece's whole name: with "for tools" a Try it
// that says how the try went no longer fits beside it (RisksPanel.css, .risk-try).
export const RISK_TITLES: Record<PieceName, string> = {
  sandbox: 'No sandbox',
  inference: 'No inference policy',
  tools: 'No network policies',
  provider: 'No provider',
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
