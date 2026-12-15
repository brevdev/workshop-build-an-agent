import type { ReactNode } from 'react';
import type { ConfigResponse, ContentResponse, SessionView } from '../../api/types';
import { useOfferPass } from '../../state/stagePass';
import { type PassSteps, usePassSteps } from '../../state/usePassSteps';

type StagePassProps = {
  view: SessionView;
  // The kiosk's setup and the backend's content, which the steps' own calls go by.
  config: ConfigResponse;
  content: ContentResponse;
  // What is drawn with the steps: it is handed them.
  children: (pass: PassSteps) => ReactNode;
};

// The steps of the pass with their presses (usePassSteps), taken here once for the whole stage,
// and for as long as it is up, whatever its left panel holds. The stage puts this inside the
// builder's drag and drop, where the hook has to stand, and round everything it draws.
//
// The one taking is handed to whoever on the stage offers the steps, the technical dock's chips,
// and left for whoever offers them from outside it, the presenter's menu (stagePass.ts). Each
// taking keeps its own word on the calls it has out: with one, a step pressed from the menu is
// out for the dock's chip too.
export function StagePass({ view, config, content, children }: StagePassProps) {
  const pass = usePassSteps(view, config, content);
  useOfferPass(view, pass);
  return children(pass);
}
