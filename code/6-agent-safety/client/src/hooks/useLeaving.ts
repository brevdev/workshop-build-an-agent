import { createContext, useContext } from 'react';

// Whether the screen is on its way out: App's stage keeps a screen mounted for its slide out, and
// says so through this. A screen takes no input then.
export const LeavingContext = createContext(false);

export function useLeaving(): boolean {
  return useContext(LeavingContext);
}
