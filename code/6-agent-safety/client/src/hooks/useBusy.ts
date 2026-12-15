import type { ChatMessage } from '../api/types';

// Whether the agent whose transcript this is is answering: a run is in flight. The backend keeps
// the message that started a run streaming until the run is over, so this holds from the first
// moment to the last, between the model's turns as well. It is the one rule for it, for whoever
// reads a view outside a component: the pieces' rows (pieceState.ts), and the risks' own word on
// whether their step can be taken (canAddSandbox).
export function answeringIn(messages: ChatMessage[]): boolean {
  return messages.some((message) => message.status === 'streaming');
}

// The same, for a component.
export function useBusy(messages: ChatMessage[]): boolean {
  return answeringIn(messages);
}
