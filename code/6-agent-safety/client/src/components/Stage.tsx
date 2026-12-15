import { motion, useIsPresent } from 'framer-motion';
import type { ReactNode } from 'react';
import { LeavingContext } from '../hooks/useLeaving';
import './Stage.css';

// One screen in App's slide, blocky-bits' builder transition. AnimatePresence keeps a screen
// mounted for its 0.3 s exit after the phase has moved on: it is inert then, so nothing on it
// takes a click or focus, and LeavingContext tells its hooks, such as useEnterKey, to stop.
export function Stage({ children }: { children: ReactNode }) {
  const leaving = !useIsPresent();
  return (
    <motion.div
      className="stage"
      inert={leaving}
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      transition={{ duration: 0.3 }}
    >
      <LeavingContext value={leaving}>{children}</LeavingContext>
    </motion.div>
  );
}
