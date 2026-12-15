import type { ScreenId, ScreenProps } from '.';
import { ResettingScreen } from './ResettingScreen';
import { SetupScreen } from './SetupScreen';
import { StageScreen } from './StageScreen';
import { TakeHomeScreen } from './TakeHomeScreen';

// The screen for a screen id. The stage is its session's: one that takes another's place while a
// stage is up, as when a reset made elsewhere reaches a tab whose stream was down, gets a stage
// of its own, which holds nothing of the last one's. No screen is the landing page's: its code
// is still in the repo (IdleScreen), and nothing leads to it.
export function Screen({ id, ...props }: ScreenProps & { id: ScreenId }) {
  switch (id) {
    case 'stage':
      return <StageScreen key={props.view.id} {...props} />;
    case 'takehome':
      return <TakeHomeScreen {...props} />;
    case 'resetting':
      return <ResettingScreen />;
    case 'setup':
      return <SetupScreen setup={props.view.setup} />;
  }
}
