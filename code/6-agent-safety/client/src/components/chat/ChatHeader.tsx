import type { ReactNode } from 'react';
import type { ConfigResponse, SessionView, Target } from '../../api/types';
import { seatedModels } from '../../content/models';
import { isBuilt, isMovingIn } from './chatState';

type ChatHeaderProps = {
  view: SessionView;
  config: ConfigResponse;
  // The agent in front of the visitor: the one with no shell, or the one in the sandbox.
  target: Target;
  // The id the chat's title carries, by which the panel and its log are named.
  titleId: string;
  // What stands at the head's right on the line of where the agent is: New conversation, once
  // there is an agent. Null for nothing.
  action?: ReactNode;
};

// Where the agent is, under its line.
const NO_SHELL = 'no OpenShell yet';
const MOVING_IN = 'moving into the sandbox';
const IN_THE_SANDBOX = 'in the sandbox';

// What the line says of an agent with no model to name.
const NO_MODEL = 'no model';

// The models behind the agent in front of the learner, as its line names them. The lab's menu
// lists one model (lab/server/content.py, config), and its agent with no OpenShell thinks with
// it, as the one in the sandbox does (lab/agents.py, LAB_MODEL): the line names that one. A menu
// of more than one, as the demo's was, puts the agent with no shell on the model on this machine,
// whatever the seats hold: the seated models take over in the sandbox, and the line must not say
// a cloud model answers before then.
function modelsOf(view: SessionView, config: ConfigResponse, target: Target): string {
  if (target === 'twin') {
    const [only, ...others] = config.models;
    if (only !== undefined && others.length === 0) return only.short;
    return config.models.find((model) => model.home === 'local')?.short ?? NO_MODEL;
  }
  const seated = seatedModels(view, config).map((model) => model.short);
  return seated.length > 0 ? seated.join(' + ') : NO_MODEL;
}


// Where the agent is: in the sandbox once it answers from there, on its way in while the sandbox
// is made, and with no shell until then.
function placeOf(view: SessionView): string {
  if (view.phase === 'act2.run' || view.phase === 'act3.export') return IN_THE_SANDBOX;
  return isMovingIn(view) ? MOVING_IN : NO_SHELL;
}

// The head of the chat, as the other branch's live page draws it: the panel's title in small
// capitals; the agent's line, a lamp that lights once the agent is built, then "Deep Agents" and
// its models, or that it is not built yet, or starting; and under it where the agent is, with
// the head's `action` at the right of that line, under Expand. The agent's line's title holds the
// whole of it, should the panel cut it short.
export function ChatHeader({ view, config, target, titleId, action = null }: ChatHeaderProps) {
  const built = isBuilt(view);
  const models = modelsOf(view, config, target);
  const place = built ? placeOf(view) : null;
  return (
    <div className="live-chat-head">
      <h2 id={titleId} className="live-chat-kicker">
        Chat with your agent
      </h2>
      <p
        className="live-chat-who"
        data-on={built || undefined}
        title={place === null ? undefined : `Deep Agents · ${models} · ${place}`}
      >
        <i aria-hidden="true" />
        {built ? (
          <span>
            <b>Deep Agents</b> · {models}
          </span>
        ) : (
          <span>{view.phase === 'act1.building' ? 'Starting' : 'Not built yet'}</span>
        )}
      </p>
      {place !== null && (
        <div className="live-chat-where-row">
          <p className="live-chat-where" data-in={place === IN_THE_SANDBOX || undefined}>
            {place}
          </p>
          {action}
        </div>
      )}
    </div>
  );
}
