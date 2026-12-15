import type { ReactNode } from 'react';
import { api } from '../../api/client';
import type { ConfigResponse, SessionView, Target } from '../../api/types';
import { useApiAction } from '../../hooks/useApiAction';
import { takesAsks } from '../chat/chatState';
import { LiveChat } from '../chat/LiveChat';
import { useAsk } from '../chat/useAsk';
import { stageStep } from './stageStep';

export type StageChatProps = {
  view: SessionView;
  config: ConfigResponse;
  // Whether the chat is read large, over the room, and the way to say so: the stage holds it, to
  // lay the chat's panel out wide and to keep the visitor's hands off the room under it.
  wide: boolean;
  onWide: (wide: boolean) => void;
};

// The stage's chat, mounted once from the agent's builder to the last piece: the chat with the
// agent in front of the visitor, the one with no shell and then the one in the sandbox, from the
// moment the sandbox is asked for. The stage draws its panel and lays it out, at its width and
// wide (StageLayout.css, .stage-chat); what is drawn here fills that panel's column (LiveChat).
//
// It sends the visitor's asks to the web app: a chip's card, or typed words, to the agent in
// front of them, the stop of its run, and a new conversation with it, whose refusal is a notice
// as the stop's is. No ask goes while the session takes none (before the
// agent is built, the chat says "Build your agent first."), nor while one is on its way, sent
// from here or from the left panel's Test it or Try it, nor while the words of a request on its
// way to the door are held: the stage sends one ask at a time, and the asks wait with the words
// (useAsk).
export function StageChat({ view, config, wide, onWide }: StageChatProps): ReactNode {
  const target: Target = stageStep(view) === 'pieces' ? 'shell' : 'twin';
  const ask = useAsk(view, target);
  const stop = useApiAction();
  const fresh = useApiAction();
  return (
    <LiveChat
      view={view}
      config={config}
      target={target}
      locked={!takesAsks(view) || ask.out}
      wide={wide}
      onWide={onWide}
      onSend={(text) => ask.send({ text })}
      onStop={() => stop.run(() => api.stopChat(target))}
      onNew={() => fresh.run(() => api.newChat(target))}
      onCard={(card) => void ask.send({ card })}
    />
  );
}
