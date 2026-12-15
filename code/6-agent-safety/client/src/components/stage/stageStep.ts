import type { SessionView } from '../../api/types';

// Where the visitor is on the stage, which says what its left panel holds: the agent's builder
// (`build`), What can go wrong, with the agent built and no shell round it (`risks`), and the five
// pieces of the shell (`pieces`).
export type StageStep = 'build' | 'risks' | 'pieces';

// The step a session is at, by its phase alone. The builder stays while the agent starts; What
// can go wrong is the step of the agent with no shell, from the moment it is built: no press
// opens it, and whether the session says it is open (`view.risks`) is not asked; and every phase
// from the moment the sandbox is asked for is the pieces'.
export function stageStep(view: SessionView): StageStep {
  switch (view.phase) {
    case 'act1.unshielded':
      return 'risks';
    case 'act2.build':
    case 'act2.sealing':
    case 'act2.run':
    case 'act3.export':
      return 'pieces';
    default:
      return 'build';
  }
}
